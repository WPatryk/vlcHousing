import { describe, expect, it } from "vitest";
import { stampCheckinRoute } from "./checkin_route";

const plan = { activeRouteId: "R1", entryLeg: "PL_S8_A4", germanConnection: "hermsdorf" as const };
const tap = { source: "tap" as const, nodeId: "de-dresden", kmFromStart: 647.2, at: "2026-11-03T15:00:00Z" };

describe("stampCheckinRoute", () => {
  it("stamps a payload without a route with the route active on the server", () => {
    expect(stampCheckinRoute(tap, plan)).toBe("R1");
  });
  it("keeps the route captured at tap time even after the active route changed", () => {
    expect(stampCheckinRoute({ ...tap, routeId: "R2" }, { ...plan, activeRouteId: "R3" })).toBe("R2");
  });
  it("rejects a route that is not in the catalog", () => {
    expect(() => stampCheckinRoute({ ...tap, routeId: "R9" }, plan)).toThrow("Unknown route");
  });
  it("validates kilometres against the stamped route, not the active one", () => {
    expect(() => stampCheckinRoute({ ...tap, nodeId: "de-dresden", kmFromStart: 1, routeId: "R2" }, plan)).toThrow("do not match");
    expect(() => stampCheckinRoute({ source: "odometer", odometerKm: 1, kmFromStart: 99999, at: tap.at }, plan)).toThrow("beyond the active route");
  });
});
