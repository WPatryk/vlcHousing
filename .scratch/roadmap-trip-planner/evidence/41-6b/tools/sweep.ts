import { composeRoute, kmFromStart } from "../../../../../src/lib/routes/route_catalog";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "../../../../../src/lib/calculators/trip_settings";
import { suggestReplans } from "../../../../../src/lib/calculators/trip_replan";
import { getDaylight } from "../../../../../src/lib/calculators/daylight";
const saved = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
const settings = { ...DEFAULT_TRIP_SETTINGS, departureAt: saved.departureAt, arrivalAt: saved.arrivalAt, days: saved.days };
const route = composeRoute(saved.activeRouteId, saved.entryLeg);
const locked = JSON.parse(process.argv[2] ?? "[]");
for (const n of route.nodes.filter(n => ["city","overnight_candidate","border"].includes(n.kind))) {
  for (const day of [3,4,5,6]) for (const hour of [8,10,12,14,16,18,20,22]) {
    const at = `2026-11-0${day}T${String(hour).padStart(2,"0")}:00:00+01:00`;
    try {
      const o = suggestReplans({ route, settings, position: { kmFromStart: kmFromStart(route, n.id), at }, now: at, lockedStays: locked, daylight: getDaylight });
      const u = o.findIndex(x => x.requiresUnlock); if (u >= 0) console.log(n.id, at.slice(5,16), "n="+o.length, "firstU@"+u, o.slice(0,5).map(x => `${x.kind}${x.requiresUnlock?"(U)":""}${x.movesPinnedArrival?"(M)":""}`).join(" "));
    } catch (e) { }
  }
}
