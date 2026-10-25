import { composeRoute, kmFromStart } from "../../../../../src/lib/routes/route_catalog";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "../../../../../src/lib/calculators/trip_settings";
import { planTrip } from "../../../../../src/lib/calculators/trip_planner";
import { suggestReplans } from "../../../../../src/lib/calculators/trip_replan";
import { getDaylight } from "../../../../../src/lib/calculators/daylight";

const saved = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
const route = composeRoute(saved.activeRouteId, saved.entryLeg);
console.log("saved", saved.departureAt, saved.arrivalAt, saved.days, saved.scheduledArrivalAt, saved.slackMinutes);
for (const n of route.nodes) if (["border","city","overnight_candidate"].includes(n.kind)) console.log(n.id, n.kind, Math.round(kmFromStart(route, n.id)));
const plan = planTrip({ route, anchors: { arrivalAt: saved.arrivalAt, days: saved.days }, limits: saved, daylight: getDaylight });
for (const d of plan.days) console.log(d.date, d.startAt, d.endAt, d.startKm, d.endKm, d.overnightNodeId, d.warnings.map(w=>w.code));
const [,, nodeId, at] = process.argv;
if (nodeId) {
  const km = kmFromStart(route, nodeId);
  const opts = suggestReplans({ route, settings: { ...DEFAULT_TRIP_SETTINGS, departureAt: saved.departureAt, arrivalAt: saved.arrivalAt, days: saved.days }, position: { kmFromStart: km, at }, now: at, lockedStays: JSON.parse(process.argv[5] ?? "[]"), daylight: getDaylight });
  console.log("options", opts.length);
  for (const o of opts) console.log(o.kind, JSON.stringify(o.suggestedStays), "arr", o.summary.arrivalAt.slice(5,16), "slack", o.summary.slackMinutes, "days", o.summary.days, "moves", o.movesPinnedArrival, "unlock", o.requiresUnlock, [...new Set(o.summary.warnings.map(w=>w.code))].filter(c=>!["AFTER_DARK","WEATHER_TRIGGERED_RULE","SEASONAL_RULE_UNVERIFIED"].includes(c)).join(","));
}
