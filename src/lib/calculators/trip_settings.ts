import { z } from "zod";
import { dayDepartureTimeSchema, dayDrivingAllowanceSchema } from "./day_driving_allowance";
import { composeRoute } from "../routes/route_catalog";
import { planTrip } from "./trip_planner";
import type { DrivingLimits, LockedStay, TripAnchors } from "./trip_planner_types";

export const DEFAULT_DRIVING_LIMITS: DrivingLimits = {
  preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2,
  maxDailyDrivingMinutes: 600, dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15,
  mainBreakMinutes: 60, earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105, speedCapKmh: 130,
};
export const TRIP_NOT_FEASIBLE_ERROR = "Trip is not feasible";
const instant = z.iso.datetime({ offset: true });
export const tripSettingsSchema = z.object({
  dayDrivingAllowances: z.array(dayDrivingAllowanceSchema).nullable().optional(),
  dayDepartureTimes: z.array(dayDepartureTimeSchema).nullable().optional(),
  hotelNightRateEur: z.number().nonnegative().default(100),
  activeRouteId: z.enum(["R1", "R1B", "R2", "R3"]),
  entryLeg: z.enum(["PL_S8_A4", "PL_A2"]),
  germanConnection: z.enum(["a72", "hermsdorf"]).nullable().default(null),
  departureAt: instant.optional(), arrivalAt: instant.optional(), days: z.number().int().positive().optional(),
  pinnedAnchors: z.array(z.enum(["departure", "arrival", "days"])).length(2).refine(pins => new Set(pins).size === 2, "Select exactly two different anchors"),
  preferredBlockMinutes: z.number().positive(), maxBlockMinutes: z.number().positive(),
  maxBlocksPerDay: z.number().int().positive(), maxDailyDrivingMinutes: z.number().positive(),
  dayElapsedWarnMinutes: z.number().positive(), midBlockStopMinutes: z.number().nonnegative(), mainBreakMinutes: z.number().nonnegative(),
  earliestStartLocalTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  darkness: z.enum(["warn", "forbid", "ignore"]), paceKmh: z.number().positive(), speedCapKmh: z.number().positive().optional(),
  equipment3pmsf: z.enum(["yes", "no", "unknown"]), carriesSocksOrChains: z.boolean(),
}).strict();
export type TripSettings = z.infer<typeof tripSettingsSchema>;
export const DEFAULT_TRIP_SETTINGS: TripSettings = {
  ...DEFAULT_DRIVING_LIMITS, hotelNightRateEur: 100, activeRouteId: "R1", entryLeg: "PL_S8_A4", germanConnection: "a72",
  arrivalAt: "2026-11-06T15:00:00+01:00", days: 4, pinnedAnchors: ["arrival", "days"],
  equipment3pmsf: "unknown", carriesSocksOrChains: false,
};

export function selectedTripAnchors(settings: TripSettings): TripAnchors {
  const anchors: TripAnchors = {};
  if (settings.pinnedAnchors.includes("departure")) anchors.departureAt = settings.departureAt;
  if (settings.pinnedAnchors.includes("arrival")) anchors.arrivalAt = settings.arrivalAt;
  if (settings.pinnedAnchors.includes("days")) anchors.days = settings.days;
  return anchors;
}

/** Persist the selected pins and the target separately from the scheduler's actual endpoint. */
export function computeSavedTrip(input: unknown, lockedStays: LockedStay[]) {
  const settings = tripSettingsSchema.parse(input);
  const anchors = selectedTripAnchors(settings);
  const result = planTrip({ route: composeRoute(settings.activeRouteId, settings.entryLeg, settings.germanConnection), anchors, limits: settings, lockedStays,
    equipment: { has3pmsf: settings.equipment3pmsf, carriesSocksOrChains: settings.carriesSocksOrChains } });
  if (!result.feasible) throw new Error(`${TRIP_NOT_FEASIBLE_ERROR}: ${result.warnings.map(warning => warning.code).join(", ")}`);
  return { ...settings, dayDrivingAllowances: settings.dayDrivingAllowances ?? null, dayDepartureTimes: settings.dayDepartureTimes ?? null, departureAt: result.derived.departureAt,
    arrivalAt: anchors.arrivalAt ?? result.derived.arrivalAt, days: result.derived.days,
    scheduledArrivalAt: result.days[result.days.length - 1].endAt, slackMinutes: result.slackMinutes };
}

export function getTripDeparture(plan: { departureAt: string }): string {
  if (!plan.departureAt || !Number.isFinite(Date.parse(plan.departureAt))) throw new Error("Trip departure is missing or invalid");
  return plan.departureAt;
}
export function getTripArrival(plan: { arrivalAt: string }): string {
  if (!plan.arrivalAt || !Number.isFinite(Date.parse(plan.arrivalAt))) throw new Error("Trip arrival is missing or invalid");
  return plan.arrivalAt;
}
export function getNextTripAnchor(plan: { departureAt: string; arrivalAt: string }, now: Date): string {
  return Date.parse(getTripDeparture(plan)) > now.getTime() ? getTripDeparture(plan) : getTripArrival(plan);
}
