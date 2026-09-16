import { describe, it, expect } from "vitest";
import {
  convertPlnToEur,
  convertEurToPln,
  calculatePolishB2BNetEarnings,
  calculatePartnerEarnings,
  calculateHouseholdBudget,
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

  it("calculates individual partner earnings under both B2B Ryczałt and Flat Net regimes", () => {
    // Patryk: B2B Ryczałt in PLN
    const patryk = calculatePartnerEarnings({
      partner: "Patryk",
      regime: "b2b_ryczalt",
      currency: "PLN",
      grossAmount: 25000,
      ryczaltTaxRate: 0.12,
      zusSocialPln: 1600,
      healthContributionPln: 700,
    }, 4.30);

    expect(patryk.partner).toBe("Patryk");
    expect(patryk.regime).toBe("b2b_ryczalt");
    expect(patryk.netMonthlyPln).toBe(19892);
    expect(patryk.netMonthlyEur).toBeCloseTo(4626.05, 2);
    expect(patryk.incomeTaxPln).toBe(2808);

    // Marlena: Flat Net in EUR
    const marlena = calculatePartnerEarnings({
      partner: "Marlena",
      regime: "flat_net",
      currency: "EUR",
      netAmount: 1700,
    }, 4.30);

    expect(marlena.partner).toBe("Marlena");
    expect(marlena.regime).toBe("flat_net");
    expect(marlena.netMonthlyEur).toBe(1700);
    expect(marlena.netMonthlyPln).toBe(7310);
    expect(marlena.incomeTaxPln).toBe(0);
    expect(marlena.totalDeductionsPln).toBe(0);
  });

  it("calculates aggregated household budget, contribution split, multi-pot savings, and solvency margin", () => {
    const budget = calculateHouseholdBudget({
      patryk: {
        partner: "Patryk",
        regime: "b2b_ryczalt",
        currency: "PLN",
        grossAmount: 25000,
        ryczaltTaxRate: 0.12,
        zusSocialPln: 1600,
        healthContributionPln: 700,
      },
      marlena: {
        partner: "Marlena",
        regime: "flat_net",
        currency: "EUR",
        netAmount: 1700,
      },
      warsawRental: {
        grossRent: 3000,
        grossRentCurrency: "PLN",
        czynszAdminFee: 800,
        czynszAdminFeeCurrency: "PLN",
        ryczaltTaxRate: 0.085,
        includeInSolvency: true,
      },
      valenciaMonthlyBurnAmount: 2350,
      valenciaMonthlyBurnCurrency: "EUR",
      patrykReservesAmount: 6000,
      patrykReservesCurrency: "EUR",
      marlenaReservesAmount: 4000,
      marlenaReservesCurrency: "EUR",
      jointReservesAmount: 5000,
      jointReservesCurrency: "EUR",
      benchmarkRentEur: 1200,
      exchangeRate: 4.30,
    });

    // Patryk Net (~€4,626.05) + Marlena Net (€1,700) + Warsaw Net (~€452.33) = ~€6,778.38
    expect(budget.combinedNetMonthlyEur).toBeCloseTo(6778.38, 1);
    expect(budget.valenciaMonthlyBurnEur).toBe(2350);
    // Net surplus = 6778.38 - 2350 = 4428.38
    expect(budget.netMonthlySurplusEur).toBeCloseTo(4428.38, 1);
    expect(budget.isCashflowPositive).toBe(true);

    // Contribution split: Patryk 4626.05 / (4626.05 + 1700) = ~73.1%, Marlena ~26.9%
    expect(budget.patrykContributionPercent).toBeCloseTo(73.1, 1);
    expect(budget.marlenaContributionPercent).toBeCloseTo(26.9, 1);

    // Multi-pot savings: 6000 + 4000 + 5000 = 15000 EUR
    expect(budget.totalLiquidReservesEur).toBe(15000);
    // Runway coverage: 15000 / 2350 = 6.4 months
    expect(budget.monthsOfRunwayCoverage).toBeCloseTo(6.4, 1);

    // Solvency DTI check: 1200 / 6778.38 = ~17.7% (<35% ceiling)
    expect(budget.isSolvencyApproved).toBe(true);
    expect(budget.maxAffordableRent35Eur).toBeGreaterThan(2300);
    expect(budget.solvencySafetyMarginEur).toBeGreaterThan(1100);
  });

  it("evaluates dual-currency living runway against Valencia monthly burn rate", () => {
    const runway = calculateDualCurrencyRunway({
      totalRunwayEur: 9000,
      netMonthlyIncomeEur: 4626,
      valenciaMonthlyBurnEur: 2350,
      exchangeRate: 4.30,
    });

    expect(runway.totalRunwayEur).toBe(9000);
    expect(runway.totalRunwayPln).toBe(38700);
    expect(runway.monthlySavingsEur).toBe(2276);
    expect(runway.monthlySavingsPln).toBeCloseTo(9786.8, 1);
    expect(runway.isCashflowPositive).toBe(true);
  });

  it("calculates reverse required Polish B2B gross invoice to pass 35% DTI for a Valencia rental", () => {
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
