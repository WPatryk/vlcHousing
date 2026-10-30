import { describe, expect, it } from "vitest";
import { composeRoute } from "../routes/route_catalog";
import { planTrip } from "./trip_planner";
import { DEFAULT_TRIP_SETTINGS } from "./trip_settings";
import { calculateRouteCosts, estimateRouteBudget } from "./route_costs";
import type { RouteId } from "../routes/route_types";

function costs(id: RouteId, consumptionLPer100Km = 8.5) {
  const route = composeRoute(id, "PL_S8_A4", "hermsdorf");
  const plan = planTrip({ route, anchors: { arrivalAt: "2026-11-06T15:00:00+01:00", days: 4 }, limits: DEFAULT_TRIP_SETTINGS });
  return calculateRouteCosts({ route, plan, vehicle: { consumptionLPer100Km }, hotelNightRateEur: 100, fxPlnEur: 4.3945 });
}
describe("route costs", () => {
  it("keeps all researched French branch totals incomplete, never ranking them as quotes", () => {
    for (const id of ["R1", "R2", "R3"] as const) {
      const result = costs(id);
      expect(result.isComplete).toBe(false);
      expect(result.unverifiedCountries).toEqual(["FR"]);
      expect(result.tolls.totalEur).toBeNaN();
      expect(result.totalEur).toBeNaN();
      expect(result.knownTotalEur).toBeGreaterThan(300);
    }
  });
  it("scales segment fuel linearly", () => {
    expect(costs("R1", 17).fuel.totalEur).toBeCloseTo(costs("R1").fuel.totalEur * 2, 8);
  });
  it("charges the Swiss vignette only on R3", () => {
    expect(costs("R1").vignettes.totalEur).toBe(0);
    expect(costs("R2").vignettes.totalEur).toBe(0);
    expect(costs("R3").vignettes.totalEur).toBeCloseTo(40 / 0.9227, 2);
  });
  it("uses a locked night rate instead of the default, including zero", () => {
    const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
    const plan = planTrip({ route, anchors: { arrivalAt: "2026-11-06T15:00:00+01:00", days: 4 }, limits: DEFAULT_TRIP_SETTINGS });
    const result = calculateRouteCosts({ route, plan, vehicle: { consumptionLPer100Km: 8.5 }, hotelNightRateEur: 100, fxPlnEur: 4.3,
      lockedStays: [{ nightIndex: 1, nightRateEur: 70 }, { nightIndex: 2, nightRateEur: 0 }] });
    expect(result.hotels).toEqual({ nights: 3, totalEur: 170 });
  });
  it("labels a usable expense estimate by replacing the whole incomplete French toll subtotal", () => {
    const result = costs("R1");
    expect(estimateRouteBudget(result)).toEqual({ totalEur: result.fuel.totalEur + 300 + 92, isEstimate: true });
  });
});

it("pins per-country fuel and partial cost ordering from the saved catalog observation, without claiming full route ordering", () => {
  expect(costs("R1").fuel.byCountry.PL.km).toBeCloseTo(547.4, 1);
  expect(costs("R1").fuel.byCountry.PL.eur).toBeCloseTo(72.58765888972263, 8);
  expect(costs("R1").fuel.totalEur).toBeCloseTo(470.4585139837501, 8);
  expect(costs("R2").knownTotalEur).toBeCloseTo(820.67298234375, 8);
  expect(costs("R1").knownTotalEur).toBeCloseTo(863.0585139837501, 8);
  expect(costs("R3").knownTotalEur).toBeCloseTo(889.7511214514342, 8);
});
