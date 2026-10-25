import { planTrip } from "../../../../src/lib/calculators/trip_planner";
import { DEFAULT_TRIP_SETTINGS } from "../../../../src/lib/calculators/trip_settings";
import { composeRoute } from "../../../../src/lib/routes/route_catalog";
console.log(JSON.stringify(planTrip({ route: composeRoute("R1", "PL_S8_A4"), anchors: { arrivalAt: DEFAULT_TRIP_SETTINGS.arrivalAt, days: 4 }, limits: DEFAULT_TRIP_SETTINGS }), null, 2));
