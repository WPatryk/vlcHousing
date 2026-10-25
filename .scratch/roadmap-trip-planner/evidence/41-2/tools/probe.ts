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

// Round 2 additions (review findings 1-6 on the actual catalog).
const clermont = kmFromStart(r2, "fr-clermont-ferrand");
const noSocks = { has3pmsf: "no", carriesSocksOrChains: false } as const;
summary("r2-1 arrival+3 days is feasible: final day starts early", { route: r1, limits, anchors: { arrivalAt: arrival, days: 3 } });
summary("r2-3 two nights at Dresden (locks 1 and 2), zero-driving second night", { route: r1, limits, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 5 },
  lockedStays: [{ nightIndex: 1, nodeId: "de-dresden" }, { nightIndex: 2, nodeId: "de-dresden" }] });
summary("r2-6 R2 A75 driven across midnight into Nov 1 (no socks)", { route: r2, limits, equipment: noSocks, anchors: { departureAt: "2026-10-31T07:00:00+01:00", days: 1 },
  position: { kmFromStart: clermont, at: "2026-10-31T23:00:00+01:00" } });
summary("r2-6 same drive on Oct 31 morning (outside the window)", { route: r2, limits, equipment: noSocks, anchors: { departureAt: "2026-10-31T07:00:00+01:00", days: 1 },
  position: { kmFromStart: clermont, at: "2026-10-31T07:00:00+01:00" } });
summary("reject r2-5: 30 February", { route: r1, limits, anchors: { departureAt: "2026-02-30T07:00:00+01:00", days: 4 } });
summary("accept r2-5: 29 February 2028", { route: r1, limits, anchors: { departureAt: "2028-02-29T07:00:00+01:00", days: 4 } });
summary("reject r2-4: NaN speed limit", { route: { ...r1, segments: r1.segments.map((s, i) => (i === 0 ? { ...s, speedLimitKmh: Number.NaN } : s)) }, limits, anchors: { arrivalAt: arrival, days: 4 } });
summary("reject r2-4: negative distance", { route: { ...r1, segments: r1.segments.map((s, i) => (i === 1 ? { ...s, roadKm: -5 } : s)) }, limits, anchors: { arrivalAt: arrival, days: 4 } });
summary("accept: catalog NaN tolls remain allowed", { route: r1, limits, anchors: { arrivalAt: arrival, days: 4 } });

// Round 3 additions: free/repeat nights, fixed horizon, one-day early start, darkness alternative, numeric/date rejection, stop boundary.
type Stops = Array<[string, "origin" | "overnight_candidate" | "destination" | "city", number]>;
const line = (stops: Stops, speedLimitKmh = 130) => ({ ...r1, nodes: stops.map(([id, kind], index) => ({ id, name: id, country: (["PL", "DE", "FR", "ES"] as const)[Math.min(index, 3)], lat: 50, lng: 10 + index, kind })),
  segments: stops.slice(1).map(([id, , roadKm], index) => ({ fromNodeId: stops[index][0], toNodeId: id, roadKm, typicalMinutes: 0, roads: [], speedLimitKmh, fuelPriceEurPerL: 1.5, tolls: [], seasonalRules: [], polyline: [] as [number, number][] })) });
const fast = { ...limits, paceKmh: 100 };
const hotelLine = line([["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]]);
summary("r3-1 free night between locks 1 and 3 (hotel 500 km, arrival 11-06 10:00 + 4 days)", { route: hotelLine, limits: fast, anchors: { arrivalAt: "2026-11-06T10:00:00+01:00", days: 4 }, lockedStays: [{ nightIndex: 1, nodeId: "hotel" }, { nightIndex: 3, nodeId: "hotel" }] });
summary("r3-1 same, position already at the hotel", { route: hotelLine, limits: fast, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 4 }, position: { kmFromStart: 500, at: "2026-11-03T20:00:00+01:00" }, lockedStays: [{ nightIndex: 1, nodeId: "hotel" }, { nightIndex: 3, nodeId: "hotel" }] });
summary("r3-1 actual catalog R1: locks night 1 Dresden, night 3 Mulhouse, free night 2, 5 days", { route: r1, limits, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 5 }, lockedStays: [{ nightIndex: 1, nodeId: "de-dresden" }, { nightIndex: 3, nodeId: "fr-mulhouse" }] });
summary("r3-2 departure 11-03 + 4 days on the 1000 km line: rest days keep the horizon", { route: hotelLine, limits: fast, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 4 } });
summary("r3-2 arrival 11-06 15:00 + 4 days on the 1000 km line", { route: hotelLine, limits: fast, anchors: { arrivalAt: arrival, days: 4 } });
const shortLine = line([["start", "origin", 0], ["end", "destination", 100]]);
summary("r3-3 100 km, arrival 07:30 + 1 day: leaves 06:30", { route: shortLine, limits: fast, anchors: { arrivalAt: "2026-11-06T07:30:00+01:00", days: 1 } });
summary("r3-3 explicit departure 07:00 + arrival 07:30 stays late", { route: shortLine, limits: fast, anchors: { departureAt: "2026-11-06T07:00:00+01:00", arrivalAt: "2026-11-06T07:30:00+01:00" } });
const darkLine = line([["start", "origin", 0], ["c600", "overnight_candidate", 600], ["c800", "overnight_candidate", 800], ["end", "destination", 1400]].map(([id, kind, km], i, all) => [id, kind, (km as number) - (i ? (all[i - 1][2] as number) : 0)]) as Stops);
const sun = (date: string, _lat: number, lng: number) => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T${lng === 10 ? "17" : "16"}:00:00+01:00` });
summary("r3-4 darkness forbidden: 800 km candidate chosen over 600", { route: darkLine, limits: { ...fast, darkness: "forbid" }, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 2 }, daylight: sun });
summary("r3-4 darkness warn: nearest tie-break (600) with AFTER_DARK", { route: darkLine, limits: { ...fast, darkness: "warn" }, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 2 }, daylight: sun });
const huge = (km: number, speed = 130) => line([["start", "origin", 0], ["mid", "overnight_candidate", km], ["end", "destination", 100]], speed);
summary("r3-6 reject: finite segments 1e308 + 7e307 (cumulative km overflows)", { route: { ...hotelLine, segments: hotelLine.segments.map((s, i) => ({ ...s, roadKm: i === 0 ? 1e308 : 7e307 })) }, limits, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 1 } });
summary("r3-6 reject: driving duration overflows (1e300 km at 1e-300 km/h)", { route: huge(1e300, 1e-300), limits, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 1 } });
summary("r3-5 reject: departure + 1e12 days", { route: r1, limits, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 1e12 } });
summary("r3-5 reject: arrival + 1e12 days", { route: r1, limits, anchors: { arrivalAt: arrival, days: 1e12 } });
// Stop boundary: two 200 km segments at 100 km/h from 21:50 on Mar 31 (+02:00); the break at km 200 runs 23:50-00:05; the rule is only on segment 2.
const rule = { id: "demo-zone", kind: "dated_zone" as const, country: "FR" as const, activeFrom: "11-01", activeTo: "03-31", satisfiedBy: ["3PMSF_TYRES" as const, "CHAINS_OR_SOCKS_CARRIED" as const], summary: "demo", confidence: "verified" as const, sourceUrl: "" };
const boundary = line([["start", "origin", 0], ["mid", "overnight_candidate", 200], ["end", "destination", 200]]);
summary("r3-7 stop boundary: Nov-Mar rule on segment 2, driven entirely on April 1 (expect no SEASONAL_RULE_UNMET)", { route: { ...boundary, segments: boundary.segments.map((s, i) => (i === 1 ? { ...s, seasonalRules: [rule] } : s)) }, limits: fast, equipment: noSocks, anchors: { departureAt: "2027-03-31T21:50:00+02:00", days: 1 } });

// Round 4 additions: pins that a fallback abandons, local-midnight horizon, representable years, elapsed overflow, unreachable locks.
const shortFast = line([["start", "origin", 0], ["end", "destination", 100]]);
summary("r4-1 100 km, no hotel, departure 11-03 07:00 + 4 days (expect feasible=false, derived consistent)", { route: shortFast, limits: fast, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 4 } });
summary("r4-1 100 km, no hotel, arrival 11-06 15:00 + 4 days (expect feasible=false, derived days 4)", { route: shortFast, limits: fast, anchors: { arrivalAt: arrival, days: 4 } });
summary("r4-2 100 km departing 23:30 + 1 day crosses local midnight (expect feasible=false, derived days 2)", { route: shortFast, limits: fast, anchors: { departureAt: "2026-11-03T23:30:00+01:00", days: 1 } });
summary("r4-2 same drive with 2 days (expect feasible)", { route: shortFast, limits: fast, anchors: { departureAt: "2026-11-03T23:30:00+01:00", days: 2 } });
summary("r4-3 9999-12-31 07:00 + 1 day (expect feasible)", { route: shortFast, limits: fast, anchors: { departureAt: "9999-12-31T07:00:00+01:00", days: 1 } });
summary("r4-3 arrival 0100-01-02 15:00 + 1 day (expect feasible, 4-digit years)", { route: shortFast, limits: fast, anchors: { arrivalAt: "0100-01-02T15:00:00+01:00", days: 1 } });
summary("r4-4 0999-11-03 07:00 + 1 day (expect feasible, 4-digit years)", { route: shortFast, limits: fast, anchors: { departureAt: "0999-11-03T07:00:00+01:00", days: 1 } });
summary("r4-4 9999-12-31 07:00 -> 12:00 same day (expect feasible, no RangeError)", { route: shortFast, limits: fast, anchors: { departureAt: "9999-12-31T07:00:00+01:00", arrivalAt: "9999-12-31T12:00:00+01:00" } });
summary("r4-4 reject: 3000 km from 9999-12-31 07:00 would end in year 10000", { route: line([["start", "origin", 0], ["end", "destination", 3000]]), limits: fast, anchors: { departureAt: "9999-12-31T07:00:00+01:00", days: 1 } });
summary("r4-5 reject: 300 km, midBlockStopMinutes 1e308", { route: line([["start", "origin", 0], ["end", "destination", 300]]), limits: { ...fast, midBlockStopMinutes: 1e308 }, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 1 } });
summary("r4-5 reject: 500 km, mainBreakMinutes 1e308", { route: line([["start", "origin", 0], ["end", "destination", 500]]), limits: { ...fast, mainBreakMinutes: 1e308 }, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 1 } });
const gap1200 = line([["start", "origin", 0], ["hotel", "overnight_candidate", 100], ["town", "city", 1200], ["end", "destination", 100]]);
for (const year of ["2030", "9999"]) {
  const began = performance.now();
  summary(`r4-6 hotel 100 km, locked town 1300 km, night 1000, 11-03-2026 -> ${year} (expect feasible=false, LOCKED_STAY_UNREACHABLE)`, { route: gap1200, limits: fast, anchors: { departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: `${year}-11-03T15:00:00+01:00` }, lockedStays: [{ nightIndex: 1000, nodeId: "town" }] });
  console.log(`  (took ${(performance.now() - began).toFixed(0)} ms)`);
}
const gap1000 = line([["start", "origin", 0], ["hotel", "overnight_candidate", 100], ["town", "city", 1000], ["end", "destination", 100]]);
summary("r4-6 near-control: 1000 km gap fits the hard cap (expect feasible, night 100 locked at 1100 km)", { route: gap1000, limits: fast, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 101 }, lockedStays: [{ nightIndex: 100, nodeId: "town" }] });
