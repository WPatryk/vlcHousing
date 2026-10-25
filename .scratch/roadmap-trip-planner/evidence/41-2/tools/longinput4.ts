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
const cases: Record<string, PlanTripInput> = {
  "fixture line, 4000 consecutive locked nights at a hotel (reachable)": { route: hotelLine, limits: fast, anchors: { departureAt: dep, days: 4001 }, lockedStays: locks("hotel", 4000) },
  "real catalog R1, 4000 consecutive locked nights at fr-beziers (first night is 2151 km away: unreachable)": { route: catalog, limits, anchors: { departureAt: dep, days: 4001 }, lockedStays: locks("fr-beziers", 4000) },
  "unreachable 1200 km hotel-to-lock gap, night 1000, 2026-11-03 -> 2030-11-03": { route: gap1200, limits: fast, anchors: { departureAt: dep, arrivalAt: "2030-11-03T15:00:00+01:00" }, lockedStays: [{ nightIndex: 1000, nodeId: "town" }] },
  "unreachable 1200 km hotel-to-lock gap, night 1000, 2026-11-03 -> 9999-11-03": { route: gap1200, limits: fast, anchors: { departureAt: dep, arrivalAt: "9999-11-03T15:00:00+01:00" }, lockedStays: [{ nightIndex: 1000, nodeId: "town" }] },
  "unreachable gap, night 100, one-year arrival (control)": { route: gap1200, limits: fast, anchors: { departureAt: dep, arrivalAt: "2027-11-03T15:00:00+01:00" }, lockedStays: [{ nightIndex: 100, nodeId: "town" }] },
  "departure + 1e12 days": { route: hotelLine, limits: fast, anchors: { departureAt: dep, days: 1e12 } },
  "far-future arrival 9999-12-31 on the real catalog (days unset)": { route: catalog, limits, anchors: { departureAt: dep, arrivalAt: "9999-12-31T12:00:00+01:00" } },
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
