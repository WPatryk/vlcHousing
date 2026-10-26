import { describe, it, expect } from "vitest";
import {
  checkModelo06ExemptionEligibility,
} from "./driving_transit_costs";

describe("Warsaw to Valencia Driving Route & Legalization Calculator", () => {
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
