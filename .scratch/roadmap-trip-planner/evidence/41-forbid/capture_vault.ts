import { computeSavedTrip, DEFAULT_TRIP_SETTINGS } from "../../../../src/lib/calculators/trip_settings";
import { buildActivePlan } from "../../../../src/lib/calculators/trip_workspace";
import { getDaylight } from "../../../../src/lib/calculators/daylight";
const settings = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, pinnedAnchors: ["departure", "arrival"],
  departureAt: "2026-11-03T10:00:00+01:00", arrivalAt: "2026-11-08T18:00:00+01:00", earliestStartLocalTime: "10:00", darkness: "forbid" }, []);
for (const daylight of [undefined, getDaylight]) {
  const { plan } = buildActivePlan({ settings, stays: [], daylight });
  console.log(JSON.stringify({ hasDaylight: !!daylight, feasible: plan.feasible, nights: plan.totals.nights, nodes: plan.days.map(day => day.overnightNodeId) }));
}
