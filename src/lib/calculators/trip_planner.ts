/**
 * Trip Planner engine (#41.2): a pure, deterministic day/block scheduler. No clock, I/O or randomness: time enters only
 * through `anchors` and `position.at`. Computed in UTC and formatted per node time zone (see `trip_planner_time.ts`).
 *
 * Strategy: for each candidate day count, try (1) preferred blocks, (2) blocks stretched up to the maximum, both required to
 * meet a pinned arrival; then (3) stretched but late, (4) cap-ignoring best effort, which is always infeasible. Nights are found
 * by a depth-first search over the days: each night tries the overnight candidates nearest the even split of the distance to the
 * next fixed point (locked stay or destination) first, ties to the earlier node, and only commits to one when the remaining days
 * can be completed (every day within the cap, the last day on time); otherwise it backtracks to the next nearest. Failed
 * (day, km, start time) states are remembered, so the search stays small and deterministic.
 *
 * Interpretations: days never start before `earliestStartLocalTime`, except the final day of an arrival-plus-days plan, which
 * may start earlier when that is the only way to make the pinned arrival (and the previous day has ended); `lockedStays[].nightIndex`
 * counts nights of the whole trip (night 1 follows the departure date), also when `position` is given; a candidate with an
 * unknown garage height is kept, only a known-too-low one is skipped; consecutive nights at one hotel are zero-driving days.
 */
import { kmFromStart } from "../routes/route_catalog";
import type { RouteDefinition, RouteNode } from "../routes/route_types";
import {
  assertValidExtras, assertValidLimits, assertValidPosition, assertValidRoute, assertValidStays, parseInstant, resolveAnchors,
  TripPlanError,
  type ResolvedAnchors,
} from "./trip_planner_input";
import { daysBetween, formatInstant, localDate, localInstant, MS_PER_MINUTE, shiftDate, zoneOf } from "./trip_planner_time";
import type { BlockStop, DrivingLimits, PlanTripInput, PlanWarning, PlannedBlock, PlannedDay, TripPlan } from "./trip_planner_types";
import { darknessWarnings, exceeds, hardCapMinutes, loadWarnings, MINUTE_TOLERANCE, seasonalWarnings, type WarningBlock, type WhenDriven } from "./trip_planner_warnings";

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
interface Stop { km: number; nodeId?: string; lock?: Lock; isBehind?: boolean }
interface Mode { cap: number; shouldMeetPin: boolean; canOverflow: boolean }
/** Where a search stands at the start of a day. */
interface Walk { dayIndex: number; fromKm: number; startMs: number }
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
  hasNoFittingOvernight: boolean;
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

function findCandidates(route: RouteDefinition, nodeKms: number[], vehicleHeightM?: number): { list: Candidate[]; hasNoneFitting: boolean } {
  const all = route.nodes.map((node, index) => ({ node, km: nodeKms[index] })).filter(item => item.node.kind === "overnight_candidate");
  const fitting = all.filter(item => !isClearanceTooLow(item.node, vehicleHeightM));
  const chosen = fitting.length > 0 ? fitting : all;
  return { list: chosen.map(item => ({ id: item.node.id, km: item.km })), hasNoneFitting: fitting.length === 0 && all.length > 0 };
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
  assertValidRoute(route);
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
    hasNoFittingOvernight: found.hasNoneFitting, startKm, startMs, firstDate: "", dayOffset: 0, locks: new Map() };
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

function makeBlock(ctx: Context, range: { fromKm: number; toKm: number; hasBreakAfter: boolean }, startMs: number): Block {
  const { limits } = ctx.input;
  const driving = Math.round(drivingMinutes(ctx.legs, range.fromKm, range.toKm));
  const midStop = driving >= MIN_BLOCK_FOR_MID_STOP_MINUTES ? limits.midBlockStopMinutes : 0;
  const stops: BlockStop[] = [];
  if (midStop > 0) stops.push({ atKm: roundKm(kmAfter(ctx.legs, range.fromKm, driving / 2)), minutes: midStop, kind: "mid_block" });
  if (range.hasBreakAfter && limits.mainBreakMinutes > 0) stops.push({ atKm: range.toKm, minutes: limits.mainBreakMinutes, kind: "main_break" });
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
    const block = makeBlock(ctx, { fromKm, toKm, hasBreakAfter: index < count - 1 }, at);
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

/** Where a day starts: the earliest start, or earlier on the final day of an arrival-plus-days plan that needs it to make the pin (only in plans that meet the pin within the caps). */
function dayStartMs(ctx: Context, mode: Mode, step: { dayIndex: number; dayCount: number; fromKm: number; previousEndMs: number }): number {
  const regular = nextDayStart(ctx, step.dayIndex, step.fromKm, step.previousEndMs);
  const { pinMs, canStartFinalDayEarly } = ctx.anchors;
  if (!mode.shouldMeetPin || !canStartFinalDayEarly || pinMs === undefined || step.dayIndex !== step.dayCount - 1) return regular;
  const elapsedMs = planBlocks(ctx, step.fromKm, ctx.totalKm, regular).endMs - regular;
  const earliestUseful = pinMs - elapsedMs;
  return earliestUseful < regular && earliestUseful >= step.previousEndMs ? earliestUseful : regular;
}

/** A candidate night works when its day stays within the cap and the rest of the distance fits the remaining days' caps. */
function isNightReachable(ctx: Context, mode: Mode, step: { prevKm: number; target: Target; daysLeft: number }, candidate: Candidate): boolean {
  const { prevKm, target, daysLeft } = step;
  if (candidate.km <= prevKm || candidate.km >= target.km) return false;
  if (exceeds(drivingMinutes(ctx.legs, prevKm, candidate.km), mode.cap)) return false;
  return !exceeds(drivingMinutes(ctx.legs, candidate.km, target.km), (daysLeft - 1) * mode.cap);
}

/** Reachable candidates nearest the even split first; equally near ones go earliest first. */
function rankNights(ctx: Context, mode: Mode, step: { prevKm: number; target: Target; daysLeft: number }): Candidate[] {
  const natural = step.prevKm + (step.target.km - step.prevKm) / step.daysLeft;
  return ctx.candidates.filter(candidate => isNightReachable(ctx, mode, step, candidate))
    .sort((first, second) => Math.abs(first.km - natural) - Math.abs(second.km - natural) || first.km - second.km);
}

/** The day ends exactly at the fixed point (locked stay or destination); a lock at the current km is a zero-driving day, one behind it is unreachable. */
function endAtTarget(ctx: Context, mode: Mode, prevKm: number, target: Target): Stop | undefined {
  const stop = { km: target.km, nodeId: target.lock?.nodeId, lock: target.lock };
  if (target.km < prevKm - MINUTE_TOLERANCE) return mode.canOverflow ? { ...stop, km: prevKm, isBehind: true } : undefined;
  return exceeds(drivingMinutes(ctx.legs, prevKm, target.km), mode.cap) ? undefined : stop;
}

/** Every way to end the day that starts at `walk`, best first. */
function stopOptions(ctx: Context, mode: Mode, dayCount: number, walk: Walk): Stop[] {
  const target = nextTarget(ctx, walk.dayIndex, dayCount);
  const daysLeft = target.index - walk.dayIndex + 1;
  if (daysLeft === 1) return [endAtTarget(ctx, mode, walk.fromKm, target)].filter(stop => stop !== undefined);
  const nights = rankNights(ctx, mode, { prevKm: walk.fromKm, target, daysLeft }).map((pick): Stop => ({ km: pick.km, nodeId: pick.id }));
  if (nights.length > 0 || !mode.canOverflow) return nights;
  return [{ km: target.km, nodeId: target.lock?.nodeId, lock: target.lock }];
}

const isAfterPin = (ctx: Context, arrivalMs: number): boolean => ctx.anchors.pinMs !== undefined && arrivalMs > ctx.anchors.pinMs;

/** After ending a day with `stop`: the stops of the remaining days, or undefined when they cannot be completed (or the last day is late). */
function completeAfter(ctx: Context, mode: Mode, dayCount: number, step: { walk: Walk; stop: Stop; failed: Set<string> }): Stop[] | undefined {
  const { walk, stop } = step;
  const endMs = planBlocks(ctx, walk.fromKm, stop.km, walk.startMs).endMs;
  if (stop.km >= ctx.totalKm) return mode.shouldMeetPin && isAfterPin(ctx, endMs) ? undefined : [];
  if (walk.dayIndex + 1 >= dayCount) return undefined;
  const dayIndex = walk.dayIndex + 1;
  const startMs = dayStartMs(ctx, mode, { dayIndex, dayCount, fromKm: stop.km, previousEndMs: endMs });
  return search(ctx, mode, dayCount, { walk: { dayIndex, fromKm: stop.km, startMs }, failed: step.failed });
}

/** Depth-first search for the stops of every day from `walk` on. Nearest options first; a state that failed once is never retried. */
function search(ctx: Context, mode: Mode, dayCount: number, step: { walk: Walk; failed: Set<string> }): Stop[] | undefined {
  const { walk, failed } = step;
  const key = `${walk.dayIndex}|${walk.fromKm}|${walk.startMs}`;
  if (failed.has(key)) return undefined;
  for (const stop of stopOptions(ctx, mode, dayCount, walk)) {
    const rest = completeAfter(ctx, mode, dayCount, { walk, stop, failed });
    if (rest) return [stop, ...rest];
  }
  failed.add(key);
  return undefined;
}

function chooseStops(ctx: Context, dayCount: number, mode: Mode): Stop[] | undefined {
  const hasLockBeyondTrip = [...ctx.locks.keys()].some(index => index >= dayCount - 1);
  if (hasLockBeyondTrip && !mode.canOverflow) return undefined;
  return search(ctx, mode, dayCount, { walk: { dayIndex: 0, fromKm: ctx.startKm, startMs: ctx.startMs }, failed: new Set() });
}

/** When each stretch of road in a day's blocks is driven: entering a km uses the block that starts there, leaving it the block that ends there. */
function drivenWindow(ctx: Context, blocks: Block[]): WhenDriven {
  const clockAt = (km: number, edge: "enter" | "leave"): number => {
    const block = blocks.find(item => (edge === "enter" ? item.fromKm <= km && km < item.toKm : item.fromKm < km && km <= item.toKm)) ?? blocks[blocks.length - 1];
    if (km >= block.toKm) return block.endMs;
    if (km <= block.fromKm) return block.startMs;
    const midStopMinutes = block.stops.filter(stop => stop.kind === "mid_block" && km > stop.atKm).reduce((sum, stop) => sum + stop.minutes, 0);
    return block.startMs + (drivingMinutes(ctx.legs, block.fromKm, km) + midStopMinutes) * MS_PER_MINUTE;
  };
  return range => ({ startMs: clockAt(range.fromKm, "enter"), endMs: clockAt(range.toKm, "leave") });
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
    lockedNightIndex: stop.lock?.nightIndex, isLockBehind: stop.isBehind === true };
  const sunlit = limits.darkness === "ignore" ? undefined : ctx.input.daylight;
  const warnings = [...loadWarnings(load, limits), ...darknessWarnings(planned.blocks, date, km => nodeAt(ctx, km), sunlit),
    ...seasonalWarnings(route, ctx.nodeKms, { fromKm: startKm, toKm: stop.km }, drivenWindow(ctx, planned.blocks), ctx.input.equipment)];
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
    startMs = dayStartMs(ctx, mode, { dayIndex: dayIndex + 1, dayCount, fromKm: stop.km, previousEndMs: draft.endMs });
  });
  return { days, arrivalMs: days[days.length - 1].endMs, stops };
}

function modesFor(limits: DrivingLimits): Mode[] {
  const preferredCap = Math.min(limits.maxBlocksPerDay * limits.preferredBlockMinutes, limits.maxDailyDrivingMinutes);
  return [
    { cap: preferredCap, shouldMeetPin: true, canOverflow: false },
    { cap: hardCapMinutes(limits), shouldMeetPin: true, canOverflow: false },
    { cap: hardCapMinutes(limits), shouldMeetPin: false, canOverflow: false },
    { cap: Infinity, shouldMeetPin: false, canOverflow: true },
  ];
}

function findSchedule(ctx: Context): Schedule {
  const counts = dayCounts(ctx);
  for (const mode of modesFor(ctx.input.limits)) {
    for (const count of mode.shouldMeetPin ? counts : counts.slice(-1)) {
      const schedule = solve(ctx, count, mode);
      if (schedule) return schedule;
    }
  }
  throw new TripPlanError("INVALID_INPUT", "No schedule could be produced");
}

function planWarnings(ctx: Context, schedule: Schedule): PlanWarning[] {
  const warnings = schedule.days.flatMap(draft => draft.day.warnings);
  const beyond = [...ctx.locks.entries()].filter(([index]) => index >= schedule.days.length - 1);
  warnings.push(...beyond.map(([, lock]): PlanWarning => ({ code: "LOCKED_STAY_UNREACHABLE", atKm: lock.km, nightIndex: lock.nightIndex })));
  if (ctx.hasNoFittingOvernight && schedule.days.length > 1) warnings.push({ code: "NO_OVERNIGHT_FITS_HEIGHT" });
  if (isAfterPin(ctx, schedule.arrivalMs)) warnings.push({ code: "ARRIVAL_LATE" });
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
  const hasArrived = ctx.startKm >= ctx.totalKm;
  return toTripPlan(ctx, hasArrived ? { days: [], arrivalMs: ctx.startMs, stops: [] } : findSchedule(ctx));
}
