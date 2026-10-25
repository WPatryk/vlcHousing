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
});
