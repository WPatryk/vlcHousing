/**
 * Trip Planner engine (#41.2): a pure, deterministic day/block scheduler. No clock, I/O or randomness: time enters only
 * through `anchors` and `position.at`. Computed in UTC and formatted per node time zone (see `trip_planner_time.ts`).
 *
 * Strategy: try modes in order of preference: (1) preferred blocks,
 * (2) blocks stretched up to the maximum, both required to meet every pin (and, when darkness is forbidden and a provider is supplied,
 * to be dark-free: tried first); then (3) stretched but late, (4) cap-ignoring best effort, which is always infeasible. Before
 * searching a capped mode, the hotel graph is walked once (`lockChain`): if some stretch between the position, the locked stays
 * and the destination is longer than a day's cap with no hotel to break it, or needs more days than the nights between two locks
 * leave, no day count can work and the mode is skipped; otherwise the count starts at the fewest days the locks allow. Nights are
 * found by an iterative depth-first search over the days (an explicit stack, so the number of days is not limited by the call
 * stack): each night tries the hotels nearest the even split of the distance to the next fixed point (locked stay or destination)
 * first, ties to the earlier node, and only commits to one when the remaining days can be completed (every day within the cap, no
 * forbidden darkness, the last day on time and, with a pinned day count, on its own calendar date); otherwise it backtracks to the
 * next nearest. A hotel is an overnight candidate or a locked node; staying where the vehicle already is (a rest day) and arriving
 * at a locked hotel before its night are ordinary choices, and a lock belongs only to its own night. Failed (day, km, start time)
 * states are remembered, and locks are searched as entries, never per calendar slot. When days are unset, a breadth-first
 * feasibility pass visits each reachable (day, km, start time) once per mode to find the minimum count, then the ranked search
 * chooses its nights. This shares mandatory prefixes without treating a date-dependent daylight failure as permanent.
 *
 * Interpretations: days never start before `earliestStartLocalTime` (or that date's `dayDepartureTimes` entry), except the final day of an arrival-plus-days plan (also when
 * it is the only day), which may start earlier, never before local midnight or the end of the previous day, when that is the only
 * way to make the pinned arrival and that date has no chosen departure time; an explicit departure and a supplied position time are never moved. `lockedStays[].nightIndex`
 * counts nights of the whole trip (night 1 follows the departure date), also when `position` is given; a candidate with an
 * unknown garage height is kept, only a known-too-low one is skipped; consecutive nights at one hotel are zero-driving days.
 * A pinned day count is a fixed calendar horizon: the plan is feasible only when it spans exactly that many local calendar dates
 * (a drive that crosses local midnight spans one more), so a fallback that cannot keep the pin returns an infeasible plan whose
 * `derived` anchors still agree with each other (`derived.days` is the calendar days between the derived departure and arrival).
 * Elapsed dates advance the next day's calendar index and labels. A locked night must be reached by the next local day's
 * earliest departure; later arrival is rejected during pin-meeting search and warned in best effort.
 * Every elapsed sum is checked against local years 0100-9999, allowing the UTC offset margin internally. An unrepresentable
 * candidate fails its branch; if no representable schedule remains the result is `INVALID_INPUT`.
 */
import { kmFromStart } from "../routes/route_catalog";
import { departureTimeForDate, drivingAllowanceForDate } from "./day_driving_allowance";
import type { RouteDefinition, RouteNode } from "../routes/route_types";
import {
  assertValidExtras, assertValidLimits, assertValidPosition, assertValidRoute, assertValidStays, assertValidTravel, parseInstant, resolveAnchors,
  TripPlanError,
  type ResolvedAnchors,
} from "./trip_planner_input";
import { daysBetween, formatInstant, isRepresentable, localDate, localInstant, MS_PER_MINUTE, shiftDate, zoneOf } from "./trip_planner_time";
import type { BlockStop, DrivingLimits, PlanTripInput, PlanWarning, PlannedBlock, PlannedDay, TripPlan } from "./trip_planner_types";
import { darknessWarnings, exceeds, hardCapMinutes, loadWarnings, MINUTE_TOLERANCE, seasonalWarnings, type WarningBlock, type WhenDriven } from "./trip_planner_warnings";

export { TripPlanError } from "./trip_planner_input";

const MINUTES_PER_HOUR = 60;
const MS_PER_SECOND = 1000;
const DISTANCE_DECIMAL_FACTOR = 10;
const HEIGHT_MARGIN_M = 0.05;
const RADIANS_PER_DEGREE = Math.PI / 180;
/** Shorter blocks than this get no mid-block stop. */
const MIN_BLOCK_FOR_MID_STOP_MINUTES = 120;
const INFEASIBLE_CODES: PlanWarning["code"][] = ["DAILY_CAP_EXCEEDED", "LOCKED_STAY_UNREACHABLE", "ARRIVAL_LATE", "NO_OVERNIGHT_FITS_HEIGHT"];

interface Leg { startKm: number; endKm: number; kmh: number }
interface Candidate { id: string; km: number }
/** A fixed night: `dayIndex` is the planned day that ends with it. */
interface Lock { nodeId: string; km: number; nightIndex: number; dayIndex: number }
interface Target { index: number; km: number; lock?: Lock }
interface Stop { km: number; nodeId?: string; lock?: Lock; isBehind?: boolean }
interface Mode { cap: number; shouldMeetPin: boolean; canOverflow: boolean; shouldAvoidDark: boolean }
/** Where a search stands at the start of a day. */
interface Walk { dayIndex: number; fromKm: number; startMs: number }
/** A day of the search: the ways to end it, best first, and how many have been tried. */
interface Frame { walk: Walk; options: Stop[]; next: number }
interface DayStep { dayIndex: number; dayCount: number; fromKm: number; previousEndMs: number }
interface Block extends WarningBlock { toKm: number; stops: BlockStop[] }
interface DayDraft { day: PlannedDay; endMs: number; driving: number }
class CalendarBranchError extends TripPlanError {}

interface Schedule { days: DayDraft[]; arrivalMs: number; startMs: number }

interface Context {
  input: PlanTripInput;
  anchors: ResolvedAnchors;
  legs: Leg[];
  nodeKms: number[];
  totalKm: number;
  /** Where a night can be spent: overnight candidates that fit the vehicle, plus the nodes of locked stays. */
  hotels: Candidate[];
  hasNoFittingOvernight: boolean;
  startKm: number;
  startMs: number;
  firstDate: string;
  /** Whole trip days elapsed before the first planned day. */
  dayOffset: number;
  /** Fixed nights, ordered by planned day. */
  locks: Lock[];
}

const roundKm = (km: number): number => Math.round(km * DISTANCE_DECIMAL_FACTOR) / DISTANCE_DECIMAL_FACTOR;

/** Reject elapsed arithmetic outside the endpoint local calendar before using or formatting it. */
function representable(ms: number, zone: string): number {
  if (!isRepresentable(ms, zone)) throw new CalendarBranchError("INVALID_INPUT", "A computed time lies outside the dates the planner can represent");
  return ms;
}

/** `formatInstant` for an instant whose local date must still have a four-digit year. */
function format(ms: number, zone: string): string {
  if (!isRepresentable(ms, zone)) throw new CalendarBranchError("INVALID_INPUT", "A computed time lies outside the dates the planner can represent");
  const whole = formatInstant(ms, zone);
  const fractionMs = ((ms % MS_PER_SECOND) + MS_PER_SECOND) % MS_PER_SECOND;
  return fractionMs === 0 ? whole : whole.replace(/([+-]\d{2}:\d{2})$/, `.${String(Math.floor(fractionMs)).padStart(3, "0")}$1`);
}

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
/** Road km is scaled along the segment polyline; fixtures without geometry fall back to the two nodes. */
function pointAt(ctx: Context, km: number): { lat: number; lng: number } {
  const { nodes } = ctx.input.route;
  const index = nodeIndexAt(ctx, km);
  const from = nodes[index];
  const to = nodes[index + 1];
  if (!to) return from;
  const fraction = Math.min(1, Math.max(0, (km - ctx.nodeKms[index]) / (ctx.nodeKms[index + 1] - ctx.nodeKms[index])));
  const geometry = ctx.input.route.segments[index].polyline;
  const points = geometry.length >= 2 ? geometry : [[from.lat, from.lng], [to.lat, to.lng]];
  const lengths = points.slice(1).map((point, edge) => Math.hypot(point[0] - points[edge][0],
    (point[1] - points[edge][1]) * Math.cos((point[0] + points[edge][0]) / 2 * RADIANS_PER_DEGREE)));
  let left = lengths.reduce((sum, length) => sum + length, 0) * fraction;
  for (const [edge, length] of lengths.entries()) {
    if (left > length) { left -= length; continue; }
    const ratio = length === 0 ? 0 : left / length;
    return { lat: points[edge][0] + (points[edge + 1][0] - points[edge][0]) * ratio,
      lng: points[edge][1] + (points[edge + 1][1] - points[edge][1]) * ratio };
  }
  return to;
}
const zoneAt = (ctx: Context, km: number): string => zoneOf(nodeAt(ctx, km).country);

export function isClearanceTooLow(node: RouteNode, vehicleHeightM?: number): boolean {
  const garage = node.overnight?.typicalGarageHeightM;
  return vehicleHeightM !== undefined && garage !== undefined && garage < vehicleHeightM + HEIGHT_MARGIN_M;
}

function findCandidates(route: RouteDefinition, nodeKms: number[], vehicleHeightM?: number): { list: Candidate[]; hasNoneFitting: boolean } {
  const all = route.nodes.map((node, index) => ({ node, km: nodeKms[index] })).filter(item => item.node.kind === "overnight_candidate");
  const fitting = all.filter(item => !isClearanceTooLow(item.node, vehicleHeightM));
  const chosen = fitting.length > 0 ? fitting : all;
  return { list: chosen.map(item => ({ id: item.node.id, km: item.km })), hasNoneFitting: fitting.length === 0 && all.length > 0 };
}

function indexLocks(input: PlanTripInput, nodeKms: number[], dayOffset: number): Lock[] {
  const locks = (input.lockedStays ?? []).map(stay => ({ nodeId: stay.nodeId, nightIndex: stay.nightIndex, dayIndex: stay.nightIndex - dayOffset - 1,
    km: nodeKms[input.route.nodes.findIndex(node => node.id === stay.nodeId)] }));
  return locks.filter(lock => lock.dayIndex >= 0).sort((first, second) => first.dayIndex - second.dayIndex);
}

/** Overnight candidates plus each locked node that is not one already. */
function withLockedHotels(candidates: Candidate[], locks: Lock[]): Candidate[] {
  const lockedNodes = new Map(locks.map(lock => [lock.nodeId, { id: lock.nodeId, km: lock.km }]));
  return [...candidates, ...[...lockedNodes.values()].filter(hotel => !candidates.some(candidate => candidate.id === hotel.id))];
}

function createContext(input: PlanTripInput): Context {
  const { route, limits } = input;
  assertValidRoute(route);
  assertValidLimits(limits);
  assertValidExtras(input);
  assertValidStays(input.lockedStays ?? [], route);
  const nodeKms = route.nodes.map(node => kmFromStart(route, node.id));
  const legs = buildLegs(route, nodeKms, limits);
  assertValidTravel(nodeKms, legs.map(leg => (leg.endKm - leg.startKm) / leg.kmh * MINUTES_PER_HOUR));
  const totalKm = nodeKms[nodeKms.length - 1];
  if (input.position) assertValidPosition(input.position, totalKm);
  const anchors = resolveAnchors(input.anchors, limits, route);
  const startKm = input.position?.kmFromStart ?? 0;
  const startMs = input.position ? parseInstant(input.position.at, "position.at") : anchors.departureMs;
  const found = findCandidates(route, nodeKms, input.vehicleHeightM);
  const base: Context = { input, anchors, legs, nodeKms, totalKm, hotels: found.list,
    hasNoFittingOvernight: found.hasNoneFitting, startKm, startMs, firstDate: "", dayOffset: 0, locks: [] };
  const firstDate = localDate(startMs, zoneAt(base, startKm));
  const dayOffset = Math.max(0, daysBetween(localDate(anchors.departureMs, zoneOf(route.nodes[0].country)), firstDate));
  const locks = indexLocks(input, nodeKms, dayOffset);
  return { ...base, firstDate, dayOffset, locks, hotels: withLockedHotels(found.list, locks) };
}

/** The day counts to try, smallest first: the pinned count, or every count the calendar between the start and the pinned arrival allows. */
function dayRange(ctx: Context): { first: number; last: number } {
  const { days, pinMs } = ctx.anchors;
  if (days !== undefined) return { first: Math.max(1, days - ctx.dayOffset), last: Math.max(1, days - ctx.dayOffset) };
  const lastDate = localDate(pinMs as number, zoneAt(ctx, ctx.totalKm));
  return { first: 1, last: Math.max(1, daysBetween(ctx.firstDate, lastDate) + 1) };
}

function makeBlock(ctx: Context, range: { fromKm: number; toKm: number; hasBreakAfter: boolean }, startMs: number): Block {
  const { limits } = ctx.input;
  const driving = Math.round(drivingMinutes(ctx.legs, range.fromKm, range.toKm));
  const midStop = driving >= MIN_BLOCK_FOR_MID_STOP_MINUTES ? limits.midBlockStopMinutes : 0;
  const stops: BlockStop[] = [];
  if (midStop > 0) stops.push({ atKm: roundKm(kmAfter(ctx.legs, range.fromKm, driving / 2)), minutes: midStop, kind: "mid_block" });
  if (range.hasBreakAfter && limits.mainBreakMinutes > 0) stops.push({ atKm: range.toKm, minutes: limits.mainBreakMinutes, kind: "main_break" });
  return { fromKm: range.fromKm, toKm: range.toKm, startMs, driving, stops, endMs: representable(startMs + (driving + midStop) * MS_PER_MINUTE, zoneAt(ctx, range.toKm)) };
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
    at = representable(block.endMs + (index < count - 1 ? limits.mainBreakMinutes * MS_PER_MINUTE : 0), zoneAt(ctx, toKm));
  }
  return { blocks, wheel, endMs: blocks.length > 0 ? blocks[blocks.length - 1].endMs : startMs };
}

/** Waiting changes elapsed time, never wheel time or an explicit first departure. */
function waitForSunrise(ctx: Context, planned: ReturnType<typeof planBlocks>, startMs: number): ReturnType<typeof planBlocks> {
  let at = startMs;
  const blocks = planned.blocks.map((block, index) => {
    const point = pointAt(ctx, block.fromKm);
    const date = localDate(at, zoneAt(ctx, block.fromKm));
    const sunrise = parseInstant(ctx.input.daylight!(date, point.lat, point.lng).sunrise, "daylight sunrise");
    const isPinnedDeparture = index === 0 && startMs === ctx.startMs && !ctx.input.position && ctx.input.anchors.departureAt !== undefined;
    const start = isPinnedDeparture ? at : Math.max(at, sunrise);
    const shifted = { ...block, startMs: start, endMs: representable(start + block.endMs - block.startMs, zoneAt(ctx, block.toKm)) };
    at = shifted.endMs + ctx.input.limits.mainBreakMinutes * MS_PER_MINUTE;
    return shifted;
  });
  return { ...planned, blocks, endMs: blocks.at(-1)?.endMs ?? startMs };
}

function partitionBlocks(ctx: Context, range: { startKm: number; endKm: number; startMs: number }, minutes: number[]): ReturnType<typeof planBlocks> {
  const { startKm, endKm, startMs } = range;
  const wheel = drivingMinutes(ctx.legs, startKm, endKm);
  let driven = 0;
  let fromKm = startKm;
  let at = startMs;
  const blocks = minutes.map((duration, index) => {
    driven += duration;
    const toKm = index === minutes.length - 1 ? endKm : roundKm(kmAfter(ctx.legs, startKm, driven));
    const block = makeBlock(ctx, { fromKm, toKm, hasBreakAfter: index < minutes.length - 1 }, at);
    fromKm = toKm;
    at = block.endMs + ctx.input.limits.mainBreakMinutes * MS_PER_MINUTE;
    return block;
  });
  return { wheel, blocks, endMs: blocks.at(-1)?.endMs ?? startMs };
}

/** Equal blocks first, then front/back-loaded preferred lengths, bounded by the same count and mode cap. */
function scheduleBlocks(ctx: Context, mode: Mode, startKm: number, endKm: number, startMs: number): ReturnType<typeof planBlocks> {
  const regular = planBlocks(ctx, startKm, endKm, startMs);
  if (!mode.shouldAvoidDark || regular.blocks.length === 0) return regular;
  const first = waitForSunrise(ctx, regular, startMs);
  if (!isForbiddenDark(ctx, first)) return first;
  const { limits } = ctx.input;
  const date = localDate(startMs, zoneAt(ctx, startKm));
  const preferredCap = Math.max(0, Math.min(limits.maxBlocksPerDay * limits.preferredBlockMinutes,
    drivingAllowanceForDate(limits, date)) - drivenBeforePosition(ctx, date));
  const cap = mode.cap <= preferredCap ? limits.preferredBlockMinutes : limits.maxBlockMinutes;
  const lengths = Array.from({ length: regular.blocks.length }, (_, index) => Math.min(cap, regular.wheel - index * cap)).filter(value => value > 0);
  for (const minutes of [lengths, [...lengths].reverse()]) {
    const planned = waitForSunrise(ctx, partitionBlocks(ctx, { startKm, endKm, startMs }, minutes), startMs);
    if (!isForbiddenDark(ctx, planned)) return planned;
  }
  return first;
}

function nextDayStart(ctx: Context, step: DayStep): number {
  const date = shiftDate(ctx.firstDate, step.dayIndex);
  return Math.max(step.previousEndMs, localInstant(date, departureTimeForDate(ctx.input.limits, date), zoneAt(ctx, step.fromKm)));
}

function nextTarget(ctx: Context, dayIndex: number, dayCount: number): Target {
  const lock = ctx.locks.find(item => item.dayIndex >= dayIndex);
  return lock && lock.dayIndex < dayCount - 1 ? { index: lock.dayIndex, km: lock.km, lock } : { index: dayCount - 1, km: ctx.totalKm };
}

/** Only an arrival-plus-days plan that meets the pin may start its final day early, never a day whose start is a supplied position time or a chosen departure time. */
function canStartEarly(ctx: Context, mode: Mode, step: DayStep): boolean {
  const isPositionDay = step.dayIndex === 0 && ctx.input.position !== undefined;
  const isChosenTime = ctx.input.limits.dayDepartureTimes?.some(rule => rule.date === shiftDate(ctx.firstDate, step.dayIndex)) === true;
  return mode.shouldMeetPin && ctx.anchors.canStartFinalDayEarly && ctx.anchors.pinMs !== undefined && step.dayIndex === step.dayCount - 1 && !isPositionDay && !isChosenTime;
}

/** Where a day starts: the earliest start (day 1: the departure), or earlier on the final day of an arrival-plus-days plan that needs it to make the pin (only in plans that meet the pin within the caps). */
function dayStartMs(ctx: Context, mode: Mode, step: DayStep): number {
  const regular = step.dayIndex === 0 ? ctx.startMs : nextDayStart(ctx, step);
  if (!canStartEarly(ctx, mode, step)) return regular;
  const elapsedMs = planBlocks(ctx, step.fromKm, ctx.totalKm, regular).endMs - regular;
  const midnight = localInstant(shiftDate(ctx.firstDate, step.dayIndex), "00:00", zoneAt(ctx, step.fromKm));
  const earliestUseful = (ctx.anchors.pinMs as number) - elapsedMs;
  return earliestUseful < regular && earliestUseful >= Math.max(step.previousEndMs, midnight) ? earliestUseful : regular;
}

/** A night here works when the day stays within the cap and the rest of the distance fits the remaining days' caps. Staying put (a rest day) and reaching a locked hotel early are allowed. */
function isNightReachable(ctx: Context, mode: Mode, step: { prevKm: number; target: Target; daysLeft: number }, hotel: Candidate): boolean {
  const { prevKm, target, daysLeft } = step;
  if (hotel.km < prevKm - MINUTE_TOLERANCE || hotel.km > target.km + MINUTE_TOLERANCE) return false;
  if (exceeds(drivingMinutes(ctx.legs, prevKm, hotel.km), mode.cap)) return false;
  if (ctx.input.limits.dayDrivingAllowances?.length) return true;
  return !exceeds(drivingMinutes(ctx.legs, hotel.km, target.km), (daysLeft - 1) * mode.cap);
}

/** Reachable hotels nearest the even split first; equally near ones go earliest first. */
function rankNights(ctx: Context, mode: Mode, step: { prevKm: number; target: Target; daysLeft: number }): Candidate[] {
  const natural = step.prevKm + (step.target.km - step.prevKm) / step.daysLeft;
  return ctx.hotels.filter(hotel => isNightReachable(ctx, mode, step, hotel))
    .sort((first, second) => Math.abs(first.km - natural) - Math.abs(second.km - natural) || first.km - second.km);
}

/** The day ends exactly at the fixed point (locked stay or destination); a lock at the current km is a zero-driving day, one behind it is unreachable. */
function endAtTarget(ctx: Context, mode: Mode, prevKm: number, target: Target): Stop | undefined {
  const stop = { km: target.km, nodeId: target.lock?.nodeId, lock: target.lock };
  if (target.km < prevKm - MINUTE_TOLERANCE) return mode.canOverflow ? { ...stop, km: prevKm, isBehind: true } : undefined;
  return exceeds(drivingMinutes(ctx.legs, prevKm, target.km), mode.cap) ? undefined : stop;
}

/** Cap-ignoring best effort when no hotel fits: go on to the fixed point, never backwards, and carry no lock because the lock belongs to a later night. */
function overflowStop(walk: Walk, target: Target): Stop {
  const km = Math.max(target.km, walk.fromKm);
  return { km, nodeId: km === target.km ? target.lock?.nodeId : undefined };
}

/** Every way to end the day that starts at `walk`, best first. */
function stopOptions(ctx: Context, mode: Mode, dayCount: number, walk: Walk): Stop[] {
  const dayMode = modeForDay(ctx, mode, walk);
  const target = nextTarget(ctx, walk.dayIndex, dayCount);
  const daysLeft = target.index - walk.dayIndex + 1;
  if (daysLeft === 1) return [endAtTarget(ctx, dayMode, walk.fromKm, target)].filter(stop => stop !== undefined);
  const nights = rankNights(ctx, dayMode, { prevKm: walk.fromKm, target, daysLeft }).map((pick): Stop => ({ km: pick.km, nodeId: pick.id }));
  return nights.length > 0 || !mode.canOverflow ? nights : [overflowStop(walk, target)];
}

function modeForDay(ctx: Context, mode: Mode, walk: Walk): Mode {
  if (mode.canOverflow) return mode;
  const date = localDate(walk.startMs, zoneAt(ctx, walk.fromKm));
  return { ...mode, cap: Math.max(0, Math.min(mode.cap, drivingAllowanceForDate(ctx.input.limits, date)) - drivenBeforePosition(ctx, date)) };
}

function drivenBeforePosition(ctx: Context, date: string): number {
  const position = ctx.input.position;
  if (!position || localDate(Date.parse(position.at), zoneAt(ctx, position.kmFromStart)) !== date) return 0;
  return position.drivingMinutesToday ?? 0;
}

const isAfterPin = (ctx: Context, arrivalMs: number): boolean => ctx.anchors.pinMs !== undefined && arrivalMs > ctx.anchors.pinMs;

interface Arrival { dayCount: number; dayIndex: number; endMs: number }

/** With a pinned day count the arrival must come on the last day of the horizon and end on that day's own calendar date (a drive that crosses midnight spans one more date). */
function isHorizonMissed(ctx: Context, arrival: Arrival): boolean {
  if (ctx.anchors.days === undefined) return false;
  return arrival.dayIndex !== arrival.dayCount - 1 || localDate(arrival.endMs, zoneAt(ctx, ctx.totalKm)) !== shiftDate(ctx.firstDate, arrival.dayIndex);
}

/** Plans that must meet the pins refuse an arrival after the pinned arrival or outside the pinned day count. */
function isArrivalRejected(ctx: Context, mode: Mode, arrival: Arrival): boolean {
  return mode.shouldMeetPin && (isAfterPin(ctx, arrival.endMs) || isHorizonMissed(ctx, arrival));
}

/** Whether the day breaks the forbidden-darkness rule; only `shouldAvoidDark` modes, which exist when darkness is forbidden and a provider was supplied, ask. */
function isForbiddenDark(ctx: Context, planned: { blocks: Block[] }): boolean {
  return scheduledDarknessWarnings(ctx, planned.blocks).length > 0;
}

function scheduledDarknessWarnings(ctx: Context, blocks: Block[]): PlanWarning[] {
  return blocks.flatMap(block => {
    const start = localDate(block.startMs, zoneAt(ctx, block.fromKm));
    const end = localDate(block.endMs, zoneAt(ctx, block.toKm));
    const warnings = darknessWarnings([block], { start, end }, km => pointAt(ctx, km), ctx.input.daylight);
    return start === end ? warnings : [...warnings, { code: "AFTER_DARK" as const, atKm: block.fromKm }];
  });
}

function isLockDateMissed(ctx: Context, stop: Stop, endMs: number): boolean {
  if (stop.lock === undefined) return false;
  const nextDate = shiftDate(ctx.firstDate, stop.lock.dayIndex + 1);
  return endMs > localInstant(nextDate, departureTimeForDate(ctx.input.limits, nextDate), zoneAt(ctx, stop.km));
}

/** Only calendar failures belong to a candidate; invalid provider answers and programming errors still escape. */
function tryAdvance(ctx: Context, mode: Mode, dayCount: number, step: { walk: Walk; stop: Stop }): ReturnType<typeof advance> {
  try { return advance(ctx, mode, dayCount, step); }
  catch (error) {
    if (!(error instanceof CalendarBranchError)) throw error;
    return undefined;
  }
}

/** After ending the day at `walk` with `stop`: "arrived", the next day's start, or undefined when the plan cannot go on (cap, darkness, late arrival, no day left). */
function advance(ctx: Context, mode: Mode, dayCount: number, step: { walk: Walk; stop: Stop }): Walk | "arrived" | undefined {
  const { walk, stop } = step;
  const planned = scheduleBlocks(ctx, mode, walk.fromKm, stop.km, walk.startMs);
  if (mode.shouldMeetPin && isLockDateMissed(ctx, stop, planned.endMs)) return undefined;
  if (mode.shouldAvoidDark && isForbiddenDark(ctx, planned)) return undefined;
  if (stop.km >= ctx.totalKm) return isArrivalRejected(ctx, mode, { dayCount, dayIndex: walk.dayIndex, endMs: planned.endMs }) ? undefined : "arrived";
  const dayIndex = Math.max(walk.dayIndex + 1, daysBetween(ctx.firstDate, localDate(planned.endMs, zoneAt(ctx, stop.km))));
  if (mode.shouldMeetPin && ctx.locks.some(lock => lock.dayIndex > walk.dayIndex && lock.dayIndex < dayIndex)) return undefined;
  if (dayIndex >= dayCount) return undefined;
  return { dayIndex, fromKm: stop.km, startMs: dayStartMs(ctx, mode, { dayIndex, dayCount, fromKm: stop.km, previousEndMs: planned.endMs }) };
}

const walkKey = (walk: Walk): string => `${walk.dayIndex}|${walk.fromKm}|${walk.startMs}`;

/** Iterative depth-first search for the stops of every day. Nearest options first; a state that failed once is never retried. */
function search(ctx: Context, mode: Mode, dayCount: number): Array<{ walk: Walk; stop: Stop }> | undefined {
  const firstStart = dayStartMs(ctx, mode, { dayIndex: 0, dayCount, fromKm: ctx.startKm, previousEndMs: Number.NEGATIVE_INFINITY });
  const open = (walk: Walk): Frame => ({ walk, options: stopOptions(ctx, mode, dayCount, walk), next: 0 });
  const frames = [open({ dayIndex: 0, fromKm: ctx.startKm, startMs: firstStart })];
  const failed = new Set<string>();
  while (frames.length > 0) {
    const frame = frames[frames.length - 1];
    if (frame.next >= frame.options.length) {
      failed.add(walkKey(frame.walk));
      frames.pop();
      continue;
    }
    const outcome = tryAdvance(ctx, mode, dayCount, { walk: frame.walk, stop: frame.options[frame.next++] });
    if (outcome === "arrived") return frames.map(item => ({ walk: item.walk, stop: item.options[item.next - 1] }));
    if (outcome && !failed.has(walkKey(outcome))) frames.push(open(outcome));
  }
  return undefined;
}

function chooseStops(ctx: Context, dayCount: number, mode: Mode): ReturnType<typeof search> {
  const lastLock = ctx.locks[ctx.locks.length - 1];
  const hasLockBeyondTrip = lastLock !== undefined && lastLock.dayIndex >= dayCount - 1;
  return hasLockBeyondTrip && !mode.canOverflow ? undefined : search(ctx, mode, dayCount);
}

/** When each stretch of road in a day's blocks is driven. A stop at a km delays the segment entered there but not the segment left there. */
function drivenWindow(ctx: Context, blocks: Block[]): WhenDriven {
  const clockAt = (km: number, edge: "enter" | "leave"): number => {
    const block = blocks.find(item => (edge === "enter" ? item.fromKm <= km && km < item.toKm : item.fromKm < km && km <= item.toKm)) ?? blocks[blocks.length - 1];
    if (km >= block.toKm) return block.endMs;
    if (km <= block.fromKm) return block.startMs;
    const hasPassed = (stop: BlockStop): boolean => (edge === "enter" ? km >= stop.atKm : km > stop.atKm);
    const midStopMinutes = block.stops.filter(stop => stop.kind === "mid_block" && hasPassed(stop)).reduce((sum, stop) => sum + stop.minutes, 0);
    return block.startMs + (drivingMinutes(ctx.legs, block.fromKm, km) + midStopMinutes) * MS_PER_MINUTE;
  };
  return range => ({ startMs: clockAt(range.fromKm, "enter"), endMs: clockAt(range.toKm, "leave") });
}

function toPlannedBlock(ctx: Context, block: Block): PlannedBlock {
  return { startAt: format(block.startMs, zoneAt(ctx, block.fromKm)), endAt: format(block.endMs, zoneAt(ctx, block.toKm)),
    fromKm: block.fromKm, toKm: block.toKm, stops: block.stops };
}

function buildDay(ctx: Context, mode: Mode, startKm: number, startMs: number, stop: Stop): DayDraft {
  const { limits, route } = ctx.input;
  const planned = scheduleBlocks(ctx, mode, startKm, stop.km, startMs);
  const firstDriveMs = planned.blocks[0]?.startMs ?? startMs;
  const date = localDate(firstDriveMs, zoneAt(ctx, startKm));
  if (mode.shouldAvoidDark) startMs = Math.min(firstDriveMs, Math.max(startMs, localInstant(date, departureTimeForDate(limits, date), zoneAt(ctx, startKm))));
  const isFinal = stop.km >= ctx.totalKm;
  const load = { startKm, wheelMinutes: planned.wheel, elapsedMinutes: (planned.endMs - startMs) / MS_PER_MINUTE, blocks: planned.blocks,
    lockedNightIndex: stop.lock?.nightIndex, isLockBehind: stop.isBehind === true };
  const sunlit = limits.darkness === "ignore" ? undefined : ctx.input.daylight;
  const warnings = [...loadWarnings(load, { ...limits, maxDailyDrivingMinutes: Math.max(0,
    Math.min(limits.maxBlocksPerDay * limits.maxBlockMinutes, drivingAllowanceForDate(limits, date)) - drivenBeforePosition(ctx, date)) }),
    ...(isLockDateMissed(ctx, stop, planned.endMs) ? [{ code: "LOCKED_STAY_UNREACHABLE" as const, nightIndex: stop.lock?.nightIndex, atKm: stop.km }] : []),
    ...(mode.shouldAvoidDark ? scheduledDarknessWarnings(ctx, planned.blocks) : darknessWarnings(planned.blocks, date, km => pointAt(ctx, km), sunlit)),
    ...seasonalWarnings(route, ctx.nodeKms, { fromKm: startKm, toKm: stop.km }, drivenWindow(ctx, planned.blocks), ctx.input.equipment)];
  const day: PlannedDay = { date, startAt: format(startMs, zoneAt(ctx, startKm)), endAt: format(planned.endMs, zoneAt(ctx, stop.km)),
    startKm, endKm: stop.km, blocks: planned.blocks.map(block => toPlannedBlock(ctx, block)),
    ...(isFinal ? {} : { overnightNodeId: stop.nodeId }), lockedStay: stop.lock !== undefined, warnings };
  return { day, endMs: planned.endMs, driving: planned.blocks.reduce((sum, block) => sum + block.driving, 0) };
}

function solve(ctx: Context, dayCount: number, mode: Mode): Schedule | undefined {
  const stops = chooseStops(ctx, dayCount, mode);
  if (!stops) return undefined;
  const days = stops.map(({ walk, stop }) => buildDay(ctx, mode, walk.fromKm, walk.startMs, stop));
  const startMs = days[0].day.blocks[0] ? parseInstant(days[0].day.blocks[0].startAt, "first block") : stops[0].walk.startMs;
  return { days, arrivalMs: days[days.length - 1].endMs, startMs };
}

/** Most preferred first. With forbidden darkness and a provider, dark-free plans are tried before any that has to break the rule. */
function modesFor(input: PlanTripInput): Mode[] {
  const limits = { ...input.limits, maxDailyDrivingMinutes: Math.max(input.limits.maxDailyDrivingMinutes,
    ...(input.limits.dayDrivingAllowances ?? []).map(rule => rule.minutes)) };
  const preferredCap = Math.min(limits.maxBlocksPerDay * limits.preferredBlockMinutes, limits.maxDailyDrivingMinutes);
  const meetPin = [
    { cap: preferredCap, shouldMeetPin: true, canOverflow: false, shouldAvoidDark: false },
    { cap: hardCapMinutes(limits), shouldMeetPin: true, canOverflow: false, shouldAvoidDark: false },
  ];
  const darkFree = limits.darkness === "forbid" && input.daylight !== undefined ? meetPin.map(mode => ({ ...mode, shouldAvoidDark: true })) : [];
  return [...darkFree, ...meetPin,
    { cap: hardCapMinutes(limits), shouldMeetPin: false, canOverflow: false, shouldAvoidDark: false },
    { cap: Infinity, shouldMeetPin: false, canOverflow: true, shouldAvoidDark: false }];
}

/**
 * Fewest days to get from `fromKm` to `toKm`, each day within `capMinutes` of wheel time and each night but the last at a hotel;
 * Infinity when some stretch is longer than a day and has no hotel to break it. Greedy farthest-hotel hops are optimal on a line.
 */
function minDaysBetween(ctx: Context, capMinutes: number, range: { fromKm: number; toKm: number }): number {
  if (range.toKm < range.fromKm - MINUTE_TOLERANCE) return Number.POSITIVE_INFINITY;
  let km = range.fromKm;
  let days = 1;
  while (exceeds(drivingMinutes(ctx.legs, km, range.toKm), capMinutes)) {
    const reachable = ctx.hotels.filter(hotel => hotel.km > km + MINUTE_TOLERANCE && hotel.km < range.toKm - MINUTE_TOLERANCE
      && !exceeds(drivingMinutes(ctx.legs, km, hotel.km), capMinutes));
    if (reachable.length === 0) return Number.POSITIVE_INFINITY;
    km = Math.max(...reachable.map(hotel => hotel.km));
    days++;
  }
  return days;
}

/**
 * What the fixed points (position, locked stays, destination) allow under a daily cap, whatever the day count: whether every
 * stretch between neighbouring fixed points can be driven in the days between their nights, and the fewest days in total.
 * It ignores pins, darkness and clock times, so it only rules out what no search could find; the hotel graph is walked once per mode.
 */
function lockChain(ctx: Context, capMinutes: number): { isReachable: boolean; minDayCount: number } {
  let previous = { km: ctx.startKm, dayIndex: -1 };
  for (const lock of ctx.locks) {
    const needed = minDaysBetween(ctx, capMinutes, { fromKm: previous.km, toKm: lock.km });
    if (needed > lock.dayIndex - previous.dayIndex) return { isReachable: false, minDayCount: Number.POSITIVE_INFINITY };
    previous = lock;
  }
  return { isReachable: true, minDayCount: previous.dayIndex + 1 + minDaysBetween(ctx, capMinutes, { fromKm: previous.km, toKm: ctx.totalKm }) };
}

/** Smallest day count worth searching in a mode; Infinity when its cap cannot connect the fixed points at all. The cap-ignoring mode has no such limit. */
function firstCountFor(ctx: Context, mode: Mode, firstCount: number): number {
  if (mode.canOverflow) return firstCount;
  const chain = lockChain(ctx, mode.cap);
  return chain.isReachable ? Math.max(firstCount, chain.minDayCount) : Number.POSITIVE_INFINITY;
}

/** With no pinned count, visit each reachable clock/position once per mode, in day order. A provider may change on any date. */
function discoverCount(ctx: Context, mode: Mode, range: { first: number; last: number }): number {
  let frontier: Walk[] = [{ dayIndex: 0, fromKm: ctx.startKm, startMs: ctx.startMs }];
  while (frontier.length > 0) {
    const next = new Map<string, Walk>();
    for (const walk of frontier) {
      const target = nextTarget(ctx, walk.dayIndex, range.last);
      const options = stopOptions(ctx, mode, range.last, walk);
      if (!target.lock) {
        const final = endAtTarget(ctx, modeForDay(ctx, mode, walk), walk.fromKm, target);
        if (final && !options.some(stop => stop.km === final.km)) options.push(final);
      }
      for (const stop of options) {
        const outcome = tryAdvance(ctx, mode, range.last, { walk, stop });
        if (outcome === "arrived") return Math.max(range.first, walk.dayIndex + 1);
        if (outcome) next.set(walkKey(outcome), outcome);
      }
    }
    frontier = [...next.values()];
  }
  return Number.POSITIVE_INFINITY;
}

/** A position can wait until the next date, but cannot skip a booked night. Historical input stays intact. */
function searchContexts(ctx: Context, mode: Mode): Context[] {
  if (!mode.shouldAvoidDark || !ctx.input.position || dayRange(ctx).last <= 1 || ctx.locks.some(lock => lock.dayIndex === 0)) return [ctx];
  const firstDate = shiftDate(ctx.firstDate, 1);
  const dayOffset = ctx.dayOffset + 1;
  const startMs = localInstant(firstDate, departureTimeForDate(ctx.input.limits, firstDate), zoneAt(ctx, ctx.startKm));
  return [ctx, { ...ctx, startMs, firstDate, dayOffset, locks: indexLocks(ctx.input, ctx.nodeKms, dayOffset) }];
}

function scheduleInMode(ctx: Context, mode: Mode): Schedule | undefined {
  const { first, last } = dayRange(ctx);
  const minimum = firstCountFor(ctx, mode, first);
  if (minimum > last) return undefined;
  const count = ctx.anchors.days === undefined ? discoverCount(ctx, mode, { first: minimum, last }) : minimum;
  return count <= last ? solve(ctx, count, mode) : undefined;
}

function findSchedule(ctx: Context): Schedule {
  for (const mode of modesFor(ctx.input)) {
    for (const candidate of searchContexts(ctx, mode)) {
      const schedule = scheduleInMode(candidate, mode);
      if (schedule) return schedule;
    }
  }
  throw new TripPlanError("INVALID_INPUT", "No schedule could be produced");
}

function planWarnings(ctx: Context, schedule: Schedule): PlanWarning[] {
  const warnings = schedule.days.flatMap(draft => draft.day.warnings);
  const kept = new Set(schedule.days.filter(draft => draft.day.lockedStay).map(draft => `${draft.day.overnightNodeId}|${draft.day.date}`));
  const beyond = ctx.locks.filter(lock => !kept.has(`${lock.nodeId}|${shiftDate(ctx.firstDate, lock.dayIndex)}`));
  warnings.push(...beyond.map((lock): PlanWarning => ({ code: "LOCKED_STAY_UNREACHABLE", atKm: lock.km, nightIndex: lock.nightIndex })));
  if (ctx.hasNoFittingOvernight && schedule.days.length > 1) warnings.push({ code: "NO_OVERNIGHT_FITS_HEIGHT" });
  if (isAfterPin(ctx, schedule.arrivalMs)) warnings.push({ code: "ARRIVAL_LATE" });
  return warnings;
}

/** Arrival + days derives the departure, which moves when a one-day plan starts early; a supplied position never changes it. */
const derivedDepartureMs = (ctx: Context, schedule: Schedule): number => (ctx.input.position ? ctx.anchors.departureMs : schedule.startMs);

/** Calendar days, inclusive, from the derived departure's local date to the local date of `arrivalMs`. */
function calendarSpan(ctx: Context, schedule: Schedule, arrivalMs: number): number {
  const departureDate = localDate(derivedDepartureMs(ctx, schedule), zoneOf(ctx.input.route.nodes[0].country));
  return daysBetween(departureDate, localDate(arrivalMs, zoneAt(ctx, ctx.totalKm))) + 1;
}

/** The days between the derived departure and arrival, so the returned anchors agree with each other (also when a fallback abandoned the pinned count). */
function derivedDays(ctx: Context, schedule: Schedule): number {
  const { days, pinMs } = ctx.anchors;
  if (schedule.days.length === 0) return days ?? ctx.dayOffset + 1;
  return calendarSpan(ctx, schedule, days === undefined ? schedule.arrivalMs : pinMs ?? schedule.arrivalMs);
}

/** A pinned day count is kept only when the plan really spans that many local calendar dates; the pinned count itself is never rewritten to fit. */
function isHorizonMet(ctx: Context, schedule: Schedule): boolean {
  const { days } = ctx.anchors;
  return days === undefined || schedule.days.length === 0 || calendarSpan(ctx, schedule, schedule.arrivalMs) === days;
}

function toTripPlan(ctx: Context, schedule: Schedule): TripPlan {
  const { route, anchors: input, limits } = ctx.input;
  const originZone = zoneOf(route.nodes[0].country);
  const destinationZone = zoneAt(ctx, ctx.totalKm);
  const warnings = planWarnings(ctx, schedule);
  const hasForbiddenDark = limits.darkness === "forbid" && warnings.some(warning => warning.code === "AFTER_DARK");
  const { pinMs } = ctx.anchors;
  return {
    feasible: !hasForbiddenDark && !warnings.some(warning => INFEASIBLE_CODES.includes(warning.code)) && isHorizonMet(ctx, schedule),
    derived: { departureAt: input.departureAt ?? format(derivedDepartureMs(ctx, schedule), originZone),
      arrivalAt: input.arrivalAt ?? format(schedule.arrivalMs, destinationZone), days: derivedDays(ctx, schedule) },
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
  return toTripPlan(ctx, hasArrived ? { days: [], arrivalMs: ctx.startMs, startMs: ctx.startMs } : findSchedule(ctx));
}
