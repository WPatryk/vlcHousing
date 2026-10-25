/** Round 4 bounded long-input probe: one case per process (argv[2]); the caller aborts it with `timeout`. Prints the observed claim, never an assumed one. */
import { planTrip, TripPlanError } from "../../../../../src/lib/calculators/trip_planner";
import { composeRoute } from "../../../../../src/lib/routes/route_catalog";
import type { DrivingLimits, PlanTripInput } from "../../../../../src/lib/calculators/trip_planner_types";

const limits: DrivingLimits = { preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600, dayElapsedWarnMinutes: 660,
  midBlockStopMinutes: 15, mainBreakMinutes: 60, earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105 };
const fast = { ...limits, paceKmh: 100 };
const catalog = composeRoute("R1", "PL_S8_A4");
const dep = "2026-11-03T07:00:00+01:00";
type Stops = Array<[string, "origin" | "overnight_candidate" | "destination" | "city", number]>;
const line = (stops: Stops) => ({ ...catalog, nodes: stops.map(([id, kind], index) => ({ id, name: id, country: (["PL", "DE", "FR", "ES"] as const)[Math.min(index, 3)], lat: 50, lng: 10 + index, kind })),
  segments: stops.slice(1).map(([id, , roadKm], index) => ({ fromNodeId: stops[index][0], toNodeId: id, roadKm, typicalMinutes: 0, roads: [], speedLimitKmh: 130, fuelPriceEurPerL: 1.5, tolls: [], seasonalRules: [], polyline: [] as [number, number][] })) });
const hotelLine = line([["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]]);
const gap1200 = line([["start", "origin", 0], ["hotel", "overnight_candidate", 100], ["town", "city", 1200], ["end", "destination", 100]]);
const locks = (nodeId: string, count: number) => Array.from({ length: count }, (_, index) => ({ nightIndex: index + 1, nodeId }));
const daylightLine = line([["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]]);
const base = { route: daylightLine, limits: { ...fast, darkness: "forbid" as const } };
const cases: Record<string, PlanTripInput> = {
  "mandatory first day darkness, arrival 9999": { ...base, anchors: { departureAt: dep, arrivalAt: "9999-11-03T15:00:00+01:00" },
    daylight: date => ({ sunrise: `${date}T08:00:00+01:00`, sunset: `${date}T18:00:00+01:00` }) },
  "night 1000 continuation darkness, arrival 2030": { ...base, anchors: { departureAt: dep, arrivalAt: "2030-11-03T15:00:00+01:00" },
    lockedStays: [{ nightIndex: 1000, nodeId: "hotel" }], daylight: (date, _lat, lng) => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T${lng < 11 ? "18" : "12"}:00:00+01:00` }) },
  "reachable departure daylight control": { ...base, anchors: { departureAt: dep, arrivalAt: "9999-11-03T15:00:00+01:00" },
    daylight: date => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T18:00:00+01:00` }) },
  "reachable later daylight after fixed night control": { ...base, anchors: { departureAt: dep, arrivalAt: "2030-11-03T15:00:00+01:00" },
    lockedStays: [{ nightIndex: 1000, nodeId: "hotel" }], daylight: (date, _lat, lng) => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T${lng >= 11 && date < "2030-01-01" ? "12" : "18"}:00:00+01:00` }) },
  "unreachable geometric lock control": { route: gap1200, limits: fast, anchors: { departureAt: dep, arrivalAt: "9999-11-03T15:00:00+01:00" }, lockedStays: [{ nightIndex: 1000, nodeId: "town" }] },
  "reachable fixture 4000 locks control": { route: hotelLine, limits: fast, anchors: { departureAt: dep, days: 4001 }, lockedStays: locks("hotel", 4000) },
};
const name = Object.keys(cases)[Number(process.argv[2])];
const started = performance.now();
try {
  const plan = planTrip(cases[name]);
  console.log(`${name}: OK feasible=${plan.feasible} days=${plan.days.length} warnings=${[...new Set(plan.warnings.map(w => w.code))].join(",") || "-"} in ${(performance.now() - started).toFixed(0)} ms`);
} catch (error) {
  const typed = error instanceof TripPlanError;
  console.log(`${name}: ${typed ? "TripPlanError " + (error as TripPlanError).code : (error as Error).constructor.name + " (NOT typed)"} - ${(error as Error).message} in ${(performance.now() - started).toFixed(0)} ms`);
}
