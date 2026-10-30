import { describe, expect, it } from "vitest";
import { assertRouteWrite } from "./trip_validation";
import { stampCheckinRoute } from "./checkin_route";

const write = { storedRouteId: "R1", requestedRouteId: "R1", expectedRouteId: "R1",
  storedEntryLeg: "PL_S8_A4", requestedEntryLeg: "PL_S8_A4", expectedEntryLeg: "PL_S8_A4",
  storedConnection: "hermsdorf", requestedConnection: "a72", expectedConnection: "hermsdorf",
  hasProgress: false, hasAnyProgress: false, hasSavedStays: false, isConfirmed: false };

describe("saved German connection", () => {
  it("allows the shorter path before progress or saved stops exist", () => {
    expect(() => assertRouteWrite(write)).not.toThrow();
  });
  it.each([{ hasAnyProgress: true }, { hasSavedStays: true }])("keeps the original path when trip records depend on it: %j", records => {
    expect(() => assertRouteWrite({ ...write, ...records })).toThrow("German connection cannot change");
  });
  it("rejects an outdated connection even when route and entry still match", () => {
    expect(() => assertRouteWrite({ ...write, storedConnection: "a72" })).toThrow("Reload");
  });
  it.each([
    { source: "tap" as const, nodeId: "de-nuernberg", kmFromStart: 991.2 },
    { source: "gps" as const, lat: 49.3871, lng: 11.1515, accuracyM: 20, kmFromStart: 991.2 },
    { source: "odometer" as const, odometerKm: 10000, kmFromStart: 991.2 },
  ])("retains an older %s payload's meaning instead of stamping it as A72", payload => {
    const checkin = { ...payload, at: "2026-11-03T16:00:00Z" };
    expect(stampCheckinRoute(checkin, { activeRouteId: "R1", entryLeg: "PL_S8_A4", germanConnection: "hermsdorf" })).toBe("R1");
    expect(() => stampCheckinRoute(checkin, { activeRouteId: "R1", entryLeg: "PL_S8_A4", germanConnection: "a72" })).toThrow("Reload");
  });
});
