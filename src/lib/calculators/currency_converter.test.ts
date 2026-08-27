import { describe, it, expect } from "vitest";
import {
  convertPlnToEur,
  convertEurToPln,
  calculatePolishB2BNetEarnings,
  calculateDualCurrencyRunway,
  calculateRequiredGrossPlnForRent,
  DEFAULT_EUR_PLN_RATE,
} from "./currency_converter";

describe("PLN to EUR Dual-Currency & Polish B2B Financial Simulator", () => {
  it("converts PLN to EUR and EUR to PLN with accurate precision", () => {
    expect(convertPlnToEur(4300, 4.30)).toBe(1000);
    expect(convertEurToPln(1000, 4.30)).toBe(4300);

    // Default rate
    expect(convertPlnToEur(8600)).toBeCloseTo(8600 / DEFAULT_EUR_PLN_RATE, 2);
  });

  it("calculates Polish B2B net monthly earnings in PLN and EUR (12% IT Ryczałt model)", () => {
    // Patryk's B2B contract: 25,000 PLN gross/mo, 12% IT Ryczałt, standard ZUS ~1600 PLN, health contribution ~700 PLN
    const b2bResult = calculatePolishB2BNetEarnings({
      grossMonthlyPln: 25000,
      ryczaltTaxRate: 0.12,
      zusSocialPln: 1600,
      healthContributionPln: 700,
      exchangeRate: 4.30,
    });

    expect(b2bResult.grossMonthlyPln).toBe(25000);
    expect(b2bResult.zusSocialPln).toBe(1600);
    expect(b2bResult.healthContributionPln).toBe(700);
    // Taxable base approx = gross - ZUS social (25000 - 1600 = 23400) * 12% = 2808
    expect(b2bResult.incomeTaxPln).toBe(2808);
    // Net = 25000 - 1600 - 700 - 2808 = 19892 PLN
    expect(b2bResult.netMonthlyPln).toBe(19892);
    // EUR net = 19892 / 4.30 = ~4626.05 EUR
    expect(b2bResult.netMonthlyEur).toBeCloseTo(4626.05, 2);
    expect(b2bResult.effectiveTaxRatePercentage).toBeCloseTo(20.43, 1);
  });

  it("evaluates dual-currency living runway against Valencia monthly burn rate", () => {
    // 9,000 EUR moving capital runway, 4,626 EUR/mo income, 2,350 EUR/mo Valencia cost
    const runway = calculateDualCurrencyRunway({
      totalRunwayEur: 9000,
      netMonthlyIncomeEur: 4626,
      valenciaMonthlyBurnEur: 2350,
      exchangeRate: 4.30,
    });

    expect(runway.totalRunwayEur).toBe(9000);
    expect(runway.totalRunwayPln).toBe(38700); // 9000 * 4.30
    expect(runway.monthlySavingsEur).toBe(2276); // 4626 - 2350
    expect(runway.monthlySavingsPln).toBeCloseTo(9786.8, 1);
    expect(runway.isCashflowPositive).toBe(true);
  });

  it("calculates reverse required Polish B2B gross invoice to pass 35% DTI for a Valencia rental", () => {
    // Target apartment rent: €1,200/mo.
    // Under 35% DTI Seguro de Impago rules, net income must be >= €1,200 / 0.35 = €3,428.57/mo.
    const reverse = calculateRequiredGrossPlnForRent({
      targetRentEur: 1200,
      dtiThreshold: 0.35,
      exchangeRate: 4.30,
      ryczaltTaxRate: 0.12,
      zusSocialPln: 1600,
      healthContributionPln: 700,
    });

    expect(reverse.targetRentEur).toBe(1200);
    expect(reverse.minRequiredNetEur).toBeCloseTo(3428.57, 2);
    expect(reverse.minRequiredNetPln).toBeCloseTo(14742.85, 1);
    expect(reverse.estimatedRequiredGrossPln).toBeGreaterThan(18000);
    expect(reverse.estimatedRequiredGrossPln).toBeLessThan(23000);
  });
});
