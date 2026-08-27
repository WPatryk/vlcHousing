import { describe, it, expect } from "vitest";
import {
  calculateRentalCosts,
  checkTenantSolvency,
  calculateMoveInRunway,
  RentalCalculationInput,
} from "./valencia_rental_costs";

describe("Valencia Rental Cost & Legal Calculator (LAU / Ley 12/2023)", () => {
  it("calculates statutory deposit and 0€ agency fees for vivienda habitual", () => {
    const input: RentalCalculationInput = {
      monthlyRent: 1200,
      contractType: "habitual",
      requestedGuaranteeMonths: 2, // Landlord requests 2m
      utilitiesAltaNeeded: false,
    };

    const result = calculateRentalCosts(input);

    expect(result.monthlyRent).toBe(1200);
    expect(result.fianzaMonths).toBe(1.0);
    expect(result.fianzaAmount).toBe(1200); // 1 month legal fianza
    expect(result.additionalGuaranteeMonths).toBe(2.0);
    expect(result.additionalGuaranteeAmount).toBe(2400);
    expect(result.totalDeposit).toBe(3600); // Max 3m total (1m fianza + 2m garantia)
    expect(result.agencyFee).toBe(0.0); // 0€ by Ley 12/2023
    expect(result.isAgencyFeeLegal).toBe(true);
  });

  it("enforces LAU Art. 36.5 cap of max 2 months for garantía adicional on vivienda habitual", () => {
    const input: RentalCalculationInput = {
      monthlyRent: 1000,
      contractType: "habitual",
      requestedGuaranteeMonths: 4, // Landlord illegally demands 4m garantia
    };

    const result = calculateRentalCosts(input);

    expect(result.fianzaMonths).toBe(1.0);
    expect(result.fianzaAmount).toBe(1000);
    expect(result.additionalGuaranteeMonths).toBe(2.0); // Capped at 2.0
    expect(result.additionalGuaranteeAmount).toBe(2000);
    expect(result.guaranteeCappedWarning).toBe(true);
    expect(result.totalDeposit).toBe(3000);
  });

  it("allows 2 months fianza and agency fees with 21% IVA on seasonal (temporal) contracts", () => {
    const input: RentalCalculationInput = {
      monthlyRent: 1500,
      contractType: "temporal",
      requestedGuaranteeMonths: 1,
    };

    const result = calculateRentalCosts(input);

    expect(result.fianzaMonths).toBe(2.0); // 2 months for seasonal
    expect(result.fianzaAmount).toBe(3000);
    expect(result.additionalGuaranteeMonths).toBe(1.0);
    expect(result.additionalGuaranteeAmount).toBe(1500);
    expect(result.agencyFee).toBe(1815); // 1500 + 21% IVA = 1815
  });

  it("evaluates tenant solvency under Spanish Seguro de Impago rules (35% DTI)", () => {
    // Patryk & Marlena combined net salary: €4,200/mo, target rent €1,200/mo
    const solvency = checkTenantSolvency({
      monthlyRent: 1200,
      netMonthlyIncome: 4200,
      existingMonthlyDebts: 0,
      dtiThreshold: 0.35,
    });

    expect(solvency.isSolvent).toBe(true);
    expect(solvency.dtiRatio).toBeCloseTo(0.2857, 3); // 28.6%
    expect(solvency.dtiPercentage).toBe(28.6);
    expect(solvency.maxAllowedRent).toBe(1470); // 4200 * 0.35
    expect(solvency.minRequiredIncome).toBeCloseTo(3428.57, 2); // 1200 / 0.35
  });

  it("flags insolvent profiles when rent exceeds 35% DTI ratio", () => {
    const solvency = checkTenantSolvency({
      monthlyRent: 1600,
      netMonthlyIncome: 3500,
      existingMonthlyDebts: 200, // Adjusted income = 3300
      dtiThreshold: 0.35,
    });

    expect(solvency.isSolvent).toBe(false);
    expect(solvency.dtiPercentage).toBe(48.5); // 1600 / 3300 = 48.5%
    expect(solvency.maxAllowedRent).toBe(1155); // 3300 * 0.35
  });

  it("calculates total move-in capital runway required", () => {
    const runway = calculateMoveInRunway({
      monthlyRent: 1200,
      contractType: "habitual",
      requestedGuaranteeMonths: 2,
      utilitiesActivationEstimate: 200,
      contingencyBuffer: 500,
    });

    // 1200 (first month) + 1200 (fianza) + 2400 (garantia) + 0 (agency) + 200 (utilities) + 500 (buffer) = 5500
    expect(runway.firstMonthRent).toBe(1200);
    expect(runway.totalSecurityDeposit).toBe(3600);
    expect(runway.agencyFee).toBe(0);
    expect(runway.utilitiesActivation).toBe(200);
    expect(runway.contingencyBuffer).toBe(500);
    expect(runway.totalMoveInCashRequired).toBe(5500);
  });
});
