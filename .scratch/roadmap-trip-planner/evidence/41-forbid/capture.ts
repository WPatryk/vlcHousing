import { composeRoute } from "../../../../src/lib/routes/route_catalog";
import { getDaylight } from "../../../../src/lib/calculators/daylight";
import { planTrip } from "../../../../src/lib/calculators/trip_planner";
import { DEFAULT_TRIP_SETTINGS } from "../../../../src/lib/calculators/trip_settings";

const started = performance.now();
const result = planTrip({ route: composeRoute("R1", "PL_S8_A4"), limits: { ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" },
  anchors: { departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-06T15:00:00+01:00" }, daylight: getDaylight });
console.log(JSON.stringify({ durationMs: performance.now() - started, ...result }, null, 2));
