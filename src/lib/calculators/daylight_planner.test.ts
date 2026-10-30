import { describe, expect, it } from "vitest";
import { composeRoute } from "../routes/route_catalog";
import { getDaylight } from "./daylight";
import { planTrip } from "./trip_planner";
import type { DaylightProvider, DrivingLimits } from "./trip_planner_types";

const LIMITS: DrivingLimits = {
  preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600,
  dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15, mainBreakMinutes: 60,
  earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105,
};
const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
const anchors = { departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-06T15:00:00+01:00" };
const daylight: DaylightProvider = getDaylight;

describe("real daylight with the merged planner", () => {
  it("waits until sunrise for an unpinned departure", () => {
    const result = planTrip({ route, anchors: { arrivalAt: "2026-11-06T15:00:00+01:00", days: 4 },
      limits: { ...LIMITS, earliestStartLocalTime: "06:00", darkness: "forbid" }, daylight });
    expect(result.feasible).toBe(true);
    expect(result.warnings.filter(warning => warning.code === "AFTER_DARK")).toEqual([]);
    expect(Date.parse(result.days[0].blocks[0].startAt)).toBeGreaterThan(Date.parse("2026-11-03T06:30:00+01:00"));
  });
  // Literal expectations captured before pinning: evidence/41-7/red-planner-capture.txt.
  // The three warnings are BEFORE sunrise. Existing engine limitations are recorded in research.md.
  it("preserves the warn golden schedule and its three predawn warnings", () => {
    const result = planTrip({ route, anchors, limits: LIMITS, daylight });
    expect(result.feasible).toBe(true);
    expect(result.derived).toEqual({ departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-06T15:00:00+01:00", days: 4 });
    expect(result.days.map(day => day.warnings.filter(warning => warning.code === "AFTER_DARK"))).toEqual([
      [], [{ code: "AFTER_DARK", atKm: 647.2, minutesBeforeSunrise: 3 }], [{ code: "AFTER_DARK", atKm: 1409.1, minutesBeforeSunrise: 21 }], [{ code: "AFTER_DARK", atKm: 2151, minutesBeforeSunrise: 29 }],
    ]);
    expect(result.days.map(day => day.endAt)).toEqual([
      "2026-11-03T14:40:00+01:00", "2026-11-04T15:46:00+01:00", "2026-11-05T15:34:00+01:00", "2026-11-06T14:22:00+01:00",
    ]);
  });

  it("skips the provider and darkness warnings in ignore mode", () => {
    const result = planTrip({ route, anchors, limits: { ...LIMITS, darkness: "ignore" },
      daylight: () => { throw new Error("Ignore mode must not request daylight"); } });
    expect(result.feasible).toBe(true);
    expect(result.warnings.filter(warning => warning.code === "AFTER_DARK")).toEqual([]);
  });

  it("evaluates sunset at the interpolated block end and records minutes after it", () => {
    const line = { ...route, nodes: [
      { ...route.nodes[0], lat: 0, lng: 0 }, { ...route.nodes.at(-1)!, lat: 10, lng: 10 },
    ], segments: [{ ...route.segments[0], fromNodeId: route.nodes[0].id, toNodeId: route.nodes.at(-1)!.id,
      roadKm: 600, speedLimitKmh: 100, seasonalRules: [], polyline: [] as [number, number][] }] };
    const result = planTrip({ route: line, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 1 },
      limits: { ...LIMITS, paceKmh: 100 }, daylight: (date, lat, lng) => ({
        sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T${lat === 5 && lng === 5 ? "09:00" : "17:00"}:00+01:00`,
      }) });
    expect(result.warnings).toContainEqual({ code: "AFTER_DARK", atKm: 0, minutesAfterSunset: 75 });
    line.segments[0].polyline = [[0, 0], [0, 10], [10, 10]];
    const curved = planTrip({ route: line, anchors: { departureAt: "2026-11-03T07:00:00+01:00", days: 1 },
      limits: { ...LIMITS, paceKmh: 100 }, daylight: (date, lat, lng) => ({
        sunrise: `${date}T06:00:00+01:00`, sunset: `${date}T${lat === 0 && lng === 10 ? "09:00" : "17:00"}:00+01:00`,
      }) });
    expect(curved.warnings).toContainEqual({ code: "AFTER_DARK", atKm: 0, minutesAfterSunset: 75 });
  });
});
