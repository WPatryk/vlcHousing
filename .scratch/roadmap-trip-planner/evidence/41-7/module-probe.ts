import { getDaylight } from "../../../../src/lib/calculators/daylight";
import { planTrip } from "../../../../src/lib/calculators/trip_planner";
import { composeRoute, kmFromStart } from "../../../../src/lib/routes/route_catalog";

const route = composeRoute("R1", "PL_S8_A4");
const limits = { preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600,
  dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15, mainBreakMinutes: 60, earliestStartLocalTime: "07:00", paceKmh: 105 };
for (const darkness of ["warn", "forbid", "ignore"] as const) {
  const plan = planTrip({ route, limits: { ...limits, darkness }, daylight: getDaylight,
    anchors: { departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-06T15:00:00+01:00" } });
  console.log(JSON.stringify({ darkness, feasible: plan.feasible, derived: plan.derived, days: plan.days.map(day => ({
    date: day.date, warnings: day.warnings.filter(warning => warning.code === "AFTER_DARK"), blocks: day.blocks.map(block => {
      const startNode = route.nodes.filter(node => kmFromStart(route, node.id) <= block.fromKm).at(-1)!;
      return { fromKm: block.fromKm, toKm: block.toKm, startAt: block.startAt, endAt: block.endAt,
        sampledNode: startNode.id, ...getDaylight(day.date, startNode.lat, startNode.lng) };
    }),
  })) }, null, 2));
}
for (const date of ["2026-02-29", "tomorrow"]) {
  try { getDaylight(date, 52.2297, 21.0122); } catch (error) { console.log(JSON.stringify({ date, rejection: String(error) })); }
}
