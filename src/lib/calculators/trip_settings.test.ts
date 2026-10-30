import { describe, expect, it } from "vitest";
import { LEGACY_TRIP_SETTINGS as DEFAULT_TRIP_SETTINGS } from "@/tests/fixtures/trip";
import { computeSavedTrip, getTripDeparture, getTripArrival, getNextTripAnchor } from "./trip_settings";

describe("saved trip anchors", () => {
  it("keeps the target arrival separate from the scheduled endpoint", () => {
    const result = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
    expect(result.departureAt).toBe("2026-11-03T07:00:00+01:00");
    expect(result.arrivalAt).toBe("2026-11-06T15:00:00+01:00");
    expect(result.scheduledArrivalAt).toBe("2026-11-06T14:22:00+01:00");
    expect(result.slackMinutes).toBe(38);
    expect(result.days).toBe(4);
    expect(getTripDeparture(result)).toBe("2026-11-03T07:00:00+01:00");
    expect(getTripArrival(result)).toBe("2026-11-06T15:00:00+01:00");
  });
  it("derives minimum days when departure and deadline are pinned", () => {
    const result = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T07:00:00+01:00", days: undefined, pinnedAnchors: ["departure", "arrival"] }, []);
    expect(result.days).toBe(4);
    expect(result.arrivalAt).toBe("2026-11-06T15:00:00+01:00");
  });
  it("switches the countdown at the departure instant", () => {
    const plan = { departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-06T15:00:00+01:00" };
    expect(getNextTripAnchor(plan, new Date("2026-11-03T05:59:59Z"))).toBe(plan.departureAt);
    expect(getNextTripAnchor(plan, new Date("2026-11-03T06:00:00Z"))).toBe(plan.arrivalAt);
  });
  it.each([["arrival"], ["arrival", "arrival"], ["departure", "arrival", "days"]])("rejects an invalid pin selection %j", (...pinnedAnchors) => {
    expect(() => computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, pinnedAnchors }, [])).toThrow();
  });
});
