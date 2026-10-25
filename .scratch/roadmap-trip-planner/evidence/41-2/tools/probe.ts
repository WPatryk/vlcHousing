/** Real-module probe: runs the actual planner on actual catalog routes and prints the scenarios (success and rejection). */
import { composeRoute, kmFromStart } from "../../../../../src/lib/routes/route_catalog";
import { planTrip, TripPlanError } from "../../../../../src/lib/calculators/trip_planner";
import type { DrivingLimits, PlanTripInput } from "../../../../../src/lib/calculators/trip_planner_types";

const limits: DrivingLimits = { preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600,
  dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15, mainBreakMinutes: 60, earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105 };
const r1 = composeRoute("R1", "PL_S8_A4");
const r2 = composeRoute("R2", "PL_S8_A4");
const summary = (name: string, input: PlanTripInput) => {
  try {
    const plan = planTrip(input);
    console.log(`\n## ${name}\nfeasible=${plan.feasible} derived=${JSON.stringify(plan.derived)} slack=${plan.slackMinutes} totals=${JSON.stringify(plan.totals)}`);
    plan.days.forEach(d => console.log(`  ${d.date} ${d.startAt} -> ${d.endAt} km ${d.startKm}-${d.endKm} night=${d.overnightNodeId} locked=${d.lockedStay} blocks=${d.blocks.map(b => `${b.fromKm}-${b.toKm}`).join("|")} warn=${d.warnings.map(w => w.code).join(",")}`));
    console.log("  plan warnings:", plan.warnings.map(w => `${w.code}${w.ruleId ? ":" + w.ruleId : ""}@${w.atKm ?? "-"}`).join(", "));
  } catch (error) {
    console.log(`\n## ${name}\nREJECTED ${(error as TripPlanError).code}: ${(error as Error).message}`);
  }
};
const arrival = "2026-11-06T15:00:00+01:00";
summary("1 dep+arrival", { route: r1, limits, anchors: { departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: arrival } });
summary("2 arrival+3 days", { route: r1, limits, anchors: { arrivalAt: arrival, days: 3 } });
summary("2b dep+3 days", { route: r1, limits, anchors: { departureAt: "2026-11-04T07:00:00+01:00", days: 3 } });
summary("3 arrival+2 days", { route: r1, limits, anchors: { arrivalAt: arrival, days: 2 } });
summary("seed arrival+4", { route: r1, limits, anchors: { arrivalAt: arrival, days: 4 } });
summary("4 R2 no socks", { route: r2, limits, anchors: { arrivalAt: arrival, days: 4 }, equipment: { has3pmsf: "no", carriesSocksOrChains: false } });
summary("4 R2 socks", { route: r2, limits, anchors: { arrivalAt: arrival, days: 4 }, equipment: { has3pmsf: "no", carriesSocksOrChains: true } });
summary("5 position", { route: r1, limits, anchors: { arrivalAt: arrival, days: 4 }, position: { kmFromStart: kmFromStart(r1, "fr-mulhouse"), at: "2026-11-04T18:00:00+01:00" }, lockedStays: [{ nightIndex: 3, nodeId: "fr-beziers" }] });
summary("reject: one anchor", { route: r1, limits, anchors: { arrivalAt: arrival } });
summary("reject: no offset", { route: r1, limits, anchors: { arrivalAt: "2026-11-06T15:00:00", days: 4 } });
