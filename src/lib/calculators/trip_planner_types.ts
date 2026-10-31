/**
 * Shared Trip Planner contract (#41.2 engine, #41.3 persistence). Types only: the scheduler lives in `trip_planner.ts`.
 * Every timestamp is an ISO 8601 string with a UTC offset; `date` fields are local calendar dates ("2026-11-06").
 * Distances are road kilometres from the route origin; durations are whole minutes.
 */
import type { RouteDefinition } from "../routes/route_types";
import type { DayDepartureTime, DayDrivingAllowance } from "./day_driving_allowance";

export interface DrivingLimits {
  dayDrivingAllowances?: DayDrivingAllowance[] | null;
  /** Dated exceptions to `earliestStartLocalTime`; a pinned departure or supplied position time still wins. */
  dayDepartureTimes?: DayDepartureTime[] | null;
  preferredBlockMinutes: number; // 240
  maxBlockMinutes: number; // 300
  maxBlocksPerDay: number; // 2
  maxDailyDrivingMinutes: number; // 600, hard cap on wheel time
  dayElapsedWarnMinutes: number; // 660, soft warning from leaving to check-in
  midBlockStopMinutes: number; // 15
  mainBreakMinutes: number; // 60
  earliestStartLocalTime: string; // "07:00", local to the node being left
  darkness: "warn" | "forbid" | "ignore";
  paceKmh: number; // 105 average moving speed
  /** With a roof box 130: moving speed is min(paceKmh, segment limit, cap). */
  speedCapKmh?: number;
}

/** Exactly two of the three must be set; fewer, or a contradictory third, is a validation error. */
export interface TripAnchors {
  departureAt?: string;
  arrivalAt?: string; // e.g. "2026-11-06T15:00:00+01:00"
  days?: number;
}

/** Re-plan primitive: only km beyond `kmFromStart` are planned, starting at `at`. Default: origin at departure. */
export interface TripPosition {
  kmFromStart: number;
  at: string;
  /** Already driven on this local date, supplied by the caller rather than a clock. */
  drivingMinutesToday?: number;
}

/** Night 1 is the first night after day 1; `nodeId` is a `RouteNode.id` of the route. */
export interface LockedStay {
  nightIndex: number;
  nodeId: string;
}

/** Sunrise and sunset for a local date at a coordinate, as ISO timestamps with offset. Supplied by #41.7. */
export interface DaylightProvider {
  (date: string, lat: number, lng: number): { sunrise: string; sunset: string };
}

export interface TripEquipment {
  has3pmsf: "yes" | "no" | "unknown";
  carriesSocksOrChains: boolean;
}

export interface PlanTripInput {
  route: RouteDefinition;
  anchors: TripAnchors;
  limits: DrivingLimits;
  position?: TripPosition;
  lockedStays?: LockedStay[];
  /** Without it darkness is not evaluated. */
  daylight?: DaylightProvider;
  vehicleHeightM?: number;
  /** Without it seasonal rules cannot be checked and are reported as unverified. */
  equipment?: TripEquipment;
}

export type PlanWarningCode =
  | "DAILY_CAP_EXCEEDED" // wheel time over maxDailyDrivingMinutes: plan infeasible
  | "DAY_TOO_LONG" // leave-to-check-in time over dayElapsedWarnMinutes
  | "BLOCK_STRETCHED" // block longer than preferredBlockMinutes, up to maxBlockMinutes
  | "AFTER_DARK" // driving after sunset or before sunrise (`darkness: "warn"`)
  | "SEASONAL_RULE_UNMET" // active dated_zone rule not satisfied by the supplied equipment
  | "SEASONAL_RULE_UNVERIFIED" // rule applicability or the equipment is unconfirmed, so compliance is not certified
  | "WEATHER_TRIGGERED_RULE" // informational: weather_triggered rule on a driven segment
  | "NO_OVERNIGHT_FITS_HEIGHT" // every overnight candidate is too low for vehicleHeightM + 0.05 m
  | "LOCKED_STAY_UNREACHABLE" // locked stay cannot be reached within the hard cap
  | "ARRIVAL_LATE"; // planned arrival after the pinned arrival

export interface PlanWarning {
  code: PlanWarningCode;
  /** Route km where the issue starts, when it is tied to a place. */
  atKm?: number;
  /** `SeasonalRule.id` for the three seasonal codes. */
  ruleId?: string;
  /** Night (1-based) for `LOCKED_STAY_UNREACHABLE`. */
  nightIndex?: number;
  /** `AFTER_DARK`: whole minutes the block ends after sunset at its end point. */
  minutesAfterSunset?: number;
  /** `AFTER_DARK`: whole minutes the block starts before sunrise at its start point. */
  minutesBeforeSunrise?: number;
}

export interface BlockStop {
  atKm: number;
  minutes: number;
  kind: "mid_block" | "main_break";
}

export interface PlannedBlock {
  startAt: string;
  endAt: string;
  fromKm: number;
  toKm: number;
  stops: BlockStop[];
}

export interface PlannedDay {
  date: string;
  startAt: string;
  endAt: string;
  startKm: number;
  endKm: number;
  blocks: PlannedBlock[];
  /** Undefined on the arrival day. */
  overnightNodeId?: string;
  lockedStay: boolean;
  warnings: PlanWarning[];
}

export interface TripPlan {
  feasible: boolean;
  /** The third anchor, filled in. */
  derived: { departureAt: string; arrivalAt: string; days: number };
  /** Minutes to spare against the pinned arrival; negative is late. */
  slackMinutes: number;
  totals: { km: number; drivingMinutes: number; nights: number };
  days: PlannedDay[];
  warnings: PlanWarning[];
}
