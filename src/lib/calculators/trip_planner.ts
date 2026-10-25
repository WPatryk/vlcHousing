/**
 * Trip Planner engine (#41.2): a pure, deterministic day/block scheduler. No clock, I/O or randomness: time enters only
 * through `anchors` and `position.at`. Computed in UTC and formatted per node time zone (see `trip_planner_time.ts`).
 *
 * Strategy: for each candidate day count, try (1) preferred blocks, (2) blocks stretched up to the maximum, both required to
 * meet a pinned arrival; then (3) stretched but late, (4) cap-ignoring best effort, which is always infeasible. Each night
 * snaps to the overnight candidate nearest the even split of the distance to the next fixed point (locked stay or destination),
 * ties to the earlier node, only among candidates that keep every day, and a pinned arrival, reachable.
 *
 * Interpretations: days never start before `earliestStartLocalTime` (a plan that cannot make the pinned arrival without an
 * earlier start is reported late); `lockedStays[].nightIndex` counts nights of the whole trip (night 1 follows the departure
 * date), also when `position` is given; a candidate with an unknown garage height is kept, only a known-too-low one is skipped.
 */
import { kmFromStart } from "../routes/route_catalog";
import type { RouteDefinition, RouteNode } from "../routes/route_types";
import {
  assertValidExtras, assertValidLimits, assertValidPosition, assertValidStays, parseInstant, resolveAnchors,
  TripPlanError,
  type ResolvedAnchors,
} from "./trip_planner_input";
import { daysBetween, formatInstant, localDate, localInstant, MS_PER_MINUTE, shiftDate, zoneOf } from "./trip_planner_time";
import type { BlockStop, DrivingLimits, PlanTripInput, PlanWarning, PlannedBlock, PlannedDay, TripPlan } from "./trip_planner_types";
import { darknessWarnings, exceeds, hardCapMinutes, loadWarnings, MINUTE_TOLERANCE, seasonalWarnings, type WarningBlock } from "./trip_planner_warnings";

export { TripPlanError } from "./trip_planner_input";

const MINUTES_PER_HOUR = 60;
const DISTANCE_DECIMAL_FACTOR = 10;
const HEIGHT_MARGIN_M = 0.05;
/** Shorter blocks than this get no mid-block stop. */
const MIN_BLOCK_FOR_MID_STOP_MINUTES = 120;
const INFEASIBLE_CODES: PlanWarning["code"][] = ["DAILY_CAP_EXCEEDED", "LOCKED_STAY_UNREACHABLE", "ARRIVAL_LATE", "NO_OVERNIGHT_FITS_HEIGHT"];

interface Leg { startKm: number; endKm: number; kmh: number }
interface Candidate { id: string; km: number }
interface Lock { nodeId: string; km: number; nightIndex: number }
interface Target { index: number; km: number; lock?: Lock }
interface Stop { km: number; nodeId?: string; lock?: Lock; behind?: boolean }
interface Mode { cap: number; deadline: boolean; strict: boolean; overflow: boolean }
interface Block extends WarningBlock { toKm: number; stops: BlockStop[] }
interface DayDraft { day: PlannedDay; endMs: number; driving: number }
interface Schedule { days: DayDraft[]; arrivalMs: number; stops: Stop[] }

interface Context {
  input: PlanTripInput;
  anchors: ResolvedAnchors;
  legs: Leg[];
  nodeKms: number[];
  totalKm: number;
  candidates: Candidate[];
  noneFitHeight: boolean;
  startKm: number;
  startMs: number;
  firstDate: string;
  /** Whole trip days elapsed before the first planned day. */
  dayOffset: number;
  /** Fixed nights keyed by planned day index. */
  locks: Map<number, Lock>;
}

const roundKm = (km: number): number => Math.round(km * DISTANCE_DECIMAL_FACTOR) / DISTANCE_DECIMAL_FACTOR;

function buildLegs(route: RouteDefinition, nodeKms: number[], limits: DrivingLimits): Leg[] {
  return route.segments.map((segment, index) => ({ startKm: nodeKms[index], endKm: nodeKms[index + 1],
    kmh: Math.min(limits.paceKmh, segment.speedLimitKmh, limits.speedCapKmh ?? Infinity) }));
}

function drivingMinutes(legs: Leg[], fromKm: number, toKm: number): number {
  return legs.reduce((sum, leg) => sum + Math.max(0, Math.min(toKm, leg.endKm) - Math.max(fromKm, leg.startKm)) / leg.kmh * MINUTES_PER_HOUR, 0);
}

/** Road km reached after driving `minutes` from `fromKm`. */
function kmAfter(legs: Leg[], fromKm: number, minutes: number): number {
  let left = minutes;
  let km = fromKm;
  for (const leg of legs.filter(item => item.endKm > fromKm)) {
    const legMinutes = (leg.endKm - km) / leg.kmh * MINUTES_PER_HOUR;
    if (left <= legMinutes) return km + left / MINUTES_PER_HOUR * leg.kmh;
    left -= legMinutes;
    km = leg.endKm;
  }
  return km;
}

function nodeIndexAt(ctx: Context, km: number): number {
  const after = ctx.nodeKms.findIndex(nodeKm => nodeKm > km + MINUTE_TOLERANCE);
  return after === -1 ? ctx.nodeKms.length - 1 : Math.max(0, after - 1);
}

const nodeAt = (ctx: Context, km: number): RouteNode => ctx.input.route.nodes[nodeIndexAt(ctx, km)];
const zoneAt = (ctx: Context, km: number): string => zoneOf(nodeAt(ctx, km).country);

function isClearanceTooLow(node: RouteNode, vehicleHeightM?: number): boolean {
  const garage = node.overnight?.typicalGarageHeightM;
  return vehicleHeightM !== undefined && garage !== undefined && garage < vehicleHeightM + HEIGHT_MARGIN_M;
}

function findCandidates(route: RouteDefinition, nodeKms: number[], vehicleHeightM?: number): { list: Candidate[]; noneFit: boolean } {
  const all = route.nodes.map((node, index) => ({ node, km: nodeKms[index] })).filter(item => item.node.kind === "overnight_candidate");
  const fitting = all.filter(item => !isClearanceTooLow(item.node, vehicleHeightM));
  const chosen = fitting.length > 0 ? fitting : all;
  return { list: chosen.map(item => ({ id: item.node.id, km: item.km })), noneFit: fitting.length === 0 && all.length > 0 };
}

function indexLocks(input: PlanTripInput, nodeKms: number[], dayOffset: number): Map<number, Lock> {
  const locks = new Map<number, Lock>();
  for (const stay of input.lockedStays ?? []) {
    const index = stay.nightIndex - dayOffset - 1;
    const nodeIndex = input.route.nodes.findIndex(node => node.id === stay.nodeId);
    if (index >= 0) locks.set(index, { nodeId: stay.nodeId, km: nodeKms[nodeIndex], nightIndex: stay.nightIndex });
  }
  return locks;
}

function createContext(input: PlanTripInput): Context {
  const { route, limits } = input;
  assertValidLimits(limits);
  assertValidExtras(input);
  assertValidStays(input.lockedStays ?? [], route);
  const nodeKms = route.nodes.map(node => kmFromStart(route, node.id));
  const totalKm = nodeKms[nodeKms.length - 1];
  if (input.position) assertValidPosition(input.position, totalKm);
  const anchors = resolveAnchors(input.anchors, limits, route);
  const startKm = input.position?.kmFromStart ?? 0;
  const startMs = input.position ? parseInstant(input.position.at, "position.at") : anchors.departureMs;
  const found = findCandidates(route, nodeKms, input.vehicleHeightM);
  const base: Context = { input, anchors, legs: buildLegs(route, nodeKms, limits), nodeKms, totalKm, candidates: found.list,
    noneFitHeight: found.noneFit, startKm, startMs, firstDate: "", dayOffset: 0, locks: new Map() };
  const firstDate = localDate(startMs, zoneAt(base, startKm));
  const dayOffset = Math.max(0, daysBetween(localDate(anchors.departureMs, zoneOf(route.nodes[0].country)), firstDate));
  return { ...base, firstDate, dayOffset, locks: indexLocks(input, nodeKms, dayOffset) };
}

function dayCounts(ctx: Context): number[] {
  const { days, pinMs } = ctx.anchors;
  if (days !== undefined) return [Math.max(1, days - ctx.dayOffset)];
  const lastDate = localDate(pinMs as number, zoneAt(ctx, ctx.totalKm));
  const available = Math.max(1, daysBetween(ctx.firstDate, lastDate) + 1);
  return Array.from({ length: available }, (_, index) => index + 1);
}

function makeBlock(ctx: Context, range: { fromKm: number; toKm: number }, startMs: number, followedByBreak: boolean): Block {
  const { limits } = ctx.input;
  const driving = Math.round(drivingMinutes(ctx.legs, range.fromKm, range.toKm));
  const midStop = driving >= MIN_BLOCK_FOR_MID_STOP_MINUTES ? limits.midBlockStopMinutes : 0;
  const stops: BlockStop[] = [];
  if (midStop > 0) stops.push({ atKm: roundKm(kmAfter(ctx.legs, range.fromKm, driving / 2)), minutes: midStop, kind: "mid_block" });
  if (followedByBreak && limits.mainBreakMinutes > 0) stops.push({ atKm: range.toKm, minutes: limits.mainBreakMinutes, kind: "main_break" });
  return { fromKm: range.fromKm, toKm: range.toKm, startMs, driving, stops, endMs: startMs + (driving + midStop) * MS_PER_MINUTE };
}

/** Split a day's wheel time into equal blocks: as few as the preferred length allows, at most `maxBlocksPerDay`. */
function planBlocks(ctx: Context, startKm: number, endKm: number, startMs: number): { blocks: Block[]; wheel: number; endMs: number } {
  const { limits } = ctx.input;
  const wheel = drivingMinutes(ctx.legs, startKm, endKm);
  const wanted = Math.ceil(wheel / limits.preferredBlockMinutes - MINUTE_TOLERANCE);
  const count = Math.min(limits.maxBlocksPerDay, Math.max(1, wanted));
  const blocks: Block[] = [];
  let fromKm = startKm;
  let at = startMs;
  for (let index = 0; index < count && wheel > 0; index++) {
    const toKm = index === count - 1 ? endKm : roundKm(kmAfter(ctx.legs, startKm, wheel * (index + 1) / count));
    const block = makeBlock(ctx, { fromKm, toKm }, at, index < count - 1);
    blocks.push(block);
    fromKm = toKm;
    at = block.endMs + (index < count - 1 ? limits.mainBreakMinutes * MS_PER_MINUTE : 0);
  }
  return { blocks, wheel, endMs: blocks.length > 0 ? blocks[blocks.length - 1].endMs : startMs };
}

function nextDayStart(ctx: Context, dayIndex: number, fromKm: number, previousEndMs: number): number {
  const date = shiftDate(ctx.firstDate, dayIndex);
  return Math.max(previousEndMs, localInstant(date, ctx.input.limits.earliestStartLocalTime, zoneAt(ctx, fromKm)));
}

function nextTarget(ctx: Context, dayIndex: number, dayCount: number): Target {
  for (let index = dayIndex; index < dayCount - 1; index++) {
    const lock = ctx.locks.get(index);
    if (lock) return { index, km: lock.km, lock };
  }
  return { index: dayCount - 1, km: ctx.totalKm };
}

/** A candidate night works when its day and every remaining day stay within the cap, and the last day still makes a pinned arrival. */
function isNightReachable(ctx: Context, mode: Mode, step: { prevKm: number; target: Target; daysLeft: number; dayIndex: number }, candidate: Candidate): boolean {
  const { prevKm, target, daysLeft, dayIndex } = step;
  if (candidate.km <= prevKm || candidate.km >= target.km) return false;
  if (exceeds(drivingMinutes(ctx.legs, prevKm, candidate.km), mode.cap)) return false;
  if (exceeds(drivingMinutes(ctx.legs, candidate.km, target.km), (daysLeft - 1) * mode.cap)) return false;
  const isLastDayNext = daysLeft === 2 && !target.lock && mode.deadline && ctx.anchors.pinMs !== undefined;
  if (!isLastDayNext) return true;
  const start = nextDayStart(ctx, dayIndex + 1, candidate.km, 0);
  return planBlocks(ctx, candidate.km, ctx.totalKm, start).endMs <= (ctx.anchors.pinMs as number);
}

function snapNight(ctx: Context, mode: Mode, step: { prevKm: number; target: Target; daysLeft: number; dayIndex: number }): Candidate | undefined {
  const natural = step.prevKm + (step.target.km - step.prevKm) / step.daysLeft;
  return ctx.candidates.filter(candidate => isNightReachable(ctx, mode, step, candidate))
    .reduce<Candidate | undefined>((best, candidate) => (best === undefined || Math.abs(candidate.km - natural) < Math.abs(best.km - natural) ? candidate : best), undefined);
}

/** The day ends exactly at the fixed point (locked stay or destination). */
function endAtTarget(ctx: Context, mode: Mode, prevKm: number, target: Target): Stop | undefined {
  const stop = { km: target.km, nodeId: target.lock?.nodeId, lock: target.lock };
  if (target.km <= prevKm) return mode.overflow ? { ...stop, km: prevKm, behind: true } : undefined;
  return exceeds(drivingMinutes(ctx.legs, prevKm, target.km), mode.cap) ? undefined : stop;
}

function chooseStop(ctx: Context, mode: Mode, dayIndex: number, dayCount: number, prevKm: number): Stop | undefined {
  const target = nextTarget(ctx, dayIndex, dayCount);
  const daysLeft = target.index - dayIndex + 1;
  if (daysLeft === 1) return endAtTarget(ctx, mode, prevKm, target);
  const pick = snapNight(ctx, mode, { prevKm, target, daysLeft, dayIndex });
  if (pick) return { km: pick.km, nodeId: pick.id };
  return mode.overflow ? { km: target.km, nodeId: target.lock?.nodeId, lock: target.lock } : undefined;
}

function chooseStops(ctx: Context, dayCount: number, mode: Mode): Stop[] | undefined {
  const hasLockBeyondTrip = [...ctx.locks.keys()].some(index => index >= dayCount - 1);
  if (hasLockBeyondTrip && !mode.overflow) return undefined;
  const stops: Stop[] = [];
  let prevKm = ctx.startKm;
  for (let dayIndex = 0; dayIndex < dayCount && prevKm < ctx.totalKm; dayIndex++) {
    const stop = chooseStop(ctx, mode, dayIndex, dayCount, prevKm);
    if (!stop) return undefined;
    stops.push(stop);
    prevKm = stop.km;
  }
  return stops;
}

function toPlannedBlock(ctx: Context, block: Block): PlannedBlock {
  return { startAt: formatInstant(block.startMs, zoneAt(ctx, block.fromKm)), endAt: formatInstant(block.endMs, zoneAt(ctx, block.toKm)),
    fromKm: block.fromKm, toKm: block.toKm, stops: block.stops };
}

function buildDay(ctx: Context, dayIndex: number, startKm: number, startMs: number, stop: Stop): DayDraft {
  const { limits, route } = ctx.input;
  const planned = planBlocks(ctx, startKm, stop.km, startMs);
  const date = shiftDate(ctx.firstDate, dayIndex);
  const isFinal = stop.km >= ctx.totalKm;
  const load = { startKm, wheelMinutes: planned.wheel, elapsedMinutes: (planned.endMs - startMs) / MS_PER_MINUTE, blocks: planned.blocks,
    lockedNightIndex: stop.lock?.nightIndex, lockBehind: stop.behind === true };
  const sunlit = limits.darkness === "ignore" ? undefined : ctx.input.daylight;
  const warnings = [...loadWarnings(load, limits), ...darknessWarnings(planned.blocks, date, km => nodeAt(ctx, km), sunlit),
    ...seasonalWarnings(route, ctx.nodeKms, { fromKm: startKm, toKm: stop.km }, date, ctx.input.equipment)];
  const day: PlannedDay = { date, startAt: formatInstant(startMs, zoneAt(ctx, startKm)), endAt: formatInstant(planned.endMs, zoneAt(ctx, stop.km)),
    startKm, endKm: stop.km, blocks: planned.blocks.map(block => toPlannedBlock(ctx, block)),
    ...(isFinal ? {} : { overnightNodeId: stop.nodeId }), lockedStay: stop.lock !== undefined, warnings };
  return { day, endMs: planned.endMs, driving: planned.blocks.reduce((sum, block) => sum + block.driving, 0) };
}

function solve(ctx: Context, dayCount: number, mode: Mode): Schedule | undefined {
  const stops = chooseStops(ctx, dayCount, mode);
  if (!stops) return undefined;
  const days: DayDraft[] = [];
  let startKm = ctx.startKm;
  let startMs = ctx.startMs;
  stops.forEach((stop, dayIndex) => {
    const draft = buildDay(ctx, dayIndex, startKm, startMs, stop);
    days.push(draft);
    startKm = stop.km;
    startMs = nextDayStart(ctx, dayIndex + 1, stop.km, draft.endMs);
  });
  return { days, arrivalMs: days[days.length - 1].endMs, stops };
}

const isLate = (ctx: Context, schedule: Schedule): boolean => ctx.anchors.pinMs !== undefined && schedule.arrivalMs > ctx.anchors.pinMs;

function modesFor(limits: DrivingLimits): Mode[] {
  const preferredCap = Math.min(limits.maxBlocksPerDay * limits.preferredBlockMinutes, limits.maxDailyDrivingMinutes);
  return [
    { cap: preferredCap, deadline: true, strict: true, overflow: false },
    { cap: hardCapMinutes(limits), deadline: true, strict: true, overflow: false },
    { cap: hardCapMinutes(limits), deadline: false, strict: false, overflow: false },
    { cap: Infinity, deadline: false, strict: false, overflow: true },
  ];
}

function findSchedule(ctx: Context): Schedule {
  const counts = dayCounts(ctx);
  for (const mode of modesFor(ctx.input.limits)) {
    for (const count of mode.strict ? counts : counts.slice(-1)) {
      const schedule = solve(ctx, count, mode);
      if (schedule && !(mode.strict && isLate(ctx, schedule))) return schedule;
    }
  }
  throw new TripPlanError("INVALID_INPUT", "No schedule could be produced");
}

function planWarnings(ctx: Context, schedule: Schedule): PlanWarning[] {
  const warnings = schedule.days.flatMap(draft => draft.day.warnings);
  const beyond = [...ctx.locks.entries()].filter(([index]) => index >= schedule.days.length - 1);
  warnings.push(...beyond.map(([, lock]): PlanWarning => ({ code: "LOCKED_STAY_UNREACHABLE", atKm: lock.km, nightIndex: lock.nightIndex })));
  if (ctx.noneFitHeight && schedule.days.length > 1) warnings.push({ code: "NO_OVERNIGHT_FITS_HEIGHT" });
  if (isLate(ctx, schedule)) warnings.push({ code: "ARRIVAL_LATE" });
  return warnings;
}

function toTripPlan(ctx: Context, schedule: Schedule): TripPlan {
  const { route, anchors: input, limits } = ctx.input;
  const originZone = zoneOf(route.nodes[0].country);
  const destinationZone = zoneAt(ctx, ctx.totalKm);
  const warnings = planWarnings(ctx, schedule);
  const hasForbiddenDark = limits.darkness === "forbid" && warnings.some(warning => warning.code === "AFTER_DARK");
  const { pinMs } = ctx.anchors;
  return {
    feasible: !hasForbiddenDark && !warnings.some(warning => INFEASIBLE_CODES.includes(warning.code)),
    derived: { departureAt: input.departureAt ?? formatInstant(ctx.anchors.departureMs, originZone),
      arrivalAt: input.arrivalAt ?? formatInstant(schedule.arrivalMs, destinationZone),
      days: ctx.anchors.days ?? ctx.dayOffset + Math.max(1, schedule.days.length) },
    slackMinutes: pinMs === undefined ? 0 : Math.floor((pinMs - schedule.arrivalMs) / MS_PER_MINUTE),
    totals: { km: roundKm(ctx.totalKm - ctx.startKm), drivingMinutes: schedule.days.reduce((sum, draft) => sum + draft.driving, 0),
      nights: Math.max(0, schedule.days.length - 1) },
    days: schedule.days.map(draft => draft.day),
    warnings,
  };
}

/** Plan the remaining trip. Throws `TripPlanError` for missing, invalid or contradictory input. */
export function planTrip(input: PlanTripInput): TripPlan {
  const ctx = createContext(input);
  const arrived = ctx.startKm >= ctx.totalKm;
  return toTripPlan(ctx, arrived ? { days: [], arrivalMs: ctx.startMs, stops: [] } : findSchedule(ctx));
}
