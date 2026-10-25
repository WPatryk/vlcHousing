import { describe, expect, it, vi } from "vitest";
import { composeRoute, kmFromStart } from "../routes/route_catalog";
import type { RouteDefinition, RouteNode } from "../routes/route_types";
import { planTrip, TripPlanError } from "./trip_planner";
import type { DaylightProvider, DrivingLimits, PlanTripInput, PlannedDay, TripPlan } from "./trip_planner_types";

// Expected values below come from hand arithmetic on the contract (105 km/h pace, 4h/5h blocks, 15 min mid-block stop,
// 60 min break, 07:00 starts) and from the catalog kilometres, never from running planTrip and copying its output.
const LIMITS: DrivingLimits = { preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600,
  dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15, mainBreakMinutes: 60, earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105 };
const R1 = composeRoute("R1", "PL_S8_A4");
const R2 = composeRoute("R2", "PL_S8_A4");
const ARRIVAL = "2026-11-06T15:00:00+01:00";
const DEPARTURE = "2026-11-03T07:00:00+01:00";
const NOON_ARRIVAL = "2026-11-06T12:00:00+01:00";
const NO_SOCKS = { has3pmsf: "no", carriesSocksOrChains: false } as const;
const km = (route: RouteDefinition, nodeId: string): number => kmFromStart(route, nodeId);
const minutesBetween = (from: string, to: string): number => (Date.parse(to) - Date.parse(from)) / 60_000;
const plan = (overrides: Partial<PlanTripInput> & Pick<PlanTripInput, "anchors">): TripPlan => planTrip({ route: R1, limits: LIMITS, ...overrides });
const codes = (day: PlannedDay): string[] => day.warnings.map(warning => warning.code);
const allCodes = (result: TripPlan): string[] => result.warnings.map(warning => warning.code);
const nights = (result: TripPlan): Array<string | undefined> => result.days.map(day => day.overnightNodeId);
const wheelMinutes = (day: PlannedDay): number => day.blocks.reduce((sum, block) => sum + minutesBetween(block.startAt, block.endAt)
  - block.stops.filter(stop => stop.kind === "mid_block").reduce((total, stop) => total + stop.minutes, 0), 0);

function withGarageHeights(route: RouteDefinition, heights: Record<string, number>): RouteDefinition {
  const apply = (node: RouteNode): RouteNode => (node.id in heights ? { ...node, overnight: { notes: "", ...node.overnight, typicalGarageHeightM: heights[node.id] } } : node);
  return { ...route, nodes: route.nodes.map(apply) };
}

/** A straight test route: [id, kind, km from the previous node] with a fixed segment speed limit. */
function lineRoute(stops: Array<[string, RouteNode["kind"], number]>, speedLimitKmh = 130): RouteDefinition {
  const countries = ["PL", "DE", "FR", "ES", "ES", "ES"] as const;
  const nodes: RouteNode[] = stops.map(([id, kind], index) => ({ id, name: id, country: countries[Math.min(index, countries.length - 1)], lat: 50, lng: 10 + index, kind }));
  const segments = stops.slice(1).map(([id, , roadKm], index) => ({ fromNodeId: stops[index][0], toNodeId: id, roadKm, typicalMinutes: 0, roads: [], speedLimitKmh,
    fuelPriceEurPerL: 1.5, tolls: [], seasonalRules: [], polyline: [] as [number, number][] }));
  return { id: "R1", name: "line", tagline: "", entryLeg: "PL_S8_A4", nodes, segments, vignettes: [], risks: [] };
}

describe("anchors", () => {
  it.each([
    ["no pin", {}], ["departure only", { departureAt: DEPARTURE }], ["arrival only", { arrivalAt: ARRIVAL }], ["days only", { days: 4 }],
  ])("rejects fewer than two pins: %s", (_name, anchors) => {
    expect(() => plan({ anchors })).toThrowError(expect.objectContaining({ name: "TripPlanError", code: "INVALID_ANCHORS" }));
  });

  it("rejects three pins that contradict each other, and accepts three that agree", () => {
    expect(() => plan({ anchors: { departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 5 } })).toThrow(TripPlanError);
    expect(() => plan({ anchors: { departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 3 } })).toThrow(TripPlanError);
    const agreeing = plan({ anchors: { departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 4 } });
    expect(agreeing.days).toHaveLength(4);
    expect(agreeing.slackMinutes).toBe(38);
  });

  it.each([
    ["arrival without an offset", { arrivalAt: "2026-11-06T15:00:00", days: 4 }],
    ["departure that is not a date", { departureAt: "tomorrow", days: 4 }],
    ["departure with an impossible month", { departureAt: "2026-13-03T07:00:00+01:00", days: 4 }],
    ["zero days", { arrivalAt: ARRIVAL, days: 0 }],
    ["fractional days", { arrivalAt: ARRIVAL, days: 2.5 }],
    ["NaN days", { arrivalAt: ARRIVAL, days: Number.NaN }],
    ["arrival before departure", { departureAt: "2026-11-07T07:00:00+01:00", arrivalAt: ARRIVAL }],
  ])("rejects an invalid pin: %s", (_name, anchors) => {
    expect(() => plan({ anchors })).toThrowError(expect.objectContaining({ code: "INVALID_ANCHORS" }));
  });

  it("derives the missing third pin for each valid pair", () => {
    const fromArrival = plan({ anchors: { arrivalAt: ARRIVAL, days: 4 } });
    expect(fromArrival.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 4 });
    const fromDeparture = plan({ anchors: { departureAt: DEPARTURE, days: 4 } });
    expect(fromDeparture.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: "2026-11-06T14:22:00+01:00", days: 4 });
    const fromBoth = plan({ anchors: { departureAt: DEPARTURE, arrivalAt: ARRIVAL } });
    expect(fromBoth.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 4 });
  });

  it("starts day 1 at the earliest start on arrival date - (days - 1), in the origin time zone", () => {
    const early = plan({ limits: { ...LIMITS, earliestStartLocalTime: "06:30" }, anchors: { arrivalAt: ARRIVAL, days: 4 } });
    expect(early.derived.departureAt).toBe("2026-11-03T06:30:00+01:00");
    expect(early.days[0].startAt).toBe("2026-11-03T06:30:00+01:00");
    expect(early.days[1].startAt).toBe("2026-11-04T06:30:00+01:00");
  });

  it("derives the arrival date in the destination zone when the pin is given in another offset", () => {
    const utcPin = plan({ anchors: { arrivalAt: "2026-11-06T14:00:00Z", days: 4 } });
    expect(utcPin.derived.departureAt).toBe(DEPARTURE);
  });
});

describe("input validation", () => {
  const anchors = { arrivalAt: ARRIVAL, days: 4 };
  it.each([
    ["zero pace", { paceKmh: 0 }], ["NaN pace", { paceKmh: Number.NaN }], ["preferred above maximum block", { preferredBlockMinutes: 400 }],
    ["no blocks per day", { maxBlocksPerDay: 0 }], ["negative break", { mainBreakMinutes: -1 }], ["bad start time", { earliestStartLocalTime: "7am" }],
    ["unknown darkness mode", { darkness: "maybe" as DrivingLimits["darkness"] }], ["zero speed cap", { speedCapKmh: 0 }],
  ])("rejects limits with %s", (_name, override) => {
    expect(() => plan({ anchors, limits: { ...LIMITS, ...override } })).toThrowError(expect.objectContaining({ code: "INVALID_INPUT" }));
  });

  it("rejects a position outside the route or with an invalid time", () => {
    const bad = [{ kmFromStart: -1, at: DEPARTURE }, { kmFromStart: 99_999, at: DEPARTURE }, { kmFromStart: Number.NaN, at: DEPARTURE }, { kmFromStart: 10, at: "later" }];
    for (const position of bad) expect(() => plan({ anchors, position })).toThrowError(expect.objectContaining({ code: "INVALID_INPUT" }));
  });

  it("rejects locked stays on unknown, origin or destination nodes, bad nights and duplicate nights", () => {
    const bad = [[{ nightIndex: 1, nodeId: "fr-nowhere" }], [{ nightIndex: 1, nodeId: "pl-warszawa" }], [{ nightIndex: 1, nodeId: "es-valencia" }],
      [{ nightIndex: 0, nodeId: "de-dresden" }], [{ nightIndex: 1.5, nodeId: "de-dresden" }],
      [{ nightIndex: 1, nodeId: "de-dresden" }, { nightIndex: 1, nodeId: "fr-mulhouse" }]];
    for (const lockedStays of bad) expect(() => plan({ anchors, lockedStays })).toThrowError(expect.objectContaining({ code: "INVALID_INPUT" }));
  });

  it("rejects a non-positive vehicle height and an unparseable daylight answer", () => {
    expect(() => plan({ anchors, vehicleHeightM: 0 })).toThrow(TripPlanError);
    const broken: DaylightProvider = () => ({ sunrise: "dawn", sunset: "dusk" });
    expect(() => plan({ anchors, daylight: broken })).toThrow(TripPlanError);
  });
});

describe("golden 1: R1 + S8/A4, arrival 2026-11-06 15:00, days unset, default limits", () => {
  const result = plan({ anchors: { departureAt: DEPARTURE, arrivalAt: ARRIVAL } });

  it("needs 4 days, departs 2026-11-03 and is feasible with the slack left over", () => {
    expect(result.feasible).toBe(true);
    expect(result.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 4 });
    expect(result.days.map(day => day.date)).toEqual(["2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"]);
    // Last day: Béziers → Valencia 615.8 km at 105 km/h = 351.9 min; two blocks of 176, 2 mid stops and one break = 442 min from 07:00.
    expect(result.days[3].endAt).toBe("2026-11-06T14:22:00+01:00");
    expect(result.slackMinutes).toBe(38);
  });

  it("keeps every day to two preferred blocks of at most 4h, without stretching", () => {
    for (const day of result.days) {
      expect(day.blocks.length).toBeLessThanOrEqual(2);
      for (const block of day.blocks) expect(minutesBetween(block.startAt, block.endAt) - 15).toBeLessThanOrEqual(240);
      expect(wheelMinutes(day)).toBeLessThanOrEqual(480);
      expect(codes(day)).not.toContain("BLOCK_STRETCHED");
    }
    expect(allCodes(result)).not.toContain("DAY_TOO_LONG");
  });

  it("snaps each night to the overnight candidate nearest an even split, hand-derived from the catalog km", () => {
    // Even split of 2766.8 km over 4 days = 691.7; Dresden 647.2 beats Hermsdorf 791.6. Then 1353.9 → Mulhouse (55 away) beats Karlsruhe (125).
    // Then 2088 → Béziers (63) beats Orange (103). The last day ends at the destination.
    expect(nights(result)).toEqual(["de-dresden", "fr-mulhouse", "fr-beziers", undefined]);
    expect(result.days.map(day => day.endKm)).toEqual([km(R1, "de-dresden"), km(R1, "fr-mulhouse"), km(R1, "fr-beziers"), km(R1, "es-valencia")]);
    expect(result.totals).toEqual({ km: 2766.8, drivingMinutes: 1582, nights: 3 });
  });

  it("lays out day 1 as two equal blocks with a mid-block stop in each and a 60 min break between", () => {
    const [first, second] = result.days[0].blocks;
    // 323.6 km at 105 km/h = 185 min of driving, plus a 15 min stop = 200 min; 07:00 → 10:20, break, 11:20 → 14:40.
    expect(first).toMatchObject({ startAt: "2026-11-03T07:00:00+01:00", endAt: "2026-11-03T10:20:00+01:00", fromKm: 0, toKm: 323.6 });
    expect(second).toMatchObject({ startAt: "2026-11-03T11:20:00+01:00", endAt: "2026-11-03T14:40:00+01:00", fromKm: 323.6, toKm: 647.2 });
    expect(first.stops.map(stop => [stop.kind, stop.minutes])).toEqual([["mid_block", 15], ["main_break", 60]]);
    expect(first.stops[0].atKm).toBeCloseTo(161.8, 0);
    expect(first.stops[1].atKm).toBe(323.6);
    expect(second.stops.map(stop => stop.kind)).toEqual(["mid_block"]);
  });
});

describe("golden 2: three days", () => {
  it("is feasible only by stretching to blocks above 4h when departure and days are pinned", () => {
    const result = plan({ anchors: { departureAt: "2026-11-04T07:00:00+01:00", days: 3 } });
    expect(result.feasible).toBe(true);
    expect(nights(result)).toEqual(["de-nuernberg", "fr-lyon", undefined]);
    // Day 1 is 991.2 km = 566 min of wheel time: two blocks of 283 min, over the 240 preferred and under the 300 maximum.
    expect(wheelMinutes(result.days[0])).toBeGreaterThan(480);
    expect(wheelMinutes(result.days[0])).toBeLessThanOrEqual(600);
    // Day 2 (Nuremberg → Lyon, 794.6 km = 454 min) still fits two preferred blocks, so only days 1 and 3 are stretched.
    expect(result.days.map(day => codes(day).includes("BLOCK_STRETCHED"))).toEqual([true, false, true]);
    for (const day of result.days) for (const block of day.blocks) expect(minutesBetween(block.startAt, block.endAt) - 15).toBeLessThanOrEqual(300);
    expect(allCodes(result)).not.toContain("DAILY_CAP_EXCEEDED");
  });

  it("raises DAY_TOO_LONG once the leave-to-check-in time passes the soft limit", () => {
    const result = plan({ limits: { ...LIMITS, dayElapsedWarnMinutes: 600 }, anchors: { departureAt: "2026-11-04T07:00:00+01:00", days: 3 } });
    // Day 1 runs 07:00 → 17:56 = 656 min: over 600, under the default 660.
    expect(codes(result.days[0])).toContain("DAY_TOO_LONG");
    expect(codes(plan({ anchors: { departureAt: "2026-11-04T07:00:00+01:00", days: 3 } }).days[0])).not.toContain("DAY_TOO_LONG");
  });

  // SPEC/DATA CONFLICT (see evidence/41-2/real-run.md): with the arrival pinned at 15:00 and days = 3, no allowed plan arrives on time.
  // Days 1-2 can cover at most 2 x 600 min of wheel time, which ends at Orange/Lyon; the last day then needs 447-561 min of wheel time
  // plus stops, but only 480 min fit between 07:00 and 15:00. Day starts never move before the earliest start, so the plan is late, not silently squeezed.
  it("reports the pinned-arrival variant as late instead of hiding it", () => {
    const result = plan({ anchors: { arrivalAt: ARRIVAL, days: 3 } });
    expect(result.derived.departureAt).toBe("2026-11-04T07:00:00+01:00");
    expect(result.feasible).toBe(false);
    expect(allCodes(result)).toContain("ARRIVAL_LATE");
    expect(allCodes(result)).toContain("BLOCK_STRETCHED");
    // Lyon → Valencia 981 km = 561 min wheel in two stretched blocks (280 + 280), + 30 min stops + 60 min break: 07:00 + 650 min = 17:50.
    expect(result.days[2].endAt).toBe("2026-11-06T17:50:00+01:00");
    expect(result.slackMinutes).toBe(-170);
    expect(allCodes(result)).not.toContain("DAILY_CAP_EXCEEDED");
  });
});

describe("golden 3: two days", () => {
  const result = plan({ anchors: { arrivalAt: ARRIVAL, days: 2 } });

  it("is infeasible: every day is over the 10h wheel cap", () => {
    expect(result.feasible).toBe(false);
    expect(result.days).toHaveLength(2);
    // 2766.8 km / 2 = 1383 km per day = 790 min of wheel time, far above the 600 min hard cap.
    for (const day of result.days) expect(codes(day)).toContain("DAILY_CAP_EXCEEDED");
    expect(result.warnings.filter(warning => warning.code === "DAILY_CAP_EXCEEDED")).toHaveLength(2);
    expect(allCodes(result)).toContain("ARRIVAL_LATE");
    expect(result.slackMinutes).toBeLessThan(0);
  });

  it("respects a tighter hard cap even when preferred blocks would fit", () => {
    const capped = plan({ limits: { ...LIMITS, maxDailyDrivingMinutes: 420 }, anchors: { departureAt: DEPARTURE, days: 4 } });
    // Day 2 of the four-day split is 761.9 km = 435 min of wheel time: over 420.
    expect(capped.feasible).toBe(false);
    expect(allCodes(capped)).toContain("DAILY_CAP_EXCEEDED");
  });
});

describe("preferred versus stretched, and caps", () => {
  it("uses preferred blocks whenever any day count allows them", () => {
    const result = plan({ anchors: { departureAt: DEPARTURE, days: 4 } });
    expect(allCodes(result)).not.toContain("BLOCK_STRETCHED");
  });

  it("stretches only on the days that need it and warns on those days", () => {
    const result = plan({ anchors: { arrivalAt: NOON_ARRIVAL, days: 4 } });
    // The noon deadline pushes the third night to Barcelona, so day 3 is 1006.4 km = 575 min of wheel time and is the only stretched day.
    expect(result.days.map(day => codes(day).includes("BLOCK_STRETCHED"))).toEqual([false, false, true, false]);
    expect(result.feasible).toBe(true);
  });

  it("never snaps a night to a node that makes the last day miss the pinned arrival", () => {
    const result = plan({ anchors: { arrivalAt: NOON_ARRIVAL, days: 4 } });
    // Béziers is nearest the even split but leaves 442 min for the last day; only 300 fit before 12:00, so the third night must be Barcelona or later.
    expect(km(R1, nights(result)[2] as string)).toBeGreaterThanOrEqual(km(R1, "es-barcelona"));
    expect(Date.parse(result.days[3].endAt)).toBeLessThanOrEqual(Date.parse(NOON_ARRIVAL));
    expect(result.slackMinutes).toBe(minutesBetween(result.days[3].endAt, NOON_ARRIVAL));
  });
});

describe("overnight snapping", () => {
  const stops: Array<[string, RouteNode["kind"], number]> = [["start", "origin", 0], ["a", "overnight_candidate", 100], ["b", "overnight_candidate", 200], ["end", "destination", 100]];
  const fast = { ...LIMITS, paceKmh: 100 };

  it("sends a tie to the earlier node so a day never overshoots", () => {
    const result = planTrip({ route: lineRoute(stops), limits: fast, anchors: { departureAt: DEPARTURE, days: 2 } });
    expect(nights(result)).toEqual(["a", undefined]);
    expect(result.days.map(day => day.endKm)).toEqual([100, 400]);
  });

  it("prefers the strictly nearer candidate over the earlier one", () => {
    const nearerLater: Array<[string, RouteNode["kind"], number]> = [["start", "origin", 0], ["a", "overnight_candidate", 100], ["b", "overnight_candidate", 190], ["end", "destination", 110]];
    const result = planTrip({ route: lineRoute(nearerLater), limits: fast, anchors: { departureAt: DEPARTURE, days: 2 } });
    expect(nights(result)).toEqual(["b", undefined]);
  });

  it("only uses overnight_candidate nodes, not borders, cities or the origin", () => {
    const mixed: Array<[string, RouteNode["kind"], number]> = [["start", "origin", 0], ["city", "city", 200], ["border", "border", 1], ["hotel", "overnight_candidate", 199], ["end", "destination", 200]];
    const result = planTrip({ route: lineRoute(mixed), limits: fast, anchors: { departureAt: DEPARTURE, days: 2 } });
    expect(nights(result)[0]).toBe("hotel");
  });

  it("respects the speed limits: pace is capped by the segment limit and by the optional speed cap", () => {
    const single = lineRoute([["start", "origin", 0], ["end", "destination", 160]], 80);
    const slow = planTrip({ route: single, limits: LIMITS, anchors: { departureAt: DEPARTURE, days: 1 } });
    expect(slow.totals.drivingMinutes).toBe(120); // 160 km at the 80 km/h segment limit
    const capped = planTrip({ route: single, limits: { ...LIMITS, speedCapKmh: 70 }, anchors: { departureAt: DEPARTURE, days: 1 } });
    expect(capped.totals.drivingMinutes).toBe(137); // 160 km at 70 km/h = 137.1 min
    const roofBox = plan({ limits: { ...LIMITS, paceKmh: 150, speedCapKmh: 130 }, anchors: { departureAt: DEPARTURE, days: 4 } });
    const expectedMinutes = R1.segments.reduce((sum, segment) => sum + segment.roadKm / Math.min(130, segment.speedLimitKmh) * 60, 0);
    expect(Math.abs(roofBox.totals.drivingMinutes - expectedMinutes)).toBeLessThan(10);
  });

  it("gives short blocks no mid-block stop and single-block days no break", () => {
    const short = lineRoute([["start", "origin", 0], ["end", "destination", 105]]);
    const result = planTrip({ route: short, limits: LIMITS, anchors: { departureAt: DEPARTURE, days: 1 } });
    expect(result.days[0].blocks).toHaveLength(1);
    expect(result.days[0].blocks[0].stops).toEqual([]);
    expect(result.days[0].endAt).toBe("2026-11-03T08:00:00+01:00"); // 105 km at 105 km/h
  });
});

describe("golden 4: seasonal equipment rules", () => {
  // Departing 2026-11-02 for 4 days puts Clermont-Ferrand → Millau (A75, km 1935-2153.9) on 2026-11-04.
  const anchors = { departureAt: "2026-11-02T07:00:00+01:00", days: 4 };
  const a75 = (result: TripPlan) => result.warnings.filter(warning => warning.ruleId === "fr-a75-cantal-lozere-aveyron");

  it("flags SEASONAL_RULE_UNMET on the A75 day when the tyres are not 3PMSF and no socks are carried", () => {
    const result = plan({ route: R2, anchors, equipment: NO_SOCKS });
    const day = result.days.find(item => item.date === "2026-11-04") as PlannedDay;
    expect(day.warnings).toContainEqual({ code: "SEASONAL_RULE_UNMET", ruleId: "fr-a75-cantal-lozere-aveyron", atKm: km(R2, "fr-clermont-ferrand") });
    expect(a75(result)).toHaveLength(1);
    expect(km(R2, "fr-clermont-ferrand")).toBeGreaterThanOrEqual(day.startKm);
    expect(km(R2, "fr-millau")).toBeLessThanOrEqual(day.endKm);
  });

  it("is clear with socks or chains carried, or with 3PMSF tyres", () => {
    expect(a75(plan({ route: R2, anchors, equipment: { has3pmsf: "no", carriesSocksOrChains: true } }))).toEqual([]);
    expect(a75(plan({ route: R2, anchors, equipment: { has3pmsf: "yes", carriesSocksOrChains: false } }))).toEqual([]);
    expect(allCodes(plan({ route: R2, anchors, equipment: { has3pmsf: "no", carriesSocksOrChains: true } }))).not.toContain("SEASONAL_RULE_UNMET");
  });

  it("does not certify compliance without knowing the equipment", () => {
    expect(a75(plan({ route: R2, anchors })).map(warning => warning.code)).toEqual(["SEASONAL_RULE_UNVERIFIED"]);
    const unknown = plan({ route: R2, anchors, equipment: { has3pmsf: "unknown", carriesSocksOrChains: false } });
    expect(a75(unknown).map(warning => warning.code)).toEqual(["SEASONAL_RULE_UNVERIFIED"]);
    // Socks satisfy the rule even when the tyres are unknown.
    expect(a75(plan({ route: R2, anchors, equipment: { has3pmsf: "unknown", carriesSocksOrChains: true } }))).toEqual([]);
  });

  it("applies the dated window on the day driven: 2026-10-31 is outside, 2026-11-01 is inside", () => {
    const before = plan({ route: R2, anchors: { departureAt: "2026-10-29T07:00:00+01:00", days: 4 }, equipment: NO_SOCKS });
    expect(before.days.find(day => day.date === "2026-10-31")?.endKm).toBeGreaterThan(km(R2, "fr-millau") - 1);
    expect(a75(before)).toEqual([]);
    const first = plan({ route: R2, anchors: { departureAt: "2026-10-30T07:00:00+01:00", days: 4 }, equipment: NO_SOCKS });
    expect(a75(first).map(warning => warning.code)).toEqual(["SEASONAL_RULE_UNMET"]);
    expect(first.days.find(day => day.warnings.some(warning => warning.ruleId === "fr-a75-cantal-lozere-aveyron"))?.date).toBe("2026-11-01");
  });

  it("always surfaces the German weather-triggered rule as information, never as unmet, even with 3PMSF tyres", () => {
    for (const equipment of [NO_SOCKS, { has3pmsf: "yes", carriesSocksOrChains: true } as const, undefined]) {
      const result = plan({ route: R2, anchors, equipment });
      expect(result.warnings.filter(warning => warning.ruleId === "de-stvo-2-3a").every(warning => warning.code === "WEATHER_TRIGGERED_RULE")).toBe(true);
      expect(result.warnings.some(warning => warning.ruleId === "de-stvo-2-3a")).toBe(true);
    }
  });

  it("never certifies an unverified rule as compliant, even with 3PMSF tyres and socks", () => {
    const result = plan({ route: R2, anchors, equipment: { has3pmsf: "yes", carriesSocksOrChains: true } });
    expect(result.warnings).toContainEqual(expect.objectContaining({ code: "SEASONAL_RULE_UNVERIFIED", ruleId: "fr-a9-border-boundary-unresolved" }));
    expect(allCodes(result)).not.toContain("SEASONAL_RULE_UNMET");
  });

  it("does not make a plan infeasible just because equipment is not compliant", () => {
    expect(plan({ route: R2, anchors, equipment: NO_SOCKS }).feasible).toBe(true);
  });
});

describe("golden 5: re-plan from a position with a locked stay", () => {
  const mulhouse = km(R1, "fr-mulhouse");
  const input = { anchors: { arrivalAt: ARRIVAL, days: 4 }, position: { kmFromStart: mulhouse, at: "2026-11-04T18:00:00+01:00" },
    lockedStays: [{ nightIndex: 3, nodeId: "fr-beziers" }] };
  const result = plan(input);

  it("plans only the kilometres after the position, starting at the position time", () => {
    expect(result.days[0]).toMatchObject({ date: "2026-11-04", startAt: "2026-11-04T18:00:00+01:00", startKm: mulhouse });
    expect(result.totals.km).toBeCloseTo(2766.8 - 1409.1, 5);
    expect(result.days[0].blocks[0].fromKm).toBe(mulhouse);
  });

  it("ends the night-3 day exactly at the locked Béziers node", () => {
    const locked = result.days.find(day => day.lockedStay) as PlannedDay;
    expect(locked).toMatchObject({ date: "2026-11-05", overnightNodeId: "fr-beziers", endKm: km(R1, "fr-beziers") });
    expect(result.days.filter(day => day.lockedStay)).toHaveLength(1);
    // Night 2 splits Mulhouse → Béziers in half (1780.1): Lyon at 1785.8 is the nearest candidate.
    expect(result.days[0].overnightNodeId).toBe("fr-lyon");
  });

  it("reports the slack against the pinned arrival", () => {
    expect(result.days[2].endAt).toBe("2026-11-06T14:22:00+01:00");
    expect(result.slackMinutes).toBe(38);
    expect(result.feasible).toBe(true);
    expect(result.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 4 });
  });

  it("is arrived with an empty plan when the position is the destination", () => {
    const arrived = plan({ anchors: input.anchors, position: { kmFromStart: km(R1, "es-valencia"), at: "2026-11-06T13:10:00+01:00" } });
    expect(arrived).toMatchObject({ feasible: true, days: [], totals: { km: 0, drivingMinutes: 0, nights: 0 }, warnings: [] });
    expect(arrived.slackMinutes).toBe(110);
  });

  it("flags an arrival after the pin as late, with negative slack", () => {
    const late = plan({ anchors: input.anchors, position: { kmFromStart: km(R1, "es-valencia"), at: "2026-11-06T16:00:00+01:00" } });
    expect(late.feasible).toBe(false);
    expect(late.slackMinutes).toBe(-60);
    expect(allCodes(late)).toContain("ARRIVAL_LATE");
  });

  it("ignores a locked stay whose night has already passed", () => {
    const passed = plan({ ...input, anchors: { departureAt: DEPARTURE, days: 4 }, lockedStays: [{ nightIndex: 1, nodeId: "de-dresden" }] });
    expect(passed.days.some(day => day.lockedStay)).toBe(false);
    expect(allCodes(passed)).not.toContain("LOCKED_STAY_UNREACHABLE");
    expect(passed.days[0].startKm).toBe(mulhouse);
  });

  it("flags a future locked night behind the position as unreachable, without moving it", () => {
    const behind = plan({ ...input, anchors: { departureAt: DEPARTURE, days: 4 }, lockedStays: [{ nightIndex: 2, nodeId: "de-dresden" }] });
    expect(behind.feasible).toBe(false);
    expect(behind.warnings).toContainEqual(expect.objectContaining({ code: "LOCKED_STAY_UNREACHABLE", nightIndex: 2 }));
    expect(behind.days[0]).toMatchObject({ lockedStay: true, overnightNodeId: "de-dresden", startKm: mulhouse, endKm: mulhouse, blocks: [] });
  });
});

describe("locked stays", () => {
  const anchors = { departureAt: DEPARTURE, days: 4 };

  it("fixes locked nights as waypoints and solves the free nights between them", () => {
    const result = plan({ anchors, lockedStays: [{ nightIndex: 1, nodeId: "de-dresden" }, { nightIndex: 3, nodeId: "fr-beziers" }] });
    expect(result.days.map(day => day.lockedStay)).toEqual([true, false, true, false]);
    expect(nights(result)).toEqual(["de-dresden", "fr-mulhouse", "fr-beziers", undefined]);
    expect(result.feasible).toBe(true);
  });

  it("reaches a lock by stretching blocks when preferred blocks cannot", () => {
    const result = plan({ anchors, lockedStays: [{ nightIndex: 1, nodeId: "de-nuernberg" }] });
    expect(result.days[0]).toMatchObject({ lockedStay: true, overnightNodeId: "de-nuernberg", endKm: km(R1, "de-nuernberg") });
    expect(codes(result.days[0])).toContain("BLOCK_STRETCHED");
    expect(result.feasible).toBe(true);
  });

  it("returns LOCKED_STAY_UNREACHABLE, never a silent move, when the lock is beyond the hard cap", () => {
    const result = plan({ anchors, lockedStays: [{ nightIndex: 1, nodeId: "fr-beziers" }] });
    expect(result.feasible).toBe(false);
    expect(result.days[0]).toMatchObject({ lockedStay: true, overnightNodeId: "fr-beziers", endKm: km(R1, "fr-beziers") });
    expect(result.warnings).toContainEqual({ code: "LOCKED_STAY_UNREACHABLE", atKm: 0, nightIndex: 1 });
    expect(codes(result.days[0])).not.toContain("DAILY_CAP_EXCEEDED");
  });

  it("flags a locked night that falls on or after the arrival day", () => {
    const result = plan({ anchors, lockedStays: [{ nightIndex: 4, nodeId: "fr-beziers" }] });
    expect(result.feasible).toBe(false);
    expect(result.warnings).toContainEqual(expect.objectContaining({ code: "LOCKED_STAY_UNREACHABLE", nightIndex: 4 }));
    expect(result.days.some(day => day.lockedStay)).toBe(false);
  });
});

describe("vehicle height", () => {
  const anchors = { departureAt: DEPARTURE, arrivalAt: ARRIVAL };
  const lowGarages = withGarageHeights(R1, { "de-dresden": 2.0, "fr-mulhouse": 2.0, "fr-beziers": 2.0 });

  it("golden 6: skips candidates with a 2.0 m garage for a 2.05 m vehicle", () => {
    const control = planTrip({ route: lowGarages, limits: LIMITS, anchors });
    expect(nights(control)).toContain("de-dresden");
    const result = planTrip({ route: lowGarages, limits: LIMITS, anchors, vehicleHeightM: 2.05 });
    const used = nights(result);
    for (const skipped of ["de-dresden", "fr-mulhouse", "fr-beziers"]) expect(used).not.toContain(skipped);
    expect(allCodes(result)).not.toContain("NO_OVERNIGHT_FITS_HEIGHT");
  });

  it("requires garage height >= vehicle height + 0.05 m: a 2.1 m garage fits 2.05 m, 2.09 m does not", () => {
    const route = withGarageHeights(R1, { "de-dresden": 2.1, "fr-mulhouse": 2.09, "fr-beziers": 2.1 });
    const result = planTrip({ route, limits: LIMITS, anchors: { departureAt: DEPARTURE, days: 4 }, vehicleHeightM: 2.05 });
    expect(nights(result)).not.toContain("fr-mulhouse");
    expect(nights(result)).toContain("de-dresden");
    expect(nights(planTrip({ route, limits: LIMITS, anchors: { departureAt: DEPARTURE, days: 4 }, vehicleHeightM: 2.1 }))).not.toContain("de-dresden");
  });

  it("keeps candidates with an unknown garage height: unknown is neither low nor verified", () => {
    const result = plan({ anchors, vehicleHeightM: 2.05 });
    expect(nights(result)).toEqual(["de-dresden", "fr-mulhouse", "fr-beziers", undefined]);
  });

  it("raises NO_OVERNIGHT_FITS_HEIGHT and is infeasible when every candidate is too low", () => {
    const heights = Object.fromEntries(R1.nodes.filter(node => node.kind === "overnight_candidate").map(node => [node.id, 1.9]));
    const result = planTrip({ route: withGarageHeights(R1, heights), limits: LIMITS, anchors, vehicleHeightM: 2.05 });
    expect(result.feasible).toBe(false);
    expect(allCodes(result)).toContain("NO_OVERNIGHT_FITS_HEIGHT");
  });

  it("does not check the height of a locked (already booked) stay", () => {
    const route = withGarageHeights(R1, { "de-dresden": 1.9 });
    const result = planTrip({ route, limits: LIMITS, anchors, vehicleHeightM: 2.05, lockedStays: [{ nightIndex: 1, nodeId: "de-dresden" }] });
    expect(result.days[0]).toMatchObject({ lockedStay: true, overnightNodeId: "de-dresden" });
    expect(allCodes(result)).not.toContain("NO_OVERNIGHT_FITS_HEIGHT");
  });
});

describe("darkness", () => {
  const anchors = { departureAt: DEPARTURE, days: 4 };
  // Test sun: up 06:00, down 15:00 local, every day, wherever the vehicle is.
  const sun: DaylightProvider = date => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T15:00:00+01:00` });

  it("does not evaluate darkness without a provider", () => {
    expect(allCodes(plan({ anchors }))).not.toContain("AFTER_DARK");
  });

  it("adds AFTER_DARK for blocks that end after sunset, and stays feasible on warn", () => {
    const result = plan({ anchors, daylight: sun });
    // Day 2 ends 15:46: its second block (1028.1 → 1409.1) finishes after the 15:00 sunset. Day 1 ends 14:40.
    expect(result.days[0].warnings.filter(warning => warning.code === "AFTER_DARK")).toEqual([]);
    expect(result.days[1].warnings).toContainEqual({ code: "AFTER_DARK", atKm: 1028.1 });
    expect(result.feasible).toBe(true);
  });

  it("flags blocks that start before sunrise", () => {
    const lateSun: DaylightProvider = date => ({ sunrise: `${date}T07:30:00+01:00`, sunset: `${date}T22:00:00+01:00` });
    const result = plan({ anchors, daylight: lateSun });
    expect(result.days.every(day => day.warnings.some(warning => warning.code === "AFTER_DARK" && warning.atKm === day.startKm))).toBe(true);
  });

  it("makes after-dark driving infeasible on forbid and silent on ignore", () => {
    const forbid = plan({ limits: { ...LIMITS, darkness: "forbid" }, anchors, daylight: sun });
    expect(forbid.feasible).toBe(false);
    expect(allCodes(forbid)).toContain("AFTER_DARK");
    const ignored = plan({ limits: { ...LIMITS, darkness: "ignore" }, anchors, daylight: sun });
    expect(allCodes(ignored)).not.toContain("AFTER_DARK");
    expect(ignored.feasible).toBe(true);
  });

  it("asks the provider for each day's local date at the coordinates where the block starts", () => {
    const calls: Array<[string, number, number]> = [];
    plan({ anchors, daylight: (date, lat, lng) => { calls.push([date, lat, lng]); return sun(date, lat, lng); } });
    expect(calls[0]).toEqual(["2026-11-03", 52.2297, 21.0122]); // Warsaw, the origin
    expect(calls.map(call => call[0])).toEqual(expect.arrayContaining(["2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"]));
  });
});

describe("dates, offsets and daylight saving", () => {
  it("formats day starts and the derived arrival with the offset valid on that date (CEST ended 2026-10-25)", () => {
    const result = plan({ anchors: { departureAt: "2026-10-24T07:00:00+02:00", days: 4 } });
    expect(result.days.map(day => day.startAt)).toEqual(["2026-10-24T07:00:00+02:00", "2026-10-25T07:00:00+01:00", "2026-10-26T07:00:00+01:00", "2026-10-27T07:00:00+01:00"]);
    expect(result.days[0].endAt).toBe("2026-10-24T14:40:00+02:00");
    expect(result.derived.arrivalAt).toBe("2026-10-27T14:22:00+01:00");
  });

  it("measures elapsed time in real minutes across the change: the extra autumn hour is not lost", () => {
    // Day 1 (07:00 +02:00) is the same 460 min of elapsed time as the equivalent winter day.
    const result = plan({ anchors: { departureAt: "2026-10-24T07:00:00+02:00", days: 4 } });
    expect(minutesBetween(result.days[0].startAt, result.days[0].endAt)).toBe(460);
    expect(minutesBetween(result.days[0].endAt, result.days[1].startAt)).toBe(1040); // 14:40+02:00 = 12:40Z to 07:00+01:00 = 06:00Z next day is 17h20
  });

  it("accepts an arrival pin given in UTC and matches the same instant in local time", () => {
    const utc = plan({ anchors: { departureAt: DEPARTURE, arrivalAt: "2026-11-06T14:00:00Z" } });
    expect(utc.slackMinutes).toBe(38);
  });
});

describe("purity", () => {
  it("reads neither the clock nor randomness, does not mutate its input and is repeatable", () => {
    const now = vi.spyOn(Date, "now").mockImplementation(() => { throw new Error("clock read"); });
    const random = vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("random read"); });
    const input: PlanTripInput = { route: R1, limits: { ...LIMITS }, anchors: { arrivalAt: ARRIVAL, days: 4 }, lockedStays: [{ nightIndex: 3, nodeId: "fr-beziers" }],
      equipment: { ...NO_SOCKS }, vehicleHeightM: 2.0 };
    const before = JSON.stringify(input);
    try {
      const first = planTrip(input);
      expect(planTrip(input)).toEqual(first);
      expect(JSON.stringify(input)).toBe(before);
    } finally {
      now.mockRestore();
      random.mockRestore();
    }
  });
});
