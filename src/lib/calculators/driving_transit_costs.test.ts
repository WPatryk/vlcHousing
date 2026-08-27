import { describe, it, expect } from "vitest";
import {
  calculateRouteACosts,
  checkModelo06ExemptionEligibility,
} from "./driving_transit_costs";

describe("Warsaw to Valencia Driving Route & Legalization Calculator", () => {
  it("calculates accurate Route A fuel, toll, and hotel transit runway", () => {
    const result = calculateRouteACosts({
      fuelConsumptionLPer100Km: 7.5,
      fuelPricePerLiter: 1.72,
      hotelNights: 3,
      avgHotelNightCost: 100,
    });

    expect(result.totalDistanceKm).toBe(2650);
    expect(result.litersRequired).toBe(198.75);
    expect(result.fuelCostEur).toBeCloseTo(341.85, 2);
    expect(result.polishTollsEur).toBe(32);
    expect(result.germanTollsEur).toBe(0);
    expect(result.frenchTollsEur).toBe(92);
    expect(result.spanishTollsEur).toBe(0); // AP-7 is toll-free
    expect(result.totalTollsEur).toBe(124);
    expect(result.hotelCostEur).toBe(300);
    expect(result.totalTransitCostEur).toBeCloseTo(779.85, 2);
  });

  it("validates DGT Modelo 06 100% matriculation tax exemption eligibility", () => {
    // Patryk moving from Poland after 24 months residence, owned car for 12 months, applying 10 days after padrón
    const eligibility = checkModelo06ExemptionEligibility({
      priorForeignResidenceMonths: 24,
      vehicleOwnershipMonths: 12,
      daysSinceEmpadronamiento: 10,
    });

    expect(eligibility.isEligible).toBe(true);
    expect(eligibility.taxExemptionPercentage).toBe(100);
    expect(eligibility.officialFeeDgtTasa).toBe(99.77);
  });

  it("flags ineligibility when vehicle ownership is under 6 months", () => {
    const eligibility = checkModelo06ExemptionEligibility({
      priorForeignResidenceMonths: 24,
      vehicleOwnershipMonths: 4, // Under 6 months
      daysSinceEmpadronamiento: 10,
    });

    expect(eligibility.isEligible).toBe(false);
    expect(eligibility.reasons).toContain("Vehicle must have been owned for at least 6 months prior to moving to Spain.");
  });
});
