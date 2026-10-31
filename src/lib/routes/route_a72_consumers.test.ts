import { describe, expect, it } from "vitest";
import { composeRoute, kmFromStart } from "./route_catalog";
import type { EntryLegId, RouteId } from "./route_types";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "../calculators/trip_settings";
import { buildActivePlan } from "../calculators/trip_workspace";
import { compareRoute } from "../calculators/route_comparison";
import { buildTripDocuments } from "../export/trip_documents";
import { buildRouteMap } from "../maps/active_route_map";

// Original catalog totals minus the sourced 344.0 → 303.2 km connection replacement; A2 is unchanged.
const cases: [RouteId, EntryLegId, number][] = [
  ["R1", "PL_S8_A4", 2726], ["R1B", "PL_S8_A4", 2808.8],
  ["R2", "PL_S8_A4", 2851.7], ["R3", "PL_S8_A4", 2821.4],
  ["R1", "PL_A2", 2750.4], ["R1B", "PL_A2", 2833.2],
  ["R2", "PL_A2", 2876.1], ["R3", "PL_A2", 2845.8],
];

describe("one saved connection across the trip", () => {
  it.each(cases)("keeps %s / %s aligned at %s km", (activeRouteId, entryLeg, expectedKm) => {
    const settings = { ...DEFAULT_TRIP_SETTINGS, activeRouteId, entryLeg };
    const saved = computeSavedTrip(settings, []);
    const active = buildActivePlan({ settings, stays: [] });
    const comparison = compareRoute(settings, activeRouteId, { consumptionLPer100Km: 8 }, [], 4.3);
    const document = buildTripDocuments({ plan: { ...saved, id: 1, planVersion: 0, previousPlan: null, pinnedAnchors: saved.pinnedAnchors.join(","),
      speedCapKmh: saved.speedCapKmh ?? null, updatedAt: "2026-10-30T12:00:00Z", updatedBy: null }, stays: [] });
    for (const route of [active.route, comparison.route, document.route]) {
      expect(kmFromStart(route, "es-valencia")).toBe(expectedKm);
      expect(route.nodes.some(node => node.id === "de-hof")).toBe(entryLeg === "PL_S8_A4");
    }
    expect(active.plan.days.at(-1)?.blocks.at(-1)?.toKm).toBeCloseTo(expectedKm);
    expect(document.plan.days.at(-1)?.blocks.at(-1)?.toKm).toBeCloseTo(expectedKm);
    expect(Object.values(comparison.costs.fuel.byCountry).reduce((sum, country) => sum + country.liters, 0)).toBeCloseTo(expectedKm * 8 / 100);
    expect(comparison.costs.isComplete).toBe(false);
    expect(comparison.costs.tolls.byCountry.FR).toBeNaN();
    const map = buildRouteMap({ ...active, stays: [], position: { kmFromStart: 823.2, at: "2026-11-03T16:00:00Z" } });
    if (entryLeg === "PL_S8_A4") expect(map.position).toEqual([50.316266, 11.798505]);
    expect(map.coordinates.at(-1)?.[0]).toBeCloseTo(39.4692, 3);
    expect(map.coordinates.at(-1)?.[1]).toBeCloseTo(-0.3763, 3);
  });

  it.each(["a72", "hermsdorf"] as const)("uses unchanged recorded kilometres on their saved %s path", germanConnection => {
    const position = { kmFromStart: germanConnection === "hermsdorf" ? 991.2 : 950.4, at: "2026-11-04T07:00:00+01:00" };
    const active = buildActivePlan({ settings: { ...DEFAULT_TRIP_SETTINGS, germanConnection }, stays: [], position, now: position.at });
    expect(active.isFromPosition).toBe(true);
    expect(active.plan.days[0].startKm).toBe(germanConnection === "hermsdorf" ? 991.2 : 950.4);
    const coordinate = buildRouteMap({ ...active, stays: [], position }).position;
    expect(coordinate?.[0]).toBeCloseTo(49.3871, 3);
    expect(coordinate?.[1]).toBeCloseTo(11.1515, 3);
  });

  it.each(["R1", "R1B", "R2", "R3"])("keeps %s's A2 nodes, distances and geometry identical", routeId => {
    const original = composeRoute(routeId, "PL_A2", "hermsdorf");
    const updated = composeRoute(routeId, "PL_A2", "a72");
    expect(updated.nodes.map(node => node.id)).toContain("de-hermsdorfer-kreuz");
    expect(updated.nodes).toEqual(original.nodes);
    expect(updated.segments).toEqual(original.segments);
  });
});
