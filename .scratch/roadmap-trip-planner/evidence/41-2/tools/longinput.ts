/** Targeted long-input check: every case must finish quickly and reject with a typed TripPlanError, never RangeError or a stack error. */
import { planTrip, TripPlanError } from "../../../../../src/lib/calculators/trip_planner";
import { composeRoute } from "../../../../../src/lib/routes/route_catalog";
import type { DrivingLimits } from "../../../../../src/lib/calculators/trip_planner_types";

const limits: DrivingLimits = { preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600, dayElapsedWarnMinutes: 660,
  midBlockStopMinutes: 15, mainBreakMinutes: 60, earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105 };
const route = composeRoute("R1", "PL_S8_A4");
const dep = "2026-11-03T07:00:00+01:00";
const arr = "2026-11-06T15:00:00+01:00";
const run = (name: string, fn: () => unknown): void => {
  const started = performance.now();
  try {
    const plan = fn() as { feasible: boolean; days: unknown[] };
    console.log(`${name}: OK feasible=${plan.feasible} days=${plan.days.length} in ${(performance.now() - started).toFixed(0)} ms`);
  } catch (error) {
    const typed = error instanceof TripPlanError;
    console.log(`${name}: ${typed ? "TripPlanError " + (error as TripPlanError).code : (error as Error).constructor.name + " (NOT typed)"} - ${(error as Error).message} in ${(performance.now() - started).toFixed(0)} ms`);
  }
};
for (const days of [1e12, Number.MAX_SAFE_INTEGER, 4_000_000]) {
  run(`departure + ${days} days`, () => planTrip({ route, limits, anchors: { departureAt: dep, days } }));
  run(`arrival + ${days} days`, () => planTrip({ route, limits, anchors: { arrivalAt: arr, days } }));
}
const hotel = "fr-beziers"; // 615.8 km from Valencia: one feasible final day after the rest nights
run("4000 consecutive locked nights at one hotel (valid)", () => planTrip({ route, limits, anchors: { departureAt: dep, days: 4001 },
  lockedStays: Array.from({ length: 4000 }, (_, index) => ({ nightIndex: index + 1, nodeId: hotel })) }));
run("far-future arrival 9999-12-31 (days unset; minimum found at once)", () => planTrip({ route, limits, anchors: { departureAt: dep, arrivalAt: "9999-12-31T12:00:00+01:00" } }));
