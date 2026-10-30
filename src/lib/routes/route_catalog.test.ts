import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { composeRoute, kmFromStart } from "./route_catalog";
import { RouteCatalogError, type EntryLegId, type RouteId } from "./route_types";

// Independent sparse-waypoint OSRM/Valhalla checks, recorded in the research report.
const totals: [RouteId, EntryLegId, number][] = [
  ["R1", "PL_S8_A4", 2740.8], ["R1", "PL_A2", 2753.2],
  ["R1B", "PL_S8_A4", 2821.9], ["R1B", "PL_A2", 2834.3],
  ["R2", "PL_S8_A4", 2842.8], ["R2", "PL_A2", 2855.2],
  ["R3", "PL_S8_A4", 2834.5], ["R3", "PL_A2", 2846.9],
];
const DISTANCE_TOLERANCE = 0.03;
const ENDPOINT_TOLERANCE_DEGREES = 0.001;
const MAX_POLYLINE_GAP_KM = 50;
const KM_PER_DEGREE = 111.32;

describe("offline route catalog", () => {
  it.each(totals)("keeps original %s with %s as a continuous recovery corridor near %s km", (id, leg, expectedKm) => {
    const route = composeRoute(id, leg, "hermsdorf");
    expect(route.nodes[0].id).toBe("pl-warszawa");
    expect(route.nodes.at(-1)?.id).toBe("es-valencia");
    expect(route.nodes.filter(n => n.id === "de-hermsdorfer-kreuz")).toHaveLength(1);
    expect(route.nodes.some(n => n.id === "de-nuernberg")).toBe(true);
    expect(route.segments).toHaveLength(route.nodes.length - 1);
    let previousKm = 0;
    route.segments.forEach((segment, index) => {
      const from = route.nodes[index];
      const to = route.nodes[index + 1];
      expect(segment.fromNodeId).toBe(from.id);
      expect(segment.toNodeId).toBe(to.id);
      expect(segment.roadKm).toBeGreaterThan(0);
      const nextKm = kmFromStart(route, to.id);
      expect(nextKm).toBeGreaterThan(previousKm);
      previousKm = nextKm;
      const first = segment.polyline[0];
      const last = segment.polyline.at(-1)!;
      expect(Math.abs(first[0] - from.lat)).toBeLessThan(ENDPOINT_TOLERANCE_DEGREES);
      expect(Math.abs(first[1] - from.lng)).toBeLessThan(ENDPOINT_TOLERANCE_DEGREES);
      expect(Math.abs(last[0] - to.lat)).toBeLessThan(ENDPOINT_TOLERANCE_DEGREES);
      expect(Math.abs(last[1] - to.lng)).toBeLessThan(ENDPOINT_TOLERANCE_DEGREES);
      segment.polyline.slice(1).forEach((point, i) => {
        const prior = segment.polyline[i];
        const upperBoundKm = Math.hypot(point[0] - prior[0], point[1] - prior[1]) * KM_PER_DEGREE;
        expect(upperBoundKm).toBeLessThan(MAX_POLYLINE_GAP_KM);
      });
    });
    expect(kmFromStart(route, "pl-warszawa")).toBe(0);
    expect(previousKm).toBeGreaterThanOrEqual(expectedKm * (1 - DISTANCE_TOLERANCE));
    expect(previousKm).toBeLessThanOrEqual(expectedKm * (1 + DISTANCE_TOLERANCE));
  });

  it.each(totals)("retains provenance for every priced and seasonal fact on %s / %s", (id, leg) => {
    const route = composeRoute(id, leg);
    const facts = [...route.vignettes, ...route.segments.flatMap(s => [...s.tolls, ...s.seasonalRules])];
    expect(facts.length).toBeGreaterThan(0);
    facts.forEach(fact => {
      expect(fact.sourceUrl).toMatch(/^https:\/\//);
      expect(fact.confidence).toMatch(/^(verified|likely|unverified)$/);
      if ("verifiedAt" in fact) expect(fact.verifiedAt).toMatch(/^2026-\d{2}-\d{2}$/);
    });
  });

  it("rejects an unknown route, entry leg, and distance node with typed errors", () => {
    expect(() => composeRoute("invalid", "PL_S8_A4")).toThrow(RouteCatalogError);
    expect(() => composeRoute("R1", "invalid")).toThrow(RouteCatalogError);
    expect(() => kmFromStart(composeRoute("R1", "PL_S8_A4"), "invalid")).toThrow(RouteCatalogError);
  });

  it("derives distance from segment distances when a caller supplies a changed route", () => {
    const route = composeRoute("R1", "PL_S8_A4");
    const changed = { ...route, segments: route.segments.map(s => ({ ...s, roadKm: 10 })) };
    expect(kmFromStart(changed, changed.nodes[2].id)).toBe(20);
  });

  it("retains the sourced Polish entry prices and November Swiss and Millau charges", () => {
    const polishCharges = (leg: EntryLegId) => composeRoute("R1", leg).segments
      .flatMap(s => s.tolls).filter(t => t.currencyOriginal === "PLN")
      .reduce((sum, t) => sum + (t.amountOriginal ?? 0), 0);
    expect(polishCharges("PL_A2")).toBe(141);
    expect(polishCharges("PL_S8_A4")).toBe(0);
    const millau = composeRoute("R2", "PL_S8_A4").segments.flatMap(s => s.tolls).find(t => t.operator === "Eiffage CEVM");
    expect(millau?.amountEur).toBe(11.3);
    const vignette = composeRoute("R3", "PL_S8_A4").vignettes[0];
    expect(vignette.priceOriginal).toBe(40);
    expect(vignette.currencyOriginal).toBe("CHF");
    expect(vignette.validity).toBe("2025-12-01/2027-01-31");
  });

  it("distinguishes quoted French fees from unknown prices without claiming free travel", () => {
    const r1 = composeRoute("R1", "PL_S8_A4").segments.flatMap(s => s.tolls);
    expect(r1.find(t => t.label.includes("Fontaine"))?.amountEur).toBe(3.1);
    expect(r1.find(t => t.label.includes("La Boisse"))?.amountEur).toBe(34);
    expect(r1.find(t => t.label.includes("Spanish frontier"))?.amountEur).toBe(55.5);
    const a79 = composeRoute("R2", "PL_S8_A4").segments.flatMap(s => s.tolls).find(t => t.operator === "ALIAE");
    expect(a79?.amountEur).toBeNaN();
    expect(a79?.confidence).toBe("unverified");
    expect(a79?.notes).toContain("Unknown");
  });

  it("keeps German tyre obligations separate from French carried-equipment alternatives", () => {
    const germanRules = composeRoute("R1", "PL_S8_A4").segments.flatMap(s => s.seasonalRules).filter(r => r.country === "DE");
    expect(germanRules.length).toBeGreaterThan(0);
    germanRules.forEach(rule => {
      expect(rule.kind).toBe("weather_triggered");
      expect(rule.satisfiedBy).toEqual(["3PMSF_TYRES"]);
    });
    const frenchRule = composeRoute("R3", "PL_A2").segments.flatMap(s => s.seasonalRules).find(r => r.id === "fr-a40-haute-savoie-ain");
    expect(frenchRule?.kind).toBe("dated_zone");
    expect(frenchRule?.activeFrom).toBe("11-01");
    expect(frenchRule?.activeTo).toBe("03-31");
    expect(frenchRule?.satisfiedBy).toEqual(["3PMSF_TYRES", "CHAINS_OR_SOCKS_CARRIED"]);
  });

  it.each(totals)("provides overnight towns at most about 250 km apart on %s / %s", (id, leg) => {
    const route = composeRoute(id, leg);
    const MAX_OVERNIGHT_GAP_KM = 260;
    const stopKm = route.nodes.filter(n => n.overnight || n.kind === "origin" || n.kind === "destination")
      .map(n => kmFromStart(route, n.id));
    stopKm.slice(1).forEach((km, index) => expect(km - stopKm[index]).toBeLessThanOrEqual(MAX_OVERNIGHT_GAP_KM));
  });

  it("contains no reads of legacy distance constants in source modules", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
      const path = resolve(dir, entry.name);
      return entry.isDirectory() ? walk(path) : [path];
    });
    const legacyName = /ROUTE_A_(?:TOTAL_KM|DISTANCE_KM|DEFAULT_TOTAL_KM)/;
    const offenders = walk(resolve("src")).filter(path => /\.[jt]sx?$/.test(path) && !path.endsWith(".test.ts"))
      .filter(path => legacyName.test(readFileSync(path, "utf8").replace(/\/\*\* @deprecated[^]*?\*\/\s*export[^;]+;/g, "")));
    expect(offenders).toEqual([]);
  });
});
