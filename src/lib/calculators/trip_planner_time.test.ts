import { describe, expect, it } from "vitest";
import { daysBetween, formatInstant, isRepresentable, localDate, localInstant, shiftDate, zoneOf } from "./trip_planner_time";

// Known facts: Europe/Warsaw is CEST (+02:00) until 2026-10-25 03:00 local, then CET (+01:00). Madrid, Paris and Berlin switch on the same UTC instant.
const WARSAW = zoneOf("PL");
const MADRID = zoneOf("ES");
const CEST_ENDS_UTC = Date.UTC(2026, 9, 25, 1, 0);

describe("trip planner time helpers", () => {
  it("maps each corridor country to its IANA zone", () => {
    expect([zoneOf("PL"), zoneOf("DE"), zoneOf("CH"), zoneOf("FR"), zoneOf("ES")])
      .toEqual(["Europe/Warsaw", "Europe/Berlin", "Europe/Zurich", "Europe/Paris", "Europe/Madrid"]);
  });

  it("formats an instant with the offset valid at that instant, on both sides of the DST change", () => {
    expect(formatInstant(CEST_ENDS_UTC - 60_000, WARSAW)).toBe("2026-10-25T02:59:00+02:00");
    expect(formatInstant(CEST_ENDS_UTC, WARSAW)).toBe("2026-10-25T02:00:00+01:00");
    expect(formatInstant(Date.parse("2026-11-06T14:00:00Z"), MADRID)).toBe("2026-11-06T15:00:00+01:00");
  });

  it("resolves a local wall-clock time to the right instant either side of the DST change", () => {
    expect(new Date(localInstant("2026-10-24", "07:00", WARSAW)).toISOString()).toBe("2026-10-24T05:00:00.000Z");
    expect(new Date(localInstant("2026-10-26", "07:00", WARSAW)).toISOString()).toBe("2026-10-26T06:00:00.000Z");
  });

  it("derives the local date, which differs from the UTC date late in the evening", () => {
    expect(localDate(Date.parse("2026-11-03T23:30:00Z"), MADRID)).toBe("2026-11-04");
    expect(localDate(Date.parse("2026-11-03T22:30:00Z"), MADRID)).toBe("2026-11-03");
  });

  it("shifts dates across month ends and counts calendar days", () => {
    expect(shiftDate("2026-10-31", 1)).toBe("2026-11-01");
    expect(shiftDate("2026-11-06", -3)).toBe("2026-11-03");
    expect(daysBetween("2026-11-03", "2026-11-06")).toBe(3);
    expect(daysBetween("2026-11-06", "2026-11-03")).toBe(-3);
  });
});

describe("four-digit years", () => {
  it("pads local dates and formatted instants for years before 1000", () => {
    expect(localDate(Date.parse("0100-01-03T12:00:00Z"), WARSAW)).toBe("0100-01-03");
    expect(formatInstant(Date.parse("0999-11-03T12:00:00Z"), WARSAW).startsWith("0999-11-03T")).toBe(true);
  });

  it("formats offsets as whole minutes where the zone had a local mean time with seconds, and parses back to the same instant", () => {
    const instant = Date.parse("0100-01-03T12:00:00Z");
    const text = formatInstant(instant, WARSAW);
    expect(text).toMatch(/[+-]\d\d:\d\d$/);
    expect(Date.parse(text)).toBe(instant);
  });
});

describe("local calendar offset margins", () => {
  it("uses year-safe offset arithmetic when local 0100 is UTC 0099", () => {
    expect(new Date(localInstant("0100-01-01", "00:30", WARSAW)).toISOString()).toBe("0099-12-31T23:06:00.000Z");
    expect(formatInstant(Date.parse("0099-12-31T23:06:00Z"), WARSAW)).toBe("0100-01-01T00:30:00+01:24");
  });
});


describe("local year limits", () => {
  it("permits the upper UTC margin only when the local year is still 9999", () => {
    const instant = Date.parse("+010000-01-01T00:30:00Z");
    expect(isRepresentable(instant, "Etc/GMT+1")).toBe(true);
    expect(isRepresentable(instant, WARSAW)).toBe(false);
    expect(isRepresentable(Date.parse("0099-12-31T20:00:00Z"), WARSAW)).toBe(false);
  });
});
