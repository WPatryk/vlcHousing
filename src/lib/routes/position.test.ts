import { describe, expect, it } from "vitest";
import { composeRoute } from "./route_catalog";
import { checkinsForRoute, currentPosition, deriveCheckpoints, kmFromOdometer, snapToRoute } from "./position";

const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");

describe("route position", () => {
  it("places the A4 border at the researched 547.4 km from Warsaw", () => {
    const position = snapToRoute(route, 51.1997, 14.9591);
    expect(position.kmFromStart).toBeCloseTo(547.4, 1);
    expect(position.offRouteKm).toBeLessThan(1);
    expect(position.nearestNodeId).toBe("pl-de-zgorzelec-gorlitz");
    expect(position.status).toBe("on_route");
  });
  it("keeps central Paris outside the route corridor", () => {
    expect(snapToRoute(route, 48.8566, 2.3522).status).toBe("off_route");
  });
  it("has continuous road kilometres on both sides of the Dresden boundary", () => {
    for (const [lat, lng] of [[51.0772001, 13.6836001], [51.0772, 13.6836], [51.0771999, 13.6835999]]) {
      expect(snapToRoute(route, lat, lng).kmFromStart).toBeCloseTo(647.2, 2);
    }
  });
  it("scales uneven polyline edges to road distance", () => {
    const shortRoute = { ...route, nodes: route.nodes.slice(0, 2), segments: [{ ...route.segments[0], roadKm: 100, polyline: [[0, 0], [0, 1], [0, 4]] as [number, number][] }] };
    expect(snapToRoute(shortRoute, 0, 2).kmFromStart).toBeCloseTo(50, 6);
  });
  it("rejects invalid coordinates rather than guessing a position", () => {
    expect(() => snapToRoute(route, NaN, 14)).toThrow("Invalid coordinates");
    expect(() => snapToRoute(route, 91, 14)).toThrow("Invalid coordinates");
  });
  it("clamps the odometer to departure and destination", () => {
    expect(kmFromOdometer(10000, 9950, 2766.8)).toBe(0);
    expect(kmFromOdometer(10000, 10150, 2766.8)).toBe(150);
    expect(kmFromOdometer(10000, 14000, 2766.8)).toBe(2766.8);
    expect(() => kmFromOdometer(10000, NaN, 2766.8)).toThrow();
  });
  it("uses the latest instant rather than input order or text order", () => {
    expect(currentPosition([
      { source: "gps", at: "2026-11-03T09:00:00+02:00", kmFromStart: 10 },
      { source: "tap", at: "2026-11-03T07:30:00Z", kmFromStart: 20 },
    ])?.kmFromStart).toBe(20);
    expect(currentPosition([])).toBeUndefined();
  });
  it("prefers tap then odometer then GPS for equal instants", () => {
    const at = "2026-11-03T08:00:00Z";
    const gps = { source: "gps" as const, at, kmFromStart: 10 };
    const odometer = { source: "odometer" as const, at, kmFromStart: 20 };
    const tap = { source: "tap" as const, at: "2026-11-03T09:00:00+01:00", kmFromStart: 30 };
    expect(currentPosition([tap, gps, odometer])?.kmFromStart).toBe(30);
    expect(currentPosition([gps, odometer])?.kmFromStart).toBe(20);
  });
  it("derives passed checkpoints from the latest correction, without mutating history", () => {
    const checkpoints = deriveCheckpoints(route, [{ source: "tap", at: "2026-11-03T12:00:00Z", kmFromStart: 547.4 }]);
    expect(checkpoints.find(node => node.id === "pl-de-zgorzelec-gorlitz")?.isPassed).toBe(true);
    expect(checkpoints.find(node => node.id === "de-dresden")?.isPassed).toBe(false);
    expect(checkpoints.some(node => node.kind === "origin")).toBe(false);
    expect(deriveCheckpoints(route, []).some(node => node.isPassed)).toBe(false);
  });
});

describe("route-scoped check-ins", () => {
  const at = "2026-11-03T12:00:00Z";
  const stored = [
    { at, source: "tap" as const, kmFromStart: 100, routeId: "R1" },
    { at, source: "tap" as const, kmFromStart: 200, routeId: "R2" },
    { at, source: "tap" as const, kmFromStart: 300, routeId: null },
  ];
  it("keeps only the active route's check-ins and counts legacy rows without a route for it", () => {
    expect(checkinsForRoute(stored, "R1").map(item => item.kmFromStart)).toEqual([100, 300]);
    expect(checkinsForRoute(stored, "R2").map(item => item.kmFromStart)).toEqual([200, 300]);
    expect(checkinsForRoute(stored, "R3").map(item => item.kmFromStart)).toEqual([300]);
  });
});
