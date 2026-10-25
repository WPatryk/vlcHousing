import { describe, expect, it } from "vitest";
import { getDaylight } from "./daylight";

const MS_PER_MINUTE = 60_000;
const TOLERANCE_MINUTES = 3;

describe("offline daylight", () => {
  it("matches published Warsaw sunrise, sunset and civil dusk", () => {
    // Timeanddate, 2026-11-03, CET: 06:34 / 16:03 / 16:39.
    const actual = getDaylight("2026-11-03", 52.2297, 21.0122);
    const expected = { sunrise: "2026-11-03T05:34:00Z", sunset: "2026-11-03T15:03:00Z", civilDusk: "2026-11-03T15:39:00Z" };
    for (const event of ["sunrise", "sunset", "civilDusk"] as const) {
      expect(Math.abs(Date.parse(actual[event]) - Date.parse(expected[event])) / MS_PER_MINUTE).toBeLessThanOrEqual(TOLERANCE_MINUTES);
    }
  });

  // Published tables and CET/CEST conversion are recorded in evidence/41-7/research.md.
  it.each([
    ["Warsaw", 52.2297, 21.0122, "2026-11-04", "06:36", "16:01", "16:37", "+01:00"],
    ["Warsaw", 52.2297, 21.0122, "2026-11-05", "06:38", "15:59", "16:36", "+01:00"],
    ["Warsaw", 52.2297, 21.0122, "2026-11-06", "06:40", "15:58", "16:34", "+01:00"],
    ["Nuremberg", 49.4521, 11.0767, "2026-11-03", "07:07", "16:50", "17:24", "+01:00"],
    ["Nuremberg", 49.4521, 11.0767, "2026-11-04", "07:08", "16:49", "17:22", "+01:00"],
    ["Nuremberg", 49.4521, 11.0767, "2026-11-05", "07:10", "16:47", "17:21", "+01:00"],
    ["Nuremberg", 49.4521, 11.0767, "2026-11-06", "07:11", "16:46", "17:20", "+01:00"],
    ["Lyon", 45.764, 4.8357, "2026-11-03", "07:23", "17:24", "17:55", "+01:00"],
    ["Lyon", 45.764, 4.8357, "2026-11-04", "07:24", "17:23", "17:54", "+01:00"],
    ["Lyon", 45.764, 4.8357, "2026-11-05", "07:26", "17:21", "17:53", "+01:00"],
    ["Lyon", 45.764, 4.8357, "2026-11-06", "07:27", "17:20", "17:51", "+01:00"],
    ["Valencia", 39.4699, -0.3763, "2026-11-03", "07:31", "17:57", "18:25", "+01:00"],
    ["Valencia", 39.4699, -0.3763, "2026-11-04", "07:32", "17:56", "18:24", "+01:00"],
    ["Valencia", 39.4699, -0.3763, "2026-11-05", "07:34", "17:55", "18:23", "+01:00"],
    ["Valencia", 39.4699, -0.3763, "2026-11-06", "07:35", "17:54", "18:22", "+01:00"],
    ["Valencia", 39.4699, -0.3763, "2026-06-21", "06:34", "21:32", "22:04", "+02:00"],
  ] as const)("matches %s on %s° %s° %s within three minutes", (_city, lat, lng, date, sunrise, sunset, civilDusk, offset) => {
    const actual = getDaylight(date, lat, lng);
    for (const [event, time] of [["sunrise", sunrise], ["sunset", sunset], ["civilDusk", civilDusk]] as const) {
      expect(actual[event]).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      expect(Math.abs(Date.parse(actual[event]) - Date.parse(`${date}T${time}:00${offset}`)) / MS_PER_MINUTE).toBeLessThanOrEqual(TOLERANCE_MINUTES);
    }
  });

  it.each(["2026-02-29", "2026-04-31", "2026-13-01", "2026-00-01", "2026-11-00", "2026-1-03", "2026-11-03T00:00:00Z", "tomorrow"])("rejects invalid calendar input %s", date => {
    expect(() => getDaylight(date, 52, 21)).toThrow(RangeError);
  });

  it("accepts an actual leap day", () => {
    expect(() => getDaylight("2024-02-29", 39.4699, -0.3763)).not.toThrow();
  });

  it("preserves UTC day rollover at both sides of the date line", () => {
    // Near the equinox at the equator, sunrise is before solar noon and sunset after it.
    const east = getDaylight("2026-03-20", 0, 180);
    const west = getDaylight("2026-03-20", 0, -180);
    expect(east.sunrise.slice(0, 10)).toBe("2026-03-19");
    expect(east.sunset.slice(0, 10)).toBe("2026-03-20");
    expect(west.sunrise.slice(0, 10)).toBe("2026-03-20");
    expect(west.sunset.slice(0, 10)).toBe("2026-03-21");
  });

  it.each([[91, 21], [-91, 21], [NaN, 21], [Infinity, 21], [52, 181], [52, -181], [52, NaN], [52, -Infinity]])("rejects invalid coordinates %s, %s", (lat, lng) => {
    expect(() => getDaylight("2026-11-03", lat, lng)).toThrow(RangeError);
  });

  it.each([[90, "2026-06-21"], [90, "2026-12-21"], [-90, "2026-06-21"], [-90, "2026-12-21"], [69.65, "2026-06-21"], [69.65, "2026-12-21"], [65, "2026-06-21"]] as const)("rejects absent solar events at %s° on %s", (lat, date) => {
    // The message is asserted so that a coordinate-validation error cannot mask the latitude case.
    expect(() => getDaylight(date, lat, 0)).toThrow(/solar event does not occur/);
  });

  it("returns all events at 60°N on the June solstice (solar-midnight altitude about -6.56°)", () => {
    const d = getDaylight("2026-06-21", 60, 0);
    for (const iso of [d.sunrise, d.sunset, d.civilDusk]) expect(Number.isNaN(Date.parse(iso))).toBe(false);
    expect(Date.parse(d.sunset)).toBeGreaterThan(Date.parse(d.sunrise));
    expect(Date.parse(d.civilDusk)).toBeGreaterThan(Date.parse(d.sunset));
  });
});

