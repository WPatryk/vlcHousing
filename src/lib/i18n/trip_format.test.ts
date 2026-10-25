import { describe, expect, it } from "vitest";
import { fillTemplate, formatClock, formatDuration, formatWallClock } from "./trip_format";

const copy = { durationHoursMinutes: "{hours} h {minutes} min", durationMinutes: "{minutes} min" };

describe("trip display formats", () => {
  it("fills every placeholder, including repeats", () => {
    expect(fillTemplate("{a} → {b} ({a})", { a: "x", b: 2 })).toBe("x → 2 (x)");
  });

  it("shows durations as hours and minutes, or minutes alone under an hour", () => {
    expect(formatDuration(125, copy)).toBe("2 h 5 min");
    expect(formatDuration(45, copy)).toBe("45 min");
    expect(formatDuration(120, copy)).toBe("2 h 0 min");
  });

  it("reads wall-clock time straight from an instant's own offset", () => {
    expect(formatClock("2026-11-06T15:00:00+01:00")).toBe("15:00");
    expect(formatWallClock("2026-11-06T15:00:00+01:00", "en")).toBe("Fri 6 Nov, 15:00");
    expect(formatWallClock("2026-11-06T15:00:00+01:00", "pl")).toBe("pt., 6 lis, 15:00");
  });
});
