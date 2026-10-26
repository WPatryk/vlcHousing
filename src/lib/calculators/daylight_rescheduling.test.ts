import { describe, expect, it } from "vitest";
import { composeRoute } from "../routes/route_catalog";
import type { RouteDefinition } from "../routes/route_types";
import { planTrip } from "./trip_planner";
import { getDaylight } from "./daylight";
import type { DaylightProvider, DrivingLimits } from "./trip_planner_types";

const LIMITS: DrivingLimits = {
  preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600,
  dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15, mainBreakMinutes: 60,
  earliestStartLocalTime: "07:00", darkness: "forbid", paceKmh: 100,
};
const DEPARTURE = "2026-11-03T07:00:00+01:00";
const base = composeRoute("R1", "PL_S8_A4");
const line: RouteDefinition = { ...base, nodes: [
  { ...base.nodes[0], lat: 0, lng: 0 }, { ...base.nodes.at(-1)!, lat: 10, lng: 10 },
], segments: [{ ...base.segments[0], fromNodeId: base.nodes[0].id, toNodeId: base.nodes.at(-1)!.id,
  roadKm: 600, speedLimitKmh: 100, seasonalRules: [], polyline: [] }] };
const sun: DaylightProvider = date => ({ sunrise: `${date}T08:00:00+01:00`, sunset: `${date}T17:00:00+01:00` });
const hotelLine: RouteDefinition = { ...line, nodes: [line.nodes[0],
  { ...line.nodes[0], id: "hotel", kind: "overnight_candidate", lat: 5, lng: 5 }, line.nodes[1]],
  segments: [
    { ...line.segments[0], toNodeId: "hotel", roadKm: 300 },
    { ...line.segments[0], fromNodeId: "hotel", roadKm: 300 },
  ] };

describe("daylight-only scheduling", () => {
  it("still counts daylight waiting after the earliest start toward the elapsed-day warning", () => {
    const result = planTrip({ route: line, anchors: { departureAt: DEPARTURE, days: 1 },
      position: { kmFromStart: 0, at: DEPARTURE }, limits: { ...LIMITS, dayElapsedWarnMinutes: 480 }, daylight: sun });
    expect(result.feasible).toBe(true);
    expect(result.days[0].startAt).toBe(DEPARTURE);
    expect(result.days[0].warnings.map(warning => warning.code)).toContain("DAY_TOO_LONG");
    expect(result.totals.drivingMinutes).toBe(360);
  });
  it.each([
    { departureAt: DEPARTURE, days: 1 },
    { departureAt: DEPARTURE, arrivalAt: "2026-11-03T17:00:00+01:00" },
  ])("keeps an explicitly pinned dark departure infeasible: %j", anchors => {
    const result = planTrip({ route: line, anchors, limits: LIMITS, daylight: sun });
    expect(result.feasible).toBe(false);
    expect(result.derived.departureAt).toBe(DEPARTURE);
    expect(result.days[0].blocks[0].startAt).toBe(DEPARTURE);
    expect(result.warnings).toContainEqual({ code: "AFTER_DARK", atKm: 0, minutesBeforeSunrise: 60 });
  });

  it("accepts exact sunrise and sunset and rejects a deadline before the daylight drive can finish", () => {
    const short = { ...line, segments: [{ ...line.segments[0], roadKm: 100 }] };
    const boundary: DaylightProvider = date => ({ sunrise: `${date}T08:00:00+01:00`, sunset: `${date}T09:00:00+01:00` });
    const result = planTrip({ route: short, anchors: { arrivalAt: "2026-11-03T09:00:00+01:00", days: 1 }, limits: LIMITS, daylight: boundary });
    expect(result.feasible).toBe(true);
    expect(result.days[0].blocks[0]).toMatchObject({ startAt: "2026-11-03T08:00:00+01:00", endAt: "2026-11-03T09:00:00+01:00" });
    const late = planTrip({ route: short, anchors: { arrivalAt: "2026-11-03T08:59:59+01:00", days: 1 }, limits: LIMITS, daylight: boundary });
    expect(late.feasible).toBe(false);
    expect(late.derived.arrivalAt).toBe("2026-11-03T08:59:59+01:00");
  });

  it.each(["R1", "R1B", "R2", "R3"] as const)("finds daylight plans for %s through both Polish entries", routeId => {
    for (const entry of ["PL_S8_A4", "PL_A2"] as const) {
      const result = planTrip({ route: composeRoute(routeId, entry), anchors: { arrivalAt: "2026-11-06T18:00:00+01:00", days: 4 }, limits: LIMITS, daylight: getDaylight });
      expect(result.feasible).toBe(true);
      expect(result.days).toHaveLength(4);
      expect(result.warnings.filter(warning => warning.code === "AFTER_DARK")).toEqual([]);
      expect(result.days.every(day => day.blocks.every(block => Date.parse(block.startAt) <= Date.parse(block.endAt)))).toBe(true);
    }
  });
  it("changes the block endpoint when the equal split ends after its local sunset", () => {
    const result = planTrip({ route: line, anchors: { departureAt: DEPARTURE, days: 1 }, limits: LIMITS,
      daylight: (date, lat) => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T${lat === 5 ? "09" : "17"}:00:00+01:00` }) });
    expect(result.feasible).toBe(true);
    expect(result.warnings.filter(warning => warning.code === "AFTER_DARK")).toEqual([]);
  });

  it("waits after a night check-in without moving the historical departure or whole-trip horizon", () => {
    const result = planTrip({ route: line, anchors: { departureAt: DEPARTURE, days: 2 }, limits: LIMITS,
      position: { kmFromStart: 100, at: "2026-11-03T23:00:00+01:00" }, daylight: sun });
    expect(result.feasible).toBe(true);
    expect(result.derived.departureAt).toBe(DEPARTURE);
    expect(result.derived.days).toBe(2);
    expect(result.days.flatMap(day => day.blocks)[0].startAt).toBe("2026-11-04T08:00:00+01:00");
    expect(result.totals.km).toBe(500);
  });

  it("never emits a drive start earlier than a fractional-second sunrise", () => {
    const result = planTrip({ route: line, anchors: { arrivalAt: "2026-11-03T17:00:00+01:00", days: 1 }, limits: LIMITS,
      daylight: date => ({ sunrise: `${date}T08:00:00.500+01:00`, sunset: `${date}T17:00:00+01:00` }) });
    expect(result.feasible).toBe(true);
    expect(Date.parse(result.days[0].blocks[0].startAt)).toBeGreaterThanOrEqual(Date.parse("2026-11-03T08:00:00.500+01:00"));
  });

  it("keeps an overnight rest out of the following driving day's elapsed time", () => {
    const result = planTrip({ route: line, anchors: { departureAt: DEPARTURE, days: 2 }, limits: LIMITS,
      position: { kmFromStart: 100, at: "2026-11-03T23:00:00+01:00" }, daylight: sun });
    expect(result.days[0].warnings.map(warning => warning.code)).not.toContain("DAY_TOO_LONG");
    expect(result.days[0].startAt).toBe("2026-11-04T07:00:00+01:00");
    expect(result.totals.drivingMinutes).toBe(300);
  });

  it.each(["2026-11-03T23:00:00+01:00", "2026-11-04T01:00:00+01:00"])("keeps the next booked night when waiting from %s", at => {
    const result = planTrip({ route: hotelLine, anchors: { departureAt: DEPARTURE, days: 3 }, limits: LIMITS,
      position: { kmFromStart: 100, at }, daylight: sun, lockedStays: [{ nightIndex: 2, nodeId: "hotel" }] });
    expect(result.feasible).toBe(true);
    expect(result.days.map(day => [day.date, day.endKm, day.lockedStay])).toEqual([
      ["2026-11-04", 300, true], ["2026-11-05", 600, false],
    ]);
  });

  it.each(["15:00", "16:59", "17:00"])("may wait for tomorrow when no current daylight drive fits a %s check-in", time => {
    const result = planTrip({ route: hotelLine, anchors: { departureAt: DEPARTURE, days: 2 }, limits: LIMITS,
      position: { kmFromStart: 100, at: `2026-11-03T${time}:00+01:00` }, daylight: sun });
    expect(result.feasible).toBe(true);
    expect(result.days[0].blocks[0].startAt).toBe("2026-11-04T08:00:00+01:00");
    expect(result.days[0].endKm).toBe(600);
  });

  it("keeps repeated booked nights at their whole-trip indices when starting mid-trip", () => {
    const result = planTrip({ route: hotelLine, anchors: { departureAt: DEPARTURE, days: 4 }, limits: LIMITS,
      position: { kmFromStart: 300, at: "2026-11-04T23:00:00+01:00" }, daylight: sun,
      lockedStays: [{ nightIndex: 1, nodeId: "hotel" }, { nightIndex: 2, nodeId: "hotel" }, { nightIndex: 3, nodeId: "hotel" }] });
    expect(result.feasible).toBe(true);
    expect(result.days.map(day => [day.date, day.endKm, day.lockedStay])).toEqual([
      ["2026-11-04", 300, true], ["2026-11-05", 300, true], ["2026-11-06", 600, false],
    ]);
    expect(result.days[0].blocks).toEqual([]);
    expect(result.warnings.filter(warning => warning.code === "AFTER_DARK")).toEqual([]);
  });

  it("does not wait past a booked night to make an unreachable hotel look feasible", () => {
    const result = planTrip({ route: hotelLine, anchors: { departureAt: DEPARTURE, days: 2 }, limits: LIMITS,
      position: { kmFromStart: 100, at: "2026-11-03T23:00:00+01:00" }, daylight: sun,
      lockedStays: [{ nightIndex: 1, nodeId: "hotel" }] });
    expect(result.feasible).toBe(false);
    expect(result.warnings.some(warning => warning.code === "AFTER_DARK")).toBe(true);
    expect(result.days[0].lockedStay).toBe(true);
  });

  it("uses tomorrow's sunrise and DST offset after a night check-in", () => {
    const short = { ...line, segments: [{ ...line.segments[0], roadKm: 100 }] };
    const result = planTrip({ route: short, anchors: { departureAt: "2026-10-24T07:00:00+02:00", days: 2 }, limits: LIMITS,
      position: { kmFromStart: 0, at: "2026-10-24T23:00:00+02:00" },
      daylight: date => ({ sunrise: `${date}T${date === "2026-10-25" ? "08:30:00+01:00" : "08:00:00+02:00"}`, sunset: `${date}T17:00:00+01:00` }) });
    expect(result.feasible).toBe(true);
    expect(result.days[0].date).toBe("2026-10-25");
    expect(result.days[0].blocks[0].startAt).toBe("2026-10-25T08:30:00+01:00");
  });

  it("keeps the earliest-start rule when sunrise after an overnight wait is earlier", () => {
    const short = { ...line, segments: [{ ...line.segments[0], roadKm: 100 }] };
    const result = planTrip({ route: short, anchors: { departureAt: DEPARTURE, days: 2 }, limits: LIMITS,
      position: { kmFromStart: 0, at: "2026-11-03T23:00:00+01:00" },
      daylight: date => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T17:00:00+01:00` }) });
    expect(result.feasible).toBe(true);
    expect(result.days[0].blocks[0].startAt).toBe("2026-11-04T07:00:00+01:00");
  });

  it("propagates provider defects and rejects invalid event instants in forbid mode", () => {
    const input = { route: line, anchors: { arrivalAt: "2026-11-03T17:00:00+01:00", days: 1 }, limits: LIMITS };
    expect(() => planTrip({ ...input, daylight: () => { throw new RangeError("no sunrise"); } })).toThrow("no sunrise");
    expect(() => planTrip({ ...input, daylight: () => ({ sunrise: "invalid", sunset: "2026-11-03T17:00:00+01:00" }) })).toThrow("daylight sunrise");
    expect(() => planTrip({ ...input, daylight: date => ({ sunrise: `${date}T08:00:00+01:00`, sunset: "invalid" }) })).toThrow("daylight sunset");
    expect(planTrip(input).feasible).toBe(true);
  });

  it("does not count a block crossing local midnight as daylight just because tomorrow has a later sunset", () => {
    const result = planTrip({ route: line, anchors: { departureAt: "2026-11-03T23:00:00+01:00", arrivalAt: "2026-11-05T17:00:00+01:00" },
      limits: { ...LIMITS, maxBlocksPerDay: 1, preferredBlockMinutes: 600, maxBlockMinutes: 600 },
      daylight: date => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T23:59:00+01:00` }) });
    expect(result.feasible).toBe(false);
  });

  it("adds a day only when day count is unpinned and shorter daylight hops can meet the arrival", () => {
    const route: RouteDefinition = { ...hotelLine, nodes: [...hotelLine.nodes.slice(0, -1),
      { ...hotelLine.nodes[1], id: "hotel2", lng: 7 }, hotelLine.nodes[2]],
      segments: [hotelLine.segments[0], { ...hotelLine.segments[1], toNodeId: "hotel2" }, { ...hotelLine.segments[1], fromNodeId: "hotel2" }] };
    const daylight: DaylightProvider = date => ({ sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T13:00:00+01:00` });
    const result = planTrip({ route, anchors: { departureAt: DEPARTURE, arrivalAt: "2026-11-05T17:00:00+01:00" }, limits: LIMITS, daylight });
    expect(result.feasible).toBe(true);
    expect(result.derived.days).toBe(3);
    expect(result.days.map(day => day.endKm)).toEqual([300, 600, 900]);
    const pinned = planTrip({ route, anchors: { departureAt: DEPARTURE, days: 2 }, limits: LIMITS, daylight });
    expect(pinned.feasible).toBe(false);
    expect(pinned.derived.departureAt).toBe(DEPARTURE);
  });
});
