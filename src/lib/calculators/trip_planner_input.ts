/**
 * Input validation for `planTrip` (#41.2). Every rejection throws `TripPlanError`; nothing is defaulted or guessed.
 * Anchors: exactly two of {departureAt, arrivalAt, days} must be pinned. A third is accepted only when it agrees with
 * the other two (days equals the local calendar days from departure date to arrival date, inclusive); otherwise it rejects.
 */
import type { RouteDefinition } from "../routes/route_types";
import { dayDepartureTimeSchema, dayDrivingAllowanceSchema, departureTimeForDate } from "./day_driving_allowance";
import { CALENDAR_SPAN_MS, daysBetween, isRepresentable, localDate, localInstant, MS_PER_DAY, MS_PER_MINUTE, shiftDate, zoneOf } from "./trip_planner_time";
import type { DrivingLimits, LockedStay, PlanTripInput, TripAnchors, TripPosition } from "./trip_planner_types";

export type TripPlanErrorCode = "INVALID_ANCHORS" | "INVALID_INPUT";
export const ARRIVAL_BEFORE_DEPARTURE_ERROR = "arrivalAt must be after departureAt";
export const OUTSIDE_PLANNER_YEARS_ERROR = "lies outside the years 0100-9999 the planner can represent";

export class TripPlanError extends Error {
  readonly code: TripPlanErrorCode;

  constructor(code: TripPlanErrorCode, message: string) {
    super(message);
    this.name = "TripPlanError";
    this.code = code;
  }
}

export interface ResolvedAnchors {
  departureMs: number;
  /** Pinned arrival; undefined when only departure and days are pinned. */
  pinMs?: number;
  /** Total trip days; undefined when the planner must find the minimum. */
  days?: number;
  /** Arrival + days derives the departure, so the final day may start before the earliest start when it must. */
  canStartFinalDayEarly: boolean;
}

/** Groups: year, month, day, hour, minute, second, fraction, then (for a numeric offset) sign, hours, minutes. */
const ISO_WITH_OFFSET = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(?:Z|([+-])(\d{2}):(\d{2}))$/;
const MINUTES_PER_HOUR = 60;
const MAX_OFFSET_HOURS = 23;
const MAX_OFFSET_MINUTES = 59;
const MS_DIGITS = 3;
const LOCAL_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const POSITIVE_LIMITS = ["preferredBlockMinutes", "maxBlockMinutes", "maxDailyDrivingMinutes", "dayElapsedWarnMinutes", "paceKmh"] as const;
const NON_NEGATIVE_LIMITS = ["midBlockStopMinutes", "mainBreakMinutes"] as const;
const DARKNESS_MODES = ["warn", "forbid", "ignore"];
const PINNED_ANCHORS_REQUIRED = 2;

function reject(isInvalid: boolean, code: TripPlanErrorCode, message: string): void {
  if (isInvalid) throw new TripPlanError(code, message);
}

const isPositive = (value: unknown): boolean => typeof value === "number" && Number.isFinite(value) && value > 0;

/**
 * Epoch ms of an ISO 8601 instant that carries an explicit offset or Z. The wall-clock components are read from the text,
 * and must survive a round trip through UTC arithmetic: "2026-02-30" would normalise to March 2, so it rejects.
 */
export function parseInstant(value: unknown, field: string, code: TripPlanErrorCode = "INVALID_INPUT"): number {
  const match = typeof value === "string" ? ISO_WITH_OFFSET.exec(value) : null;
  const ms = match ? instantFromParts(match) : Number.NaN;
  reject(Number.isNaN(ms), code, `${field} must be a real calendar date and time (ISO 8601) with a UTC offset`);
  return ms;
}

/** NaN when the wall clock or the offset is not a real one. */
function instantFromParts(match: RegExpExecArray): number {
  const wanted = match.slice(1, 7).map(part => Number(part ?? 0));
  const [year, month, day, hour, minute, second] = wanted;
  const wallClock = new Date(0);
  wallClock.setUTCFullYear(year, month - 1, day);
  wallClock.setUTCHours(hour, minute, second, 0);
  const kept = [wallClock.getUTCFullYear(), wallClock.getUTCMonth() + 1, wallClock.getUTCDate(), wallClock.getUTCHours(), wallClock.getUTCMinutes(), wallClock.getUTCSeconds()];
  const isReal = kept.every((part, index) => part === wanted[index]);
  return isReal ? wallClock.getTime() + fractionMs(match[7]) - offsetMinutesOf(match) * MS_PER_MINUTE : Number.NaN;
}

/** Whole milliseconds of a decimal fraction of a second; digits beyond milliseconds are dropped. */
const fractionMs = (digits = "0"): number => Number(digits.slice(0, MS_DIGITS).padEnd(MS_DIGITS, "0"));

/** Minutes east of UTC from the sign, hour and minute groups (all undefined for "Z"); NaN when the offset is out of range. */
function offsetMinutesOf(match: RegExpExecArray): number {
  if (match[9] === undefined) return 0;
  const hours = Number(match[9]);
  const minutes = Number(match[10]);
  if (hours > MAX_OFFSET_HOURS || minutes > MAX_OFFSET_MINUTES) return Number.NaN;
  return (match[8] === "-" ? -1 : 1) * (hours * MINUTES_PER_HOUR + minutes);
}

/** A pinned instant must also be one whose local date, in the zone it is read in, has a four-digit year. */
function parseAnchorInstant(value: string | undefined, field: string, zone: string): number | undefined {
  if (value === undefined) return undefined;
  const ms = parseInstant(value, field, "INVALID_ANCHORS");
  reject(!isRepresentable(ms, zone), "INVALID_ANCHORS", `${field} ${OUTSIDE_PLANNER_YEARS_ERROR}`);
  return ms;
}

/**
 * The pinned days are an inclusive run of local dates: `days - 1` calendar shifts from the departure date forward, or from the
 * arrival date back. Both ends must be dates the planner can name, or every later date calculation would fail, so reject before planning.
 */
function assertHorizonInCalendar(pins: { departureMs?: number; pinMs?: number }, zones: { origin: string; destination: string }, days?: number): void {
  if (days === undefined) return;
  const isForward = pins.departureMs !== undefined;
  const anchorDate = isForward ? localDate(pins.departureMs as number, zones.origin) : localDate(pins.pinMs as number, zones.destination);
  const shiftMs = (days - 1) * MS_PER_DAY;
  const endMs = Date.parse(`${anchorDate}T00:00:00Z`) + (isForward ? shiftMs : -shiftMs);
  reject(!isRepresentable(endMs, "UTC"), "INVALID_ANCHORS", "days reaches beyond the dates the planner can represent");
}

export function resolveAnchors(anchors: TripAnchors, limits: DrivingLimits, route: RouteDefinition): ResolvedAnchors {
  const pinned = [anchors.departureAt, anchors.arrivalAt, anchors.days].filter(value => value !== undefined).length;
  reject(pinned < PINNED_ANCHORS_REQUIRED, "INVALID_ANCHORS", "Exactly two of departureAt, arrivalAt and days must be pinned");
  const { days } = anchors;
  reject(days !== undefined && !(Number.isInteger(days) && days >= 1), "INVALID_ANCHORS", "days must be a whole number of at least 1");
  const originZone = zoneOf(route.nodes[0].country);
  const destinationZone = zoneOf(route.nodes[route.nodes.length - 1].country);
  const departure = parseAnchorInstant(anchors.departureAt, "departureAt", originZone);
  const pinMs = parseAnchorInstant(anchors.arrivalAt, "arrivalAt", destinationZone);
  assertHorizonInCalendar({ departureMs: departure, pinMs }, { origin: originZone, destination: destinationZone }, days);
  if (departure === undefined) {
    // arrival + days: day 1 starts at that date's departure time on arrival date - (days - 1).
    const firstDate = shiftDate(localDate(pinMs as number, destinationZone), 1 - (days as number));
    return { departureMs: localInstant(firstDate, departureTimeForDate(limits, firstDate), originZone), pinMs, days, canStartFinalDayEarly: true };
  }
  if (pinMs !== undefined) {
    reject(pinMs <= departure, "INVALID_ANCHORS", ARRIVAL_BEFORE_DEPARTURE_ERROR);
    const spanDays = daysBetween(localDate(departure, originZone), localDate(pinMs, destinationZone)) + 1;
    reject(days !== undefined && days !== spanDays, "INVALID_ANCHORS", `days (${days}) contradicts departureAt and arrivalAt (${spanDays} calendar days)`);
  }
  return { departureMs: departure, pinMs, days, canStartFinalDayEarly: false };
}

/** A route is an ordered chain: one segment between each pair of neighbouring nodes, with real distances and speeds. NaN tolls are allowed. */
export function assertValidRoute(route: RouteDefinition): void {
  const { nodes, segments } = route;
  reject(nodes.length < 2 || segments.length !== nodes.length - 1, "INVALID_INPUT", "route needs at least two nodes and one segment between each neighbouring pair");
  reject(new Set(nodes.map(node => node.id)).size !== nodes.length, "INVALID_INPUT", "route node ids must be unique");
  reject(nodes.some(node => !Number.isFinite(node.lat) || !Number.isFinite(node.lng)), "INVALID_INPUT", "route node coordinates must be finite numbers");
  reject(segments.some((segment, index) => segment.fromNodeId !== nodes[index].id || segment.toNodeId !== nodes[index + 1].id), "INVALID_INPUT", "route segments must connect the nodes in order");
  reject(segments.some(segment => !isPositive(segment.roadKm) || !isPositive(segment.speedLimitKmh)), "INVALID_INPUT", "route segments need a positive finite distance and speed limit");
}

/** Cumulative distances and effective driving minutes are derived (summed, rounded, divided by speed), so finite inputs can still overflow or leave the calendar. */
export function assertValidTravel(nodeKms: number[], legMinutes: number[]): void {
  const totalMs = legMinutes.reduce((sum, minutes) => sum + minutes, 0) * MS_PER_MINUTE;
  reject(!nodeKms.every(value => Number.isFinite(value)), "INVALID_INPUT", "route distances are too large to add up");
  reject(!(totalMs >= 0 && totalMs <= CALENDAR_SPAN_MS), "INVALID_INPUT", "route driving time is too long to schedule in the calendar");
}

export function assertValidLimits(limits: DrivingLimits): void {
  reject(!dayDrivingAllowanceSchema.array().safeParse(limits.dayDrivingAllowances ?? []).success, "INVALID_INPUT", "Driving allowances need a real date and 1–1440 whole driving minutes");
  reject(!dayDepartureTimeSchema.array().safeParse(limits.dayDepartureTimes ?? []).success, "INVALID_INPUT", "Departure times need a real date and an HH:mm local time");
  reject(!POSITIVE_LIMITS.every(key => isPositive(limits[key])), "INVALID_INPUT", "Block, daily, warning and pace limits must be positive numbers");
  reject(!NON_NEGATIVE_LIMITS.every(key => Number.isFinite(limits[key]) && limits[key] >= 0), "INVALID_INPUT", "Stop minutes must be zero or more");
  reject(NON_NEGATIVE_LIMITS.some(key => limits[key] * MS_PER_MINUTE > CALENDAR_SPAN_MS), "INVALID_INPUT", "A stop cannot last longer than the whole calendar the planner can represent");
  reject(!Number.isInteger(limits.maxBlocksPerDay) || limits.maxBlocksPerDay < 1, "INVALID_INPUT", "maxBlocksPerDay must be a whole number of at least 1");
  reject(limits.preferredBlockMinutes > limits.maxBlockMinutes, "INVALID_INPUT", "preferredBlockMinutes cannot exceed maxBlockMinutes");
  reject(!LOCAL_TIME.test(limits.earliestStartLocalTime), "INVALID_INPUT", "earliestStartLocalTime must be HH:mm");
  reject(!DARKNESS_MODES.includes(limits.darkness), "INVALID_INPUT", "darkness must be warn, forbid or ignore");
  reject(limits.speedCapKmh !== undefined && !isPositive(limits.speedCapKmh), "INVALID_INPUT", "speedCapKmh must be positive when set");
}

export function assertValidPosition(position: TripPosition, totalKm: number): void {
  reject(position.drivingMinutesToday !== undefined && !(Number.isFinite(position.drivingMinutesToday) && position.drivingMinutesToday >= 0), "INVALID_INPUT", "Already driven minutes must be finite and nonnegative");
  const { kmFromStart } = position;
  reject(!Number.isFinite(kmFromStart) || kmFromStart < 0 || kmFromStart > totalKm, "INVALID_INPUT", `position.kmFromStart must be between 0 and ${totalKm}`);
  parseInstant(position.at, "position.at");
}

export function assertValidStays(stays: LockedStay[], route: RouteDefinition): void {
  const intermediate = new Set(route.nodes.slice(1, -1).map(node => node.id));
  reject(stays.some(stay => !Number.isInteger(stay.nightIndex) || stay.nightIndex < 1), "INVALID_INPUT", "lockedStays nightIndex must be a whole number of at least 1");
  reject(stays.some(stay => !intermediate.has(stay.nodeId)), "INVALID_INPUT", "lockedStays nodeId must be an intermediate node of the route");
  reject(new Set(stays.map(stay => stay.nightIndex)).size !== stays.length, "INVALID_INPUT", "lockedStays has two stays for the same night");
}

export function assertValidExtras(input: PlanTripInput): void {
  reject(input.vehicleHeightM !== undefined && !isPositive(input.vehicleHeightM), "INVALID_INPUT", "vehicleHeightM must be positive when set");
}
