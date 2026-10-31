import { describe, expect, it, vi } from "vitest";
import { composeRoute, kmFromStart } from "../routes/route_catalog";
import type { RouteDefinition, RouteNode, SeasonalRule } from "../routes/route_types";
import { planTrip, TripPlanError } from "./trip_planner";
import type { DaylightProvider, DrivingLimits, PlanTripInput, PlannedDay, TripPlan } from "./trip_planner_types";

// Expected values below come from hand arithmetic on the contract (105 km/h pace, 4h/5h blocks, 15 min mid-block stop,
// 60 min break, 07:00 starts) and from the catalog kilometres, never from running planTrip and copying its output.
const LIMITS: DrivingLimits = { preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600,
  dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15, mainBreakMinutes: 60, earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105 };
const R1 = composeRoute("R1", "PL_S8_A4", "hermsdorf");
const R2 = composeRoute("R2", "PL_S8_A4", "hermsdorf");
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

it("refuses a day that exceeds its dated driving allowance", () => {
  const result = planTrip({ route: lineRoute([["start", "city", 0], ["finish", "city", 120]], 60),
    anchors: { departureAt: DEPARTURE, days: 1 },
    limits: { ...LIMITS, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 60 }] } });
  expect(result.feasible).toBe(false);
  expect(allCodes(result)).toContain("DAILY_CAP_EXCEEDED");
});

it("expires a today-only allowance at local midnight without changing recorded progress", () => {
  const result = planTrip({ route: lineRoute([["start", "city", 0], ["finish", "city", 220]], 60),
    anchors: { departureAt: DEPARTURE, arrivalAt: ARRIVAL }, position: { kmFromStart: 100, at: "2026-11-04T00:15:00+01:00" },
    limits: { ...LIMITS, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 60 }] } });
  expect(result.feasible).toBe(true);
  expect(result.days[0]).toMatchObject({ date: "2026-11-04", startKm: 100, endKm: 220 });
});

it("keeps a remaining-days allowance after midnight", () => {
  const result = planTrip({ route: lineRoute([["start", "city", 0], ["finish", "city", 220]], 60),
    anchors: { departureAt: DEPARTURE, days: 2 }, position: { kmFromStart: 100, at: "2026-11-04T00:15:00+01:00" },
    limits: { ...LIMITS, dayDrivingAllowances: [{ date: "2026-11-03", scope: "remaining", minutes: 60 }] } });
  expect(result.feasible).toBe(false);
  expect(result.days[0].startKm).toBe(100);
  expect(allCodes(result)).toContain("DAILY_CAP_EXCEEDED");
});

it("allows twelve driving hours only when the existing block rules permit them, keeping breaks separate", () => {
  const input = { route: lineRoute([["start", "city", 0], ["finish", "city", 720]], 60),
    anchors: { departureAt: DEPARTURE, days: 1 },
    limits: { ...LIMITS, maxBlocksPerDay: 3, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today" as const, minutes: 720 }] } };
  const result = planTrip(input);
  expect(result.feasible).toBe(true);
  expect(result.totals.drivingMinutes).toBe(720);
  expect(result.days[0].blocks.flatMap(block => block.stops).reduce((sum, stop) => sum + stop.minutes, 0)).toBe(165);
  expect(planTrip({ ...input, limits: { ...input.limits, maxBlocksPerDay: 2 } }).feasible).toBe(false);
});

it("can use a short first day followed by the normal allowance", () => {
  const result = planTrip({ route: lineRoute([["start", "city", 0], ["hotel", "overnight_candidate", 60], ["finish", "city", 300]], 60),
    anchors: { departureAt: DEPARTURE, days: 2 },
    limits: { ...LIMITS, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 60 }] } });
  expect(result.feasible).toBe(true);
  expect(result.days[0].overnightNodeId).toBe("hotel");
});

it("does not replenish the dated allowance when recalculating from a midday position", () => {
  const result = planTrip({ route: lineRoute([["start", "city", 0], ["finish", "city", 120]], 60),
    anchors: { departureAt: DEPARTURE, days: 1 },
    position: { kmFromStart: 60, at: "2026-11-03T12:00:00+01:00", drivingMinutesToday: 60 },
    limits: { ...LIMITS, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 90 }] } });
  expect(result.feasible).toBe(false);
  expect(allCodes(result)).toContain("DAILY_CAP_EXCEEDED");
});

describe("departure exception", () => {
  const twoDays = lineRoute([["start", "city", 0], ["hotel", "overnight_candidate", 300], ["finish", "city", 300]], 60);

  it("starts only the chosen date at its departure time and keeps the normal start on other dates", () => {
    const result = planTrip({ route: twoDays, anchors: { departureAt: DEPARTURE, days: 2 },
      limits: { ...LIMITS, dayDepartureTimes: [{ date: "2026-11-04", time: "09:30" }] } });
    expect(result.feasible).toBe(true);
    expect(result.days.map(day => day.startAt)).toEqual(["2026-11-03T07:00:00+01:00", "2026-11-04T09:30:00+01:00"]);
    expect(result.days[1].endAt).toBe("2026-11-04T16:00:00+01:00");
  });

  it("moves a derived first-day departure when arrival and days are pinned", () => {
    const result = planTrip({ route: twoDays, anchors: { arrivalAt: "2026-11-04T18:00:00+01:00", days: 2 },
      limits: { ...LIMITS, dayDepartureTimes: [{ date: "2026-11-03", time: "12:00" }] } });
    expect(result.derived.departureAt).toBe("2026-11-03T12:00:00+01:00");
    expect(result.days.map(day => day.startAt)).toEqual(["2026-11-03T12:00:00+01:00", "2026-11-04T07:00:00+01:00"]);
  });

  it("applies a last-day departure in Spain on the Madrid clock", () => {
    const route = lineRoute([["start", "city", 0], ["de", "overnight_candidate", 300], ["fr", "overnight_candidate", 300],
      ["es", "overnight_candidate", 300], ["finish", "city", 300]], 60);
    const result = planTrip({ route, anchors: { departureAt: DEPARTURE, days: 4 },
      limits: { ...LIMITS, dayDepartureTimes: [{ date: "2026-11-06", time: "09:30" }] } });
    expect(route.nodes.find(node => node.id === "es")?.country).toBe("ES");
    expect(result.days[3]).toMatchObject({ date: "2026-11-06", startKm: 900, startAt: "2026-11-06T09:30:00+01:00" });
  });

  it("keeps the chosen time on the final day instead of starting early to make the pinned arrival", () => {
    const anchors = { arrivalAt: "2026-11-04T10:00:00+01:00", days: 2 };
    expect(planTrip({ route: twoDays, anchors, limits: LIMITS }).days[1].startAt).toBe("2026-11-04T03:30:00+01:00");
    const result = planTrip({ route: twoDays, anchors, limits: { ...LIMITS, dayDepartureTimes: [{ date: "2026-11-04", time: "09:30" }] } });
    expect(result.days[1].startAt).toBe("2026-11-04T09:30:00+01:00");
    expect(result.feasible).toBe(false);
    expect(allCodes(result)).toContain("ARRIVAL_LATE");
  });

  it("still waits for sunrise after an early departure when darkness is forbidden", () => {
    const sun: DaylightProvider = date => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T17:00:00+01:00` });
    const result = planTrip({ route: twoDays, anchors: { departureAt: DEPARTURE, days: 2 }, daylight: sun,
      limits: { ...LIMITS, darkness: "forbid", dayDepartureTimes: [{ date: "2026-11-04", time: "05:00" }] } });
    expect(result.feasible).toBe(true);
    expect(result.days[1].blocks[0].startAt).toBe("2026-11-04T06:00:00+01:00");
  });

  it("combines a departure time with that date's driving allowance", () => {
    const result = planTrip({ route: lineRoute([["start", "city", 0], ["hotel", "overnight_candidate", 300], ["finish", "city", 120]], 60),
      anchors: { departureAt: DEPARTURE, days: 2 },
      limits: { ...LIMITS, dayDepartureTimes: [{ date: "2026-11-04", time: "12:00" }], dayDrivingAllowances: [{ date: "2026-11-04", scope: "today", minutes: 120 }] } });
    expect(result.feasible).toBe(true);
    expect(result.days[1]).toMatchObject({ startAt: "2026-11-04T12:00:00+01:00", endAt: "2026-11-04T14:15:00+01:00" });
  });

  it("rejects a departure time that is not a real local time", () => {
    expect(() => planTrip({ route: twoDays, anchors: { departureAt: DEPARTURE, days: 2 },
      limits: { ...LIMITS, dayDepartureTimes: [{ date: "2026-11-04", time: "25:00" }] } })).toThrow(TripPlanError);
  });
});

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
  return { id: "R1", name: "line", tagline: "", entryLeg: "PL_S8_A4", germanConnection: "hermsdorf", nodes, segments, vignettes: [], risks: [] };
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

  // The ticket lets the final day start before `earliestStartLocalTime` when the arrival-plus-days pin needs it (review round 2).
  it("is feasible when only the final day starts earlier: arrival 2026-11-06 15:00 + days 3", () => {
    const result = plan({ anchors: { arrivalAt: ARRIVAL, days: 3 } });
    expect(result.derived).toEqual({ departureAt: "2026-11-04T07:00:00+01:00", arrivalAt: ARRIVAL, days: 3 });
    expect(result.feasible).toBe(true);
    expect(nights(result)).toEqual(["de-nuernberg", "fr-lyon", undefined]);
    // Lyon → Valencia 981 km = 561 min wheel in two stretched blocks (280 + 281) + 30 min stops + 60 min break = 650 min: 04:10 → 15:00.
    expect(result.days[2]).toMatchObject({ startAt: "2026-11-06T04:10:00+01:00", endAt: ARRIVAL });
    expect(result.days.slice(0, 2).map(day => day.startAt)).toEqual(["2026-11-04T07:00:00+01:00", "2026-11-05T07:00:00+01:00"]);
    expect(result.slackMinutes).toBe(0);
    expect(allCodes(result)).toContain("BLOCK_STRETCHED");
    expect(allCodes(result)).not.toContain("ARRIVAL_LATE");
    expect(allCodes(result)).not.toContain("DAILY_CAP_EXCEEDED");
  });

  it("starts no day before the earliest start when departure is pinned, and keeps late plans honest", () => {
    const fixedDeparture = plan({ anchors: { departureAt: "2026-11-04T07:00:00+01:00", arrivalAt: ARRIVAL } });
    for (const day of fixedDeparture.days) expect(day.startAt.slice(11, 16)).toBe("07:00");
    // Two days is still infeasible even with an early final day: day 1 ends far from Lyon and the caps hold.
    const twoDays = plan({ anchors: { arrivalAt: ARRIVAL, days: 2 } });
    expect(twoDays.feasible).toBe(false);
    expect(twoDays.days[1].startAt.slice(11, 16)).toBe("07:00");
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
    // All three pins (agreeing): every day starts at 07:00 or later, so the noon arrival has to be met by the choice of nights.
    const result = plan({ anchors: { departureAt: DEPARTURE, arrivalAt: NOON_ARRIVAL, days: 4 } });
    // The noon deadline pushes the third night to Barcelona, so day 3 is 1006.4 km = 575 min of wheel time and is the only stretched day.
    expect(result.days.map(day => codes(day).includes("BLOCK_STRETCHED"))).toEqual([false, false, true, false]);
    expect(result.feasible).toBe(true);
  });

  it("with arrival + days pinned, meets the same noon arrival by starting the final day early instead", () => {
    const result = plan({ anchors: { arrivalAt: NOON_ARRIVAL, days: 4 } });
    expect(nights(result)).toEqual(["de-dresden", "fr-mulhouse", "fr-beziers", undefined]);
    // Béziers → Valencia is 442 min from the first step to the last, so a 12:00 arrival means leaving Béziers at 04:38.
    expect(result.days[3]).toMatchObject({ startAt: "2026-11-06T04:38:00+01:00", endAt: NOON_ARRIVAL });
    expect(result.slackMinutes).toBe(0);
    expect(result.feasible).toBe(true);
  });

  it("never snaps a night to a node that makes the last day miss the pinned arrival", () => {
    const result = plan({ anchors: { departureAt: DEPARTURE, arrivalAt: NOON_ARRIVAL, days: 4 } });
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
    expect(result.days[1].warnings).toContainEqual({ code: "AFTER_DARK", atKm: 1028.1, minutesAfterSunset: 46 });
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

type Stops = Array<[string, RouteNode["kind"], number]>;
const withSegment = (route: RouteDefinition, index: number, patch: Partial<RouteDefinition["segments"][number]>): RouteDefinition =>
  ({ ...route, segments: route.segments.map((segment, at) => (at === index ? { ...segment, ...patch } : segment)) });

describe("overnight continuation (review round 2, finding 2)", () => {
  // Pace 100 km/h: the preferred 2 x 4h cap is 800 km/day, the hard cap 600 min = 1000 km/day.
  const flat = { ...LIMITS, paceKmh: 100 };

  it("backtracks to the next nearest candidate when the nearest one leaves no feasible continuation", () => {
    const stops: Stops = [["start", "origin", 0], ["c800", "overnight_candidate", 800], ["c1000", "overnight_candidate", 200], ["c2000", "overnight_candidate", 1000], ["end", "destination", 500]];
    const result = planTrip({ route: lineRoute(stops), limits: flat, anchors: { departureAt: DEPARTURE, days: 3 } });
    // 800 is nearest to the even split (833 km) but leaves 1700 km for two days where the only reachable night (1000) leaves 1500 km.
    expect(result.feasible).toBe(true);
    expect(result.days.map(day => day.endKm)).toEqual([1000, 2000, 2500]);
    expect(nights(result)).toEqual(["c1000", "c2000", undefined]);
    expect(allCodes(result)).not.toContain("DAILY_CAP_EXCEEDED");
  });

  it("still prefers the nearest candidate when its continuation works, and breaks ties to the earlier node", () => {
    const stops: Stops = [["start", "origin", 0], ["a", "overnight_candidate", 100], ["b", "overnight_candidate", 200], ["end", "destination", 100]];
    expect(nights(planTrip({ route: lineRoute(stops), limits: flat, anchors: { departureAt: DEPARTURE, days: 2 } }))).toEqual(["a", undefined]);
  });

  it("backtracks around a fixed waypoint: night 3 locked at 2000 km", () => {
    const stops: Stops = [["start", "origin", 0], ["c600", "overnight_candidate", 600], ["c900", "overnight_candidate", 300], ["c1700", "overnight_candidate", 800],
      ["c2000", "overnight_candidate", 300], ["end", "destination", 500]];
    const result = planTrip({ route: lineRoute(stops), limits: flat, anchors: { departureAt: DEPARTURE, days: 4 }, lockedStays: [{ nightIndex: 3, nodeId: "c2000" }] });
    // 600 is nearest the even split (667) but then no candidate reaches the lock within 1000 km; 900 → 1700 → lock does.
    expect(result.feasible).toBe(true);
    expect(result.days.map(day => day.endKm)).toEqual([900, 1700, 2000, 2500]);
    expect(result.days.map(day => day.lockedStay)).toEqual([false, false, true, false]);
    expect(allCodes(result)).not.toContain("LOCKED_STAY_UNREACHABLE");
  });

  it("agrees with the pinned version of the same stops", () => {
    const stops: Stops = [["start", "origin", 0], ["c800", "overnight_candidate", 800], ["c1000", "overnight_candidate", 200], ["c2000", "overnight_candidate", 1000], ["end", "destination", 500]];
    const pinned = planTrip({ route: lineRoute(stops), limits: flat, anchors: { departureAt: DEPARTURE, days: 3 },
      lockedStays: [{ nightIndex: 1, nodeId: "c1000" }, { nightIndex: 2, nodeId: "c2000" }] });
    expect(pinned.feasible).toBe(true);
    expect(pinned.days.map(day => day.endKm)).toEqual([1000, 2000, 2500]);
  });

  it("stays infeasible, not looping or hiding it, when no sequence of candidates exists", () => {
    const stops: Stops = [["start", "origin", 0], ["c1300", "overnight_candidate", 1300], ["end", "destination", 1200]];
    const result = planTrip({ route: lineRoute(stops), limits: flat, anchors: { departureAt: DEPARTURE, days: 2 } });
    expect(result.feasible).toBe(false);
    expect(allCodes(result)).toContain("DAILY_CAP_EXCEEDED");
  });
});

describe("consecutive nights at one hotel (review round 2, finding 3)", () => {
  const hotel: Stops = [["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]];
  const fast = { ...LIMITS, paceKmh: 100 };
  const twice = [{ nightIndex: 1, nodeId: "hotel" }, { nightIndex: 2, nodeId: "hotel" }];

  it("plans a zero-driving second night with both locks kept", () => {
    const result = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, days: 3 }, lockedStays: twice });
    expect(result.feasible).toBe(true);
    expect(allCodes(result)).not.toContain("LOCKED_STAY_UNREACHABLE");
    expect(result.days.map(day => day.lockedStay)).toEqual([true, true, false]);
    expect(nights(result)).toEqual(["hotel", "hotel", undefined]);
    expect(result.days[1]).toMatchObject({ startKm: 500, endKm: 500, blocks: [], warnings: [] });
    expect(result.totals).toEqual({ km: 1000, drivingMinutes: 600, nights: 2 });
  });

  it("supports three nights in a row and a zero-driving first night when the position is already at the hotel", () => {
    const three = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, days: 4 }, lockedStays: [...twice, { nightIndex: 3, nodeId: "hotel" }] });
    expect(three.feasible).toBe(true);
    expect(nights(three)).toEqual(["hotel", "hotel", "hotel", undefined]);
    const there = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, days: 3 }, lockedStays: twice,
      position: { kmFromStart: 500, at: "2026-11-03T20:00:00+01:00" } });
    expect(there.feasible).toBe(true);
    expect(there.days[0]).toMatchObject({ lockedStay: true, startKm: 500, endKm: 500, blocks: [] });
  });

  it("still reports a lock behind the vehicle as unreachable", () => {
    const stops: Stops = [["start", "origin", 0], ["early", "overnight_candidate", 200], ["hotel", "overnight_candidate", 300], ["end", "destination", 500]];
    const result = planTrip({ route: lineRoute(stops), limits: fast, anchors: { departureAt: DEPARTURE, days: 3 },
      lockedStays: [{ nightIndex: 1, nodeId: "hotel" }, { nightIndex: 2, nodeId: "early" }] });
    expect(result.feasible).toBe(false);
    expect(result.warnings).toContainEqual(expect.objectContaining({ code: "LOCKED_STAY_UNREACHABLE", nightIndex: 2 }));
  });
});

describe("route validation (review round 2, finding 4)", () => {
  const base = lineRoute([["start", "origin", 0], ["mid", "overnight_candidate", 200], ["end", "destination", 100]]);
  const anchors = { departureAt: DEPARTURE, days: 1 };
  const rejects = (route: RouteDefinition): void => {
    expect(() => planTrip({ route, limits: LIMITS, anchors })).toThrowError(expect.objectContaining({ name: "TripPlanError", code: "INVALID_INPUT" }));
  };

  it.each([
    ["NaN speed limit", withSegment(base, 0, { speedLimitKmh: Number.NaN })],
    ["zero speed limit", withSegment(base, 0, { speedLimitKmh: 0 })],
    ["negative speed limit", withSegment(base, 1, { speedLimitKmh: -90 })],
    ["infinite speed limit", withSegment(base, 1, { speedLimitKmh: Infinity })],
    ["negative distance", withSegment(base, 0, { roadKm: -200 })],
    ["NaN distance", withSegment(base, 1, { roadKm: Number.NaN })],
    ["infinite distance", withSegment(base, 1, { roadKm: Infinity })],
    ["zero distance", withSegment(base, 1, { roadKm: 0 })],
  ])("rejects %s", (_name, route) => rejects(route));

  it.each([
    ["a segment that starts at the wrong node", withSegment(base, 1, { fromNodeId: "start" })],
    ["a segment that ends at the wrong node", withSegment(base, 0, { toNodeId: "end" })],
    ["a missing segment", { ...base, segments: base.segments.slice(0, 1) }],
    ["an extra segment", { ...base, segments: [...base.segments, base.segments[1]] }],
    ["a single-node route", { ...base, nodes: base.nodes.slice(0, 1), segments: [] }],
    ["a repeated node id", { ...base, nodes: base.nodes.map((node, index) => (index === 2 ? { ...node, id: "start" } : node)) }],
    ["a non-finite coordinate", { ...base, nodes: base.nodes.map((node, index) => (index === 1 ? { ...node, lat: Number.NaN } : node)) }],
  ])("rejects %s", (_name, route) => rejects(route));

  it("still allows an explicitly unverified toll price (NaN) and plans the same route", () => {
    const toll = { label: "A", operator: "x", amountEur: Number.NaN, sourceUrl: "", verifiedAt: "2026-10-25", confidence: "unverified" as const };
    const result = planTrip({ route: withSegment(base, 1, { tolls: [toll] }), limits: LIMITS, anchors });
    expect(result.feasible).toBe(true);
    expect(result.days).toHaveLength(1);
  });

  it("accepts the real catalog routes", () => {
    expect(() => plan({ anchors: { arrivalAt: ARRIVAL, days: 4 } })).not.toThrow();
    expect(() => plan({ route: R2, anchors: { arrivalAt: ARRIVAL, days: 4 } })).not.toThrow();
  });
});

describe("calendar validation (review round 2, finding 5)", () => {
  const invalid = ["2026-02-30T07:00:00+01:00", "2026-02-29T07:00:00+01:00", "2026-04-31T07:00:00+02:00", "2026-11-03T24:00:00+01:00",
    "2026-11-03T07:60:00+01:00", "2026-11-03T07:00:60+01:00", "2026-11-00T07:00:00+01:00", "2026-11-03T07:00:00+24:00", "2026-11-03T07:00:00+01:60"];

  it.each(invalid)("rejects the impossible anchor %s", value => {
    expect(() => plan({ anchors: { departureAt: value, days: 4 } })).toThrowError(expect.objectContaining({ code: "INVALID_ANCHORS" }));
    expect(() => plan({ anchors: { arrivalAt: value, days: 4 } })).toThrowError(expect.objectContaining({ code: "INVALID_ANCHORS" }));
  });

  it.each(invalid)("rejects the impossible position time %s", value => {
    expect(() => plan({ anchors: { arrivalAt: ARRIVAL, days: 4 }, position: { kmFromStart: 10, at: value } })).toThrowError(expect.objectContaining({ code: "INVALID_INPUT" }));
  });

  it("accepts a real leap day in anchors and positions, keeping the date unnormalised", () => {
    const fromDeparture = plan({ anchors: { departureAt: "2028-02-29T07:00:00+01:00", days: 4 } });
    expect(fromDeparture.derived.departureAt).toBe("2028-02-29T07:00:00+01:00");
    expect(fromDeparture.days.map(day => day.date)).toEqual(["2028-02-29", "2028-03-01", "2028-03-02", "2028-03-03"]);
    const fromArrival = plan({ anchors: { arrivalAt: "2028-03-03T15:00:00+01:00", days: 4 } });
    expect(fromArrival.derived.departureAt).toBe("2028-02-29T07:00:00+01:00");
    const replanned = plan({ anchors: { departureAt: "2028-02-28T07:00:00+01:00", days: 4 }, position: { kmFromStart: km(R1, "de-dresden"), at: "2028-02-29T18:00:00+01:00" } });
    expect(replanned.days[0]).toMatchObject({ date: "2028-02-29", startAt: "2028-02-29T18:00:00+01:00" });
  });

  it("treats the offset as part of the instant: +05:30 and +01:00 name the same arrival", () => {
    expect(plan({ anchors: { departureAt: DEPARTURE, arrivalAt: "2026-11-06T19:30:00+05:30" } }).slackMinutes).toBe(38);
  });

  it("keeps fractional seconds as milliseconds without moving the minute", () => {
    expect(plan({ anchors: { departureAt: DEPARTURE, arrivalAt: "2026-11-06T14:00:00.999Z" } }).slackMinutes).toBe(38);
  });
});

describe("seasonal rules follow when the segment is driven (review round 2, finding 6)", () => {
  const zone: SeasonalRule = { id: "test-zone", kind: "dated_zone", country: "FR", activeFrom: "11-01", activeTo: "03-31", satisfiedBy: ["3PMSF_TYRES", "CHAINS_OR_SOCKS_CARRIED"],
    summary: "test", confidence: "verified", sourceUrl: "" };
  // 200 km, then a 100 km zoned segment: at 100 km/h that is exactly 60 min of driving, with no mid-block stop.
  const route = withSegment(lineRoute([["start", "origin", 0], ["mid", "overnight_candidate", 200], ["end", "destination", 100]]), 1, { seasonalRules: [zone] });
  const flat = { ...LIMITS, paceKmh: 100 };
  const driveFromMid = (at: string, equipment = NO_SOCKS as PlanTripInput["equipment"]): TripPlan => planTrip({ route, limits: flat, equipment, position: { kmFromStart: 200, at },
    anchors: { departureAt: `${at.slice(0, 10)}T07:00:00${at.slice(-6)}`, days: 1 } });
  const zoneCodes = (result: TripPlan): string[] => result.warnings.filter(warning => warning.ruleId === "test-zone").map(warning => warning.code);

  it("flags a night drive that crosses midnight into the active window (23:30 Oct 31 → 00:30 Nov 1)", () => {
    const result = driveFromMid("2026-10-31T23:30:00+01:00");
    expect(result.days[0].date).toBe("2026-10-31");
    expect(result.days[0].endAt).toBe("2026-11-01T00:30:00+01:00");
    expect(result.days[0].warnings).toContainEqual({ code: "SEASONAL_RULE_UNMET", ruleId: "test-zone", atKm: 200 });
  });

  it("does not flag driving that finishes before midnight, or exactly at midnight, on the last inactive day", () => {
    expect(zoneCodes(driveFromMid("2026-10-31T22:00:00+01:00"))).toEqual([]);
    expect(driveFromMid("2026-10-31T23:00:00+01:00").days[0].endAt).toBe("2026-11-01T00:00:00+01:00");
    expect(zoneCodes(driveFromMid("2026-10-31T23:00:00+01:00"))).toEqual([]);
  });

  it("flags driving that starts in the active window and crosses midnight out of it (23:30 Mar 31 → 00:30 Apr 1)", () => {
    expect(zoneCodes(driveFromMid("2027-03-31T23:30:00+02:00"))).toEqual(["SEASONAL_RULE_UNMET"]);
    expect(zoneCodes(driveFromMid("2027-03-31T23:00:00+02:00"))).toEqual(["SEASONAL_RULE_UNMET"]);
  });

  it("does not flag driving that happens entirely after the window closed", () => {
    expect(zoneCodes(driveFromMid("2027-04-01T00:30:00+02:00"))).toEqual([]);
  });

  it("keeps the whole-day case: a daytime drive inside the window is flagged, and equipped drivers are clear", () => {
    expect(zoneCodes(driveFromMid("2026-12-10T10:00:00+01:00"))).toEqual(["SEASONAL_RULE_UNMET"]);
    expect(zoneCodes(driveFromMid("2026-10-31T23:30:00+01:00", { has3pmsf: "no", carriesSocksOrChains: true }))).toEqual([]);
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

// Review round 3: free and repeat nights, a fixed calendar horizon, one-day early starts, darkness in the search, long inputs,
// derived arithmetic, and stops at segment boundaries. Expected values are hand arithmetic on 100 km/h and a 1000 km line.
describe("round 3, finding 1: repeat and rest nights around locks", () => {
  const hotel: Stops = [["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]];
  const fast = { ...LIMITS, paceKmh: 100 };
  const arrival10 = "2026-11-06T10:00:00+01:00";
  const lock = (nightIndex: number): { nightIndex: number; nodeId: string } => ({ nightIndex, nodeId: "hotel" });
  const lockedFlags = (result: TripPlan): boolean[] => result.days.map(day => day.lockedStay);

  it("is feasible with a free night between locks on nights 1 and 3, the same itinerary as locking night 2 too", () => {
    const gap = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { arrivalAt: arrival10, days: 4 }, lockedStays: [lock(1), lock(3)] });
    const all = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { arrivalAt: arrival10, days: 4 }, lockedStays: [lock(1), lock(2), lock(3)] });
    // Last day: 500 km = 300 min wheel in two 150 min blocks + 2 mid stops + 1 break = 390 min, so it leaves at 03:30 for a 10:00 arrival.
    expect(gap.feasible).toBe(true);
    expect(gap.slackMinutes).toBe(0);
    expect(gap.days[3]).toMatchObject({ startAt: "2026-11-06T03:30:00+01:00", endAt: arrival10 });
    expect(gap.days.map(day => day.endKm)).toEqual([500, 500, 500, 1000]);
    expect(gap.days.map(day => day.startAt)).toEqual(all.days.map(day => day.startAt));
    expect(all.feasible).toBe(true);
  });

  it("attaches a lock only to its assigned night and never fabricates locked nights", () => {
    const gap = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { arrivalAt: arrival10, days: 4 }, lockedStays: [lock(1), lock(3)] });
    expect(lockedFlags(gap)).toEqual([true, false, true, false]);
    expect(nights(gap)).toEqual(["hotel", "hotel", "hotel", undefined]);
    expect(gap.warnings.some(warning => warning.code === "LOCKED_STAY_UNREACHABLE")).toBe(false);
    const onlyThird = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, days: 4 }, lockedStays: [lock(3)] });
    expect(onlyThird.feasible).toBe(true);
    expect(lockedFlags(onlyThird)).toEqual([false, false, true, false]);
    expect(onlyThird.days.map(day => day.endKm)).toEqual([500, 500, 500, 1000]);
  });

  it("arrives at a locked hotel early and rests there, and handles a position already at the hotel", () => {
    const early = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, days: 5 }, lockedStays: [lock(4)] });
    expect(early.feasible).toBe(true);
    expect(lockedFlags(early)).toEqual([false, false, false, true, false]);
    expect(early.days[0].endKm).toBe(500);
    const there = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, days: 4 }, lockedStays: [lock(1), lock(3)],
      position: { kmFromStart: 500, at: "2026-11-03T20:00:00+01:00" } });
    expect(there.feasible).toBe(true);
    expect(lockedFlags(there)).toEqual([true, false, true, false]);
    expect(there.days.map(day => day.endKm)).toEqual([500, 500, 500, 1000]);
  });

  it("rests at a locked non-candidate hotel on the free nights around it", () => {
    const city: Stops = [["start", "origin", 0], ["town", "city", 500], ["end", "destination", 500]];
    const result = planTrip({ route: lineRoute(city), limits: fast, anchors: { departureAt: DEPARTURE, days: 4 }, lockedStays: [{ nightIndex: 2, nodeId: "town" }] });
    expect(result.feasible).toBe(true);
    expect(lockedFlags(result)).toEqual([false, true, false, false]);
    expect(result.days.map(day => day.endKm)).toEqual([500, 500, 500, 1000]);
  });
});

describe("round 3, finding 2: a fixed calendar horizon", () => {
  const hotel: Stops = [["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]];
  const fast = { ...LIMITS, paceKmh: 100 };

  it("keeps all four days for departure + days, with zero-driving rest days and consistent derived anchors", () => {
    const result = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, days: 4 } });
    expect(result.feasible).toBe(true);
    expect(result.days.map(day => day.date)).toEqual(["2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"]);
    expect(result.days.map(day => day.blocks.length)).toEqual([2, 0, 0, 2]);
    expect(result.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: "2026-11-06T13:30:00+01:00", days: 4 });
    expect(result.totals).toEqual({ km: 1000, drivingMinutes: 600, nights: 3 });
    // The engine's own calendar-span validation accepts the derived anchors it returned.
    expect(() => planTrip({ route: lineRoute(hotel), limits: fast, anchors: result.derived })).not.toThrow();
  });

  it("keeps all four days for arrival + days instead of finishing after two", () => {
    const result = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { arrivalAt: ARRIVAL, days: 4 } });
    expect(result.feasible).toBe(true);
    expect(result.days).toHaveLength(4);
    expect(result.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 4 });
    expect(result.days.map(day => day.endKm)).toEqual([500, 500, 500, 1000]);
    expect(result.slackMinutes).toBe(90);
    expect(() => planTrip({ route: lineRoute(hotel), limits: fast, anchors: result.derived })).not.toThrow();
  });
});

describe("round 3, finding 3: the earlier final day also covers a one-day trip", () => {
  const short: Stops = [["start", "origin", 0], ["end", "destination", 100]];
  const fast = { ...LIMITS, paceKmh: 100 };
  const route = lineRoute(short);

  it("departs at 06:30 for a 07:30 arrival and updates the derived departure", () => {
    const result = planTrip({ route, limits: fast, anchors: { arrivalAt: "2026-11-06T07:30:00+01:00", days: 1 } });
    expect(result.feasible).toBe(true);
    expect(result.derived.departureAt).toBe("2026-11-06T06:30:00+01:00");
    expect(result.days[0]).toMatchObject({ startAt: "2026-11-06T06:30:00+01:00", endAt: "2026-11-06T07:30:00+01:00" });
    expect(result.slackMinutes).toBe(0);
  });

  it("keeps an explicit departure and a supplied position time, and never starts before local midnight", () => {
    const explicit = planTrip({ route, limits: fast, anchors: { departureAt: "2026-11-06T07:00:00+01:00", arrivalAt: "2026-11-06T07:30:00+01:00" } });
    expect(explicit.feasible).toBe(false);
    expect(explicit.days[0].startAt).toBe("2026-11-06T07:00:00+01:00");
    const replanned = planTrip({ route, limits: fast, anchors: { arrivalAt: "2026-11-06T07:30:00+01:00", days: 1 }, position: { kmFromStart: 0, at: "2026-11-06T07:00:00+01:00" } });
    expect(replanned.feasible).toBe(false);
    expect(replanned.days[0].startAt).toBe("2026-11-06T07:00:00+01:00");
    const beforeMidnight = planTrip({ route, limits: fast, anchors: { arrivalAt: "2026-11-06T00:30:00+01:00", days: 1 } });
    expect(beforeMidnight.feasible).toBe(false);
    expect(beforeMidnight.days[0].startAt).toBe("2026-11-06T07:00:00+01:00");
  });
});

describe("round 3, finding 4: forbidden darkness in the candidate search", () => {
  const stops: Stops = [["start", "origin", 0], ["c600", "overnight_candidate", 600], ["c800", "overnight_candidate", 200], ["end", "destination", 600]];
  const flat = { ...LIMITS, paceKmh: 100 };
  const anchors = { departureAt: DEPARTURE, days: 2 };
  // End-coordinate sampling: day 1 permits the longer hop; day 2 must finish by 16:00.
  const sun: DaylightProvider = date => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T${date === "2026-11-03" ? "17" : "16"}:00:00+01:00` });
  const darkWarnings = (result: TripPlan): string[] => allCodes(result).filter(code => code === "AFTER_DARK");

  it("chooses the 800 km candidate when 600 km would force day 2 to finish after sunset", () => {
    const result = planTrip({ route: lineRoute(stops), limits: { ...flat, darkness: "forbid" }, anchors, daylight: sun });
    expect(result.feasible).toBe(true);
    expect(result.days.map(day => day.endKm)).toEqual([800, 1400]);
    expect(darkWarnings(result)).toEqual([]);
  });

  it("keeps the nearest tie-break on warn, and falls back to a best-effort infeasible plan only when no sequence is dark-free", () => {
    const warned = planTrip({ route: lineRoute(stops), limits: { ...flat, darkness: "warn" }, anchors, daylight: sun });
    expect(warned.days.map(day => day.endKm)).toEqual([600, 1400]);
    expect(warned.feasible).toBe(true);
    expect(darkWarnings(warned)).toHaveLength(1);
    const allDark: DaylightProvider = date => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T15:00:00+01:00` });
    const hopeless = planTrip({ route: lineRoute(stops), limits: { ...flat, darkness: "forbid" }, anchors, daylight: allDark });
    expect(hopeless.feasible).toBe(false);
    expect(darkWarnings(hopeless).length).toBeGreaterThan(0);
  });
});

describe("round 3, finding 5: long inputs", () => {
  const hotel: Stops = [["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]];
  const fast = { ...LIMITS, paceKmh: 100 };

  it("plans 4000 valid consecutive locked nights without exhausting the call stack", () => {
    const lockedStays = Array.from({ length: 4000 }, (_, index) => ({ nightIndex: index + 1, nodeId: "hotel" }));
    const result = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, days: 4001 }, lockedStays });
    expect(result.feasible).toBe(true);
    expect(result.days).toHaveLength(4001);
    expect(result.days.slice(0, 4000).every(day => day.lockedStay)).toBe(true);
    expect(result.days[4000]).toMatchObject({ startKm: 500, endKm: 1000, lockedStay: false });
    expect(result.derived.days).toBe(4001);
  }, 30_000);

  it.each([1e12, Number.MAX_SAFE_INTEGER])("rejects %s days with a typed error before any iteration", days => {
    for (const anchors of [{ departureAt: DEPARTURE, days }, { arrivalAt: ARRIVAL, days }]) {
      expect(() => planTrip({ route: lineRoute(hotel), limits: fast, anchors })).toThrowError(expect.objectContaining({ name: "TripPlanError", code: "INVALID_ANCHORS" }));
    }
  });

  it("does not allocate or scan a calendar span for a far-future arrival: the minimum day count is found at once", () => {
    const result = planTrip({ route: lineRoute(hotel), limits: fast, anchors: { departureAt: DEPARTURE, arrivalAt: "9999-12-31T12:00:00+01:00" } });
    expect(result.feasible).toBe(true);
    expect(result.days).toHaveLength(2);
  });
});

describe("round 3, finding 6: derived route arithmetic", () => {
  const base = lineRoute([["start", "origin", 0], ["mid", "overnight_candidate", 100], ["end", "destination", 100]]);
  const anchors = { departureAt: DEPARTURE, days: 1 };
  const rejects = (route: RouteDefinition, limits: DrivingLimits = LIMITS): void => {
    expect(() => planTrip({ route, limits, anchors })).toThrowError(expect.objectContaining({ name: "TripPlanError", code: "INVALID_INPUT" }));
  };

  it("rejects finite segments whose rounded cumulative distance overflows", () => {
    rejects(withSegment(withSegment(base, 0, { roadKm: 1e308 }), 1, { roadKm: 7e307 }));
    rejects(withSegment(withSegment(base, 0, { roadKm: 1e308 }), 1, { roadKm: 1e308 }));
  });

  it("rejects a driving duration that overflows or leaves the representable calendar", () => {
    rejects(withSegment(base, 0, { roadKm: 1e300, speedLimitKmh: 1e-300 }));
    rejects(withSegment(base, 0, { roadKm: 1e12 }));
    rejects(base, { ...LIMITS, paceKmh: 1e-300 });
  });

  it("still allows a NaN toll price on an otherwise valid route", () => {
    const toll = { label: "A", operator: "x", amountEur: Number.NaN, sourceUrl: "", verifiedAt: "2026-10-25", confidence: "unverified" as const };
    expect(planTrip({ route: withSegment(base, 1, { tolls: [toll] }), limits: LIMITS, anchors }).feasible).toBe(true);
  });
});

describe("round 3, finding 7: a stop at a segment boundary delays the following segment", () => {
  const zone = (activeFrom: string, activeTo: string): SeasonalRule => ({ id: "test-zone", kind: "dated_zone", country: "FR", activeFrom, activeTo,
    satisfiedBy: ["3PMSF_TYRES", "CHAINS_OR_SOCKS_CARRIED"], summary: "test", confidence: "verified", sourceUrl: "" });
  const flat = { ...LIMITS, paceKmh: 100 };
  // Two 200 km segments at 100 km/h = 240 min in one block, with the 15 min mid-block stop exactly at km 200.
  const drive = (segment: 0 | 1, rule: SeasonalRule, start: string): string[] => {
    const route = withSegment(lineRoute([["start", "origin", 0], ["mid", "overnight_candidate", 200], ["end", "destination", 200]]), segment, { seasonalRules: [rule] });
    const result = planTrip({ route, limits: flat, equipment: NO_SOCKS, anchors: { departureAt: start, days: 1 } });
    return result.warnings.filter(warning => warning.ruleId === "test-zone").map(warning => warning.code);
  };

  it("does not activate a November–March rule on the second segment when it is driven entirely on April 1 (23:50 → 00:05 stop)", () => {
    expect(drive(1, zone("11-01", "03-31"), "2027-03-31T21:50:00+02:00")).toEqual([]);
  });

  it("still flags the first segment, which is driven before the stop, and a second segment driven on the last active day", () => {
    expect(drive(0, zone("11-01", "03-31"), "2027-03-31T21:50:00+02:00")).toEqual(["SEASONAL_RULE_UNMET"]);
    expect(drive(1, zone("11-01", "03-31"), "2027-03-31T21:30:00+02:00")).toEqual(["SEASONAL_RULE_UNMET"]);
  });

  it("does not let the stop activate an April rule on the segment driven before midnight, but activates it after the stop", () => {
    expect(drive(0, zone("04-01", "10-31"), "2027-03-31T21:50:00+02:00")).toEqual([]);
    expect(drive(1, zone("04-01", "10-31"), "2027-03-31T21:50:00+02:00")).toEqual(["SEASONAL_RULE_UNMET"]);
  });

  it("treats a stop that begins exactly at midnight like any other: the first segment ends on the old date, the next starts after the stop", () => {
    expect(drive(0, zone("04-01", "10-31"), "2027-03-31T22:00:00+02:00")).toEqual([]);
    expect(drive(1, zone("11-01", "03-31"), "2027-03-31T22:00:00+02:00")).toEqual([]);
    expect(drive(1, zone("04-01", "10-31"), "2027-03-31T22:00:00+02:00")).toEqual(["SEASONAL_RULE_UNMET"]);
  });
});

// Review round 4: a plan is feasible only when every supplied pin holds; the calendar horizon, representable years, elapsed
// arithmetic and unreachable locks. Expected values are hand arithmetic on 100 km/h lines (100 km = 1 h).
describe("round 4, finding 1: a fallback never claims a pin it abandoned", () => {
  const short = lineRoute([["start", "origin", 0], ["end", "destination", 100]]);
  const fast = { ...LIMITS, paceKmh: 100 };

  it("is infeasible, with consistent derived anchors, when departure + 4 days cannot be kept without a hotel to rest at", () => {
    const result = planTrip({ route: short, limits: fast, anchors: { departureAt: DEPARTURE, days: 4 } });
    expect(result.feasible).toBe(false);
    expect(result.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: "2026-11-03T08:00:00+01:00", days: 1 });
    expect(() => planTrip({ route: short, limits: fast, anchors: result.derived })).not.toThrow();
  });

  it("is infeasible, with consistent derived anchors, when arrival + 4 days cannot be kept without a hotel to rest at", () => {
    const result = planTrip({ route: short, limits: fast, anchors: { arrivalAt: ARRIVAL, days: 4 } });
    expect(result.feasible).toBe(false);
    expect(result.derived).toEqual({ departureAt: DEPARTURE, arrivalAt: ARRIVAL, days: 4 });
    expect(() => planTrip({ route: short, limits: fast, anchors: result.derived })).not.toThrow();
  });
});

describe("round 4, finding 2: the local calendar span must match the fixed horizon", () => {
  const short = lineRoute([["start", "origin", 0], ["end", "destination", 100]]);
  const fast = { ...LIMITS, paceKmh: 100 };

  it("is infeasible when a one-day plan crosses local midnight, and its derived anchors are internally consistent", () => {
    const result = planTrip({ route: short, limits: fast, anchors: { departureAt: "2026-11-03T23:30:00+01:00", days: 1 } });
    expect(result.feasible).toBe(false);
    expect(result.derived).toEqual({ departureAt: "2026-11-03T23:30:00+01:00", arrivalAt: "2026-11-04T00:30:00+01:00", days: 2 });
    expect(() => planTrip({ route: short, limits: fast, anchors: result.derived })).not.toThrow();
  });

  it("keeps legitimate overnight driving: the same drive is feasible when two calendar days are allowed, or the arrival is pinned", () => {
    const twoDays = planTrip({ route: short, limits: fast, anchors: { departureAt: "2026-11-03T23:30:00+01:00", days: 2 } });
    expect(twoDays.feasible).toBe(true);
    expect(twoDays.derived.days).toBe(2);
    const pinned = planTrip({ route: short, limits: fast, anchors: { departureAt: "2026-11-03T23:30:00+01:00", arrivalAt: "2026-11-04T00:30:00+01:00" } });
    expect(pinned.feasible).toBe(true);
    expect(pinned.derived.days).toBe(2);
  });

  it("stays feasible for a one-day plan that ends before midnight", () => {
    expect(planTrip({ route: short, limits: fast, anchors: { departureAt: "2026-11-03T22:00:00+01:00", days: 1 } }).feasible).toBe(true);
  });
});

describe("round 4, findings 3 and 4: representable years", () => {
  const short = lineRoute([["start", "origin", 0], ["end", "destination", 100]]);
  const fast = { ...LIMITS, paceKmh: 100 };

  it.each(["9999-12-30T07:00:00+01:00", "9999-12-31T07:00:00+01:00"])("accepts a one-hour trip departing %s with one day", departureAt => {
    const result = planTrip({ route: short, limits: fast, anchors: { departureAt, days: 1 } });
    expect(result.feasible).toBe(true);
    expect(result.derived.arrivalAt).toBe(`${departureAt.slice(0, 11)}08:00:00+01:00`);
  });

  it("accepts arrival January 2, year 0100, with one day, padding the year to four digits", () => {
    const result = planTrip({ route: short, limits: fast, anchors: { arrivalAt: "0100-01-02T15:00:00+01:00", days: 1 } });
    expect(result.feasible).toBe(true);
    expect(result.days[0].date).toBe("0100-01-02");
    expect(result.derived.departureAt.startsWith("0100-01-02T07:")).toBe(true);
  });

  it.each(["0100-01-03T07:00:00+01:00", "0999-11-03T07:00:00+01:00"])("plans a one-hour trip departing %s", departureAt => {
    const result = planTrip({ route: short, limits: fast, anchors: { departureAt, days: 1 } });
    expect(result.feasible).toBe(true);
    expect(result.days[0].date).toBe(departureAt.slice(0, 10));
    expect(result.days[0].endAt.startsWith(departureAt.slice(0, 11))).toBe(true);
  });

  it("plans the last representable day without computing the day after it", () => {
    const result = planTrip({ route: short, limits: fast, anchors: { departureAt: "9999-12-31T07:00:00+01:00", arrivalAt: "9999-12-31T12:00:00+01:00" } });
    expect(result.feasible).toBe(true);
    expect(result.derived.days).toBe(1);
  });

  it("still rejects a horizon whose last day lies beyond year 9999, and one that starts before year 0100", () => {
    for (const anchors of [{ departureAt: "9999-12-31T07:00:00+01:00", days: 2 }, { arrivalAt: "0100-01-02T15:00:00+01:00", days: 3 }]) {
      expect(() => planTrip({ route: short, limits: fast, anchors })).toThrowError(expect.objectContaining({ name: "TripPlanError", code: "INVALID_ANCHORS" }));
    }
  });

  it("rejects, with a typed error, a computed time that would fall in year 10000 or later", () => {
    const long = lineRoute([["start", "origin", 0], ["end", "destination", 3000]]);
    const rejects = (route: RouteDefinition, departureAt: string): void => {
      expect(() => planTrip({ route, limits: fast, anchors: { departureAt, days: 1 } })).toThrowError(expect.objectContaining({ name: "TripPlanError", code: "INVALID_INPUT" }));
    };
    rejects(long, "9999-12-31T07:00:00+01:00");
    rejects(short, "9999-12-31T23:30:00+01:00");
  });
});

describe("round 4, finding 5: elapsed arithmetic", () => {
  const fast = { ...LIMITS, paceKmh: 100 };
  const rejectsInput = (route: RouteDefinition, limits: DrivingLimits): void => {
    expect(() => planTrip({ route, limits, anchors: { departureAt: DEPARTURE, days: 1 } })).toThrowError(expect.objectContaining({ name: "TripPlanError", code: "INVALID_INPUT" }));
  };

  it("rejects a finite mid-block stop or main break that overflows the elapsed time", () => {
    rejectsInput(lineRoute([["start", "origin", 0], ["end", "destination", 300]]), { ...fast, midBlockStopMinutes: 1e308 });
    rejectsInput(lineRoute([["start", "origin", 0], ["end", "destination", 500]]), { ...fast, mainBreakMinutes: 1e308 });
  });

  it("rejects a stop that fits the calendar alone but pushes the end past it when added to the start", () => {
    rejectsInput(lineRoute([["start", "origin", 0], ["end", "destination", 500]]), { ...fast, mainBreakMinutes: 5.2e9 });
  });

  it("does not limit legitimate break sizes", () => {
    const result = planTrip({ route: lineRoute([["start", "origin", 0], ["end", "destination", 500]]), limits: { ...fast, mainBreakMinutes: 600 }, anchors: { departureAt: DEPARTURE, days: 2 } });
    expect(result.days[0].blocks[0].stops.find(stop => stop.kind === "main_break")?.minutes).toBe(600);
  });
});

describe("round 4, finding 6: locks that no day count can reach", () => {
  const fast = { ...LIMITS, paceKmh: 100 };
  // Hotel at 100 km, locked town `gap` km further, destination 100 km after it. At 100 km/h the preferred cap (2 x 4h) is 800 km a day, the hard cap 1000 km.
  const gapRoute = (gap: number): RouteDefinition => lineRoute([["start", "origin", 0], ["hotel", "overnight_candidate", 100], ["town", "city", gap], ["end", "destination", 100]]);
  const town = (nightIndex: number): { nightIndex: number; nodeId: string } => ({ nightIndex, nodeId: "town" });
  const timed = (run: () => TripPlan): { result: TripPlan; ms: number } => {
    const began = performance.now();
    const result = run();
    return { result, ms: performance.now() - began };
  };

  it.each(["2030-11-03T15:00:00+01:00", "9999-11-03T15:00:00+01:00"])("answers promptly and infeasibly for a 1200 km hotel-to-lock gap with arrival %s", arrivalAt => {
    const { result, ms } = timed(() => planTrip({ route: gapRoute(1200), limits: fast, anchors: { departureAt: DEPARTURE, arrivalAt }, lockedStays: [town(1000)] }));
    expect(result.feasible).toBe(false);
    expect(allCodes(result)).toContain("LOCKED_STAY_UNREACHABLE");
    expect(ms).toBeLessThan(2000);
  }, 10_000);

  it("is the same with a pinned day count", () => {
    const { result, ms } = timed(() => planTrip({ route: gapRoute(1200), limits: fast, anchors: { departureAt: DEPARTURE, days: 1001 }, lockedStays: [town(1000)] }));
    expect(result.feasible).toBe(false);
    expect(ms).toBeLessThan(2000);
  }, 10_000);

  it("keeps reachable near-controls: a 1000 km gap is exactly the 600 min hard cap at 100 km/h, 1001 km is not", () => {
    const reach = planTrip({ route: gapRoute(1000), limits: fast, anchors: { departureAt: DEPARTURE, days: 101 }, lockedStays: [town(100)] });
    expect(reach.feasible).toBe(true);
    expect(reach.days[99]).toMatchObject({ endKm: 1100, lockedStay: true, overnightNodeId: "town" });
    const miss = planTrip({ route: gapRoute(1001), limits: fast, anchors: { departureAt: DEPARTURE, days: 101 }, lockedStays: [town(100)] });
    expect(miss.feasible).toBe(false);
    expect(allCodes(miss)).toContain("LOCKED_STAY_UNREACHABLE");
  });

  it("derives the smallest day count a reachable lock chain allows, with a hotel to rest at", () => {
    const result = planTrip({ route: gapRoute(500), limits: fast, anchors: { departureAt: DEPARTURE, arrivalAt: "2030-11-03T15:00:00+01:00" }, lockedStays: [town(100)] });
    expect(result.feasible).toBe(true);
    expect(result.days).toHaveLength(101);
    expect(result.days[99]).toMatchObject({ lockedStay: true, endKm: 600 });
  }, 10_000);
});

describe("review 4 elapsed calendar and search regressions", () => {
  it("does not certify a hotel reached after its locked night", () => {
    const route = lineRoute([["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 100]]);
    const result = plan({ route, anchors: { departureAt: "2026-11-03T23:30:00+01:00", days: 4 },
      limits: { ...LIMITS, paceKmh: 100, mainBreakMinutes: 1500 }, lockedStays: [{ nightIndex: 1, nodeId: "hotel" }] });
    expect(result.feasible).toBe(false);
    expect(allCodes(result)).toContain("LOCKED_STAY_UNREACHABLE");
    expect(result.days[1].date).toBe("2026-11-05");
  });

  it("tries a representable hotel after another branch overflows", () => {
    const route = lineRoute([["start", "origin", 0], ["early", "overnight_candidate", 200], ["near", "overnight_candidate", 200], ["end", "destination", 300]]);
    const speeds = [200 / 225 * 60, 200 / 75 * 60, 300 / 150 * 60];
    route.segments = route.segments.map((segment, index) => ({ ...segment, speedLimitKmh: speeds[index] }));
    const result = plan({ route, anchors: { departureAt: "9999-12-30T23:30:00+01:00", days: 2 },
      limits: { ...LIMITS, paceKmh: 200, mainBreakMinutes: 1500 } });
    expect(result.feasible).toBe(true);
    expect(nights(result)).toEqual(["early", undefined]);
    expect(result.days[1].endAt).toBe("9999-12-31T11:00:00+01:00");
  });

  it("accepts the lower local boundary when its UTC instant is in year 0099", () => {
    const route = lineRoute([["start", "origin", 0], ["end", "destination", 100]]);
    route.nodes = route.nodes.map(node => ({ ...node, country: "PL" }));
    const result = plan({ route, anchors: { departureAt: "0100-01-01T00:30:00+01:24", days: 1 }, limits: { ...LIMITS, paceKmh: 100 } });
    expect(result.feasible).toBe(true);
    expect(result.days[0].endAt).toBe("0100-01-01T01:30:00+01:24");
  });
});

describe("review 4 count search performance", () => {
  const SEARCH_TIMEOUT_MS = 10_000;
  it.each(["mandatory departure", "fixed night continuation"])("reuses %s failures across counts", (scenario) => {
    const route = lineRoute([["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]]);
    const isDeparture = scenario === "mandatory departure";
    const started = performance.now();
    const result = plan({ route, limits: { ...LIMITS, paceKmh: 100, darkness: "forbid" },
      anchors: { departureAt: DEPARTURE, arrivalAt: isDeparture ? "9999-11-03T15:00:00+01:00" : "2030-11-03T15:00:00+01:00" },
      lockedStays: isDeparture ? [] : [{ nightIndex: 1000, nodeId: "hotel" }],
      daylight: (date, _lat, lng) => ({ sunrise: `${date}T${isDeparture ? "08" : "06"}:00:00+01:00`, sunset: `${date}T${isDeparture || lng < 11 ? "18" : "12"}:00:00+01:00` }) });
    expect(result.feasible).toBe(false);
    expect(allCodes(result)).toContain("AFTER_DARK");
    expect(performance.now() - started).toBeLessThan(SEARCH_TIMEOUT_MS);
  }, SEARCH_TIMEOUT_MS);
});

describe("review 4 nearby search controls", () => {
  it.each(["departure daylight", "later daylight after a fixed night"])("keeps the feasible %s alternative", scenario => {
    const route = lineRoute([["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 500]]);
    const isFixedNight = scenario === "later daylight after a fixed night";
    const result = plan({ route, limits: { ...LIMITS, paceKmh: 100, darkness: "forbid" },
      anchors: { departureAt: DEPARTURE, arrivalAt: "2030-11-03T15:00:00+01:00" },
      lockedStays: isFixedNight ? [{ nightIndex: 1000, nodeId: "hotel" }] : [],
      daylight: (date, _lat, lng) => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T${isFixedNight && lng >= 12 && date < "2030-01-01" ? "12:00" : "18:00"}:00+01:00` }) });
    expect(result.feasible).toBe(true);
    expect(allCodes(result)).not.toContain("AFTER_DARK");
    expect(result.days.at(-1)?.endKm).toBe(1000);
  });

  it("retains an ordinary infeasible result rather than converting it to an overflow error", () => {
    const route = lineRoute([["start", "origin", 0], ["end", "destination", 100]]);
    expect(plan({ route, anchors: { departureAt: DEPARTURE, days: 4 } }).feasible).toBe(false);
  });

  it("allows a long break when enough actual calendar dates are available", () => {
    const route = lineRoute([["start", "origin", 0], ["hotel", "overnight_candidate", 500], ["end", "destination", 100]]);
    const result = plan({ route, limits: { ...LIMITS, paceKmh: 100, mainBreakMinutes: 1500 },
      anchors: { departureAt: DEPARTURE, days: 3 } });
    expect(result.feasible).toBe(true);
    expect(result.days[1].date).toBe("2026-11-04");
    expect(result.days[0].endAt).toBe("2026-11-04T13:30:00+01:00");
  });

  it("does not swallow errors thrown by a supplied daylight provider", () => {
    const route = lineRoute([["start", "origin", 0], ["end", "destination", 100]]);
    const failure = new Error("provider defect");
    expect(() => plan({ route, anchors: { departureAt: DEPARTURE, days: 1 }, daylight: () => { throw failure; } })).toThrow(failure);
  });
});
