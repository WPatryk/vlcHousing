import { describe, expect, it } from "vitest";
import { composeRoute } from "../routes/route_catalog";
import { buildActivePlan } from "../calculators/trip_workspace";
import { DEFAULT_TRIP_SETTINGS } from "../calculators/trip_settings";
import { buildRouteMap } from "./active_route_map";

describe("active route map", () => {
  it.each(["R1", "R1B", "R2", "R3"] as const)("uses the composed %s geometry for both Polish entries", (routeId) => {
    for (const entryLeg of ["PL_S8_A4", "PL_A2"] as const) {
      const { route, plan } = buildActivePlan({ settings: { ...DEFAULT_TRIP_SETTINGS, activeRouteId: routeId, entryLeg }, stays: [] });
      const map = buildRouteMap({ route, plan, stays: [] });
      expect(map.coordinates).toEqual(route.segments.flatMap(segment => segment.polyline));
      expect(map.markers.some(marker => marker.id === (entryLeg === "PL_A2" ? "pl-de-swiecko-frankfurt-oder" : "pl-de-zgorzelec-gorlitz"))).toBe(true);
      expect(map.position).toBeUndefined();
      expect(map.markers.filter(marker => marker.state === "suggested")).toHaveLength(3);
    }
  });

  it("places a recorded start at Warsaw without inventing a check-in", () => {
    const route = composeRoute("R3", "PL_A2");
    const { plan } = buildActivePlan({ settings: { ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R3", entryLeg: "PL_A2" }, stays: [] });
    const map = buildRouteMap({ route, plan, stays: [], position: { kmFromStart: 0, at: "2026-11-03T07:00:00+01:00" } });
    expect(map.position).toEqual(route.segments[0].polyline[0]);
    expect(map.markers.some(marker => marker.id === "de-ch-basel-weil")).toBe(true);
  });

  it("keeps whole-trip night numbers when the remaining plan starts after day one", () => {
    const { route, plan } = buildActivePlan({ settings: DEFAULT_TRIP_SETTINGS, stays: [] });
    const map = buildRouteMap({ route, plan: { ...plan, days: plan.days.slice(1) }, stays: [{
      nightIndex: 3, nodeId: "fr-beziers", status: "locked", hotelName: null, address: null, phone: null, bookingUrl: null, bookingRef: null,
      nightRateEur: null, parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null, updatedBy: "Patryk", updatedAt: "2026-10-26T10:00:00Z",
    }] });
    expect(map.markers.find(marker => marker.id === "fr-beziers")).toMatchObject({ night: 3, state: "locked" });
  });
});
