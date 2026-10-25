/**
 * Input validation for `planTrip` (#41.2). Every rejection throws `TripPlanError`; nothing is defaulted or guessed.
 * Anchors: exactly two of {departureAt, arrivalAt, days} must be pinned. A third is accepted only when it agrees with
 * the other two (days equals the local calendar days from departure date to arrival date, inclusive); otherwise it rejects.
 */
import type { RouteDefinition } from "../routes/route_types";
import { daysBetween, localDate, localInstant, shiftDate, zoneOf } from "./trip_planner_time";
import type { DrivingLimits, LockedStay, PlanTripInput, TripAnchors, TripPosition } from "./trip_planner_types";

export type TripPlanErrorCode = "INVALID_ANCHORS" | "INVALID_INPUT";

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
}

const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const LOCAL_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const POSITIVE_LIMITS = ["preferredBlockMinutes", "maxBlockMinutes", "maxDailyDrivingMinutes", "dayElapsedWarnMinutes", "paceKmh"] as const;
const NON_NEGATIVE_LIMITS = ["midBlockStopMinutes", "mainBreakMinutes"] as const;
const DARKNESS_MODES = ["warn", "forbid", "ignore"];
const PINNED_ANCHORS_REQUIRED = 2;

function reject(failed: boolean, code: TripPlanErrorCode, message: string): void {
  if (failed) throw new TripPlanError(code, message);
}

const isPositive = (value: unknown): boolean => typeof value === "number" && Number.isFinite(value) && value > 0;

/** Epoch ms of an ISO 8601 instant that carries an explicit offset or Z; anything else rejects. */
export function parseInstant(value: unknown, field: string, code: TripPlanErrorCode = "INVALID_INPUT"): number {
  const ms = typeof value === "string" && ISO_WITH_OFFSET.test(value) ? Date.parse(value) : Number.NaN;
  reject(Number.isNaN(ms), code, `${field} must be an ISO 8601 instant with a UTC offset`);
  return ms;
}

function parseAnchorInstant(value: string | undefined, field: string): number | undefined {
  return value === undefined ? undefined : parseInstant(value, field, "INVALID_ANCHORS");
}

export function resolveAnchors(anchors: TripAnchors, limits: DrivingLimits, route: RouteDefinition): ResolvedAnchors {
  const pinned = [anchors.departureAt, anchors.arrivalAt, anchors.days].filter(value => value !== undefined).length;
  reject(pinned < PINNED_ANCHORS_REQUIRED, "INVALID_ANCHORS", "Exactly two of departureAt, arrivalAt and days must be pinned");
  const { days } = anchors;
  reject(days !== undefined && !(Number.isInteger(days) && days >= 1), "INVALID_ANCHORS", "days must be a whole number of at least 1");
  const originZone = zoneOf(route.nodes[0].country);
  const destinationZone = zoneOf(route.nodes[route.nodes.length - 1].country);
  const departure = parseAnchorInstant(anchors.departureAt, "departureAt");
  const pinMs = parseAnchorInstant(anchors.arrivalAt, "arrivalAt");
  if (departure === undefined) {
    // arrival + days: day 1 starts at the earliest start on arrival date - (days - 1).
    const firstDate = shiftDate(localDate(pinMs as number, destinationZone), 1 - (days as number));
    return { departureMs: localInstant(firstDate, limits.earliestStartLocalTime, originZone), pinMs, days };
  }
  if (pinMs !== undefined) {
    reject(pinMs <= departure, "INVALID_ANCHORS", "arrivalAt must be after departureAt");
    const spanDays = daysBetween(localDate(departure, originZone), localDate(pinMs, destinationZone)) + 1;
    reject(days !== undefined && days !== spanDays, "INVALID_ANCHORS", `days (${days}) contradicts departureAt and arrivalAt (${spanDays} calendar days)`);
  }
  return { departureMs: departure, pinMs, days };
}

export function assertValidLimits(limits: DrivingLimits): void {
  reject(!POSITIVE_LIMITS.every(key => isPositive(limits[key])), "INVALID_INPUT", "Block, daily, warning and pace limits must be positive numbers");
  reject(!NON_NEGATIVE_LIMITS.every(key => Number.isFinite(limits[key]) && limits[key] >= 0), "INVALID_INPUT", "Stop minutes must be zero or more");
  reject(!Number.isInteger(limits.maxBlocksPerDay) || limits.maxBlocksPerDay < 1, "INVALID_INPUT", "maxBlocksPerDay must be a whole number of at least 1");
  reject(limits.preferredBlockMinutes > limits.maxBlockMinutes, "INVALID_INPUT", "preferredBlockMinutes cannot exceed maxBlockMinutes");
  reject(!LOCAL_TIME.test(limits.earliestStartLocalTime), "INVALID_INPUT", "earliestStartLocalTime must be HH:mm");
  reject(!DARKNESS_MODES.includes(limits.darkness), "INVALID_INPUT", "darkness must be warn, forbid or ignore");
  reject(limits.speedCapKmh !== undefined && !isPositive(limits.speedCapKmh), "INVALID_INPUT", "speedCapKmh must be positive when set");
}

export function assertValidPosition(position: TripPosition, totalKm: number): void {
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
