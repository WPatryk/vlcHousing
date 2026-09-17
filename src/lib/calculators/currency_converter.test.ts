import { describe, it, expect } from "vitest";
import {
  convertPlnToEur,
  convertEurToPln,
  calculatePolishB2BNetEarnings,
  calculatePartnerEarnings,
  calculateHouseholdBudget,
  calculateDualCurrencyRunway,
  calculateRequiredGrossPlnForRent,
  calculateRyczaltHealthContribution,
  getZusAmountForType,
  STATUTORY_ZUS_RATES,
  DEFAULT_EUR_PLN_RATE,
} from "./currency_converter";

describe("PLN to EUR Dual-Currency & Multi-Regime Polish B2B Financial Simulator", () => {
  it("converts PLN to EUR and EUR to PLN with accurate precision", () => {
    expect(convertPlnToEur(4300, 4.30)).toBe(1000);
    expect(convertEurToPln(1000, 4.30)).toBe(4300);

    // Default rate
    expect(convertPlnToEur(8600)).toBeCloseTo(8600 / DEFAULT_EUR_PLN_RATE, 2);
  });

  describe("Ryczałt (Lump-sum Revenue Tax) Model", () => {
    it("calculates Polish B2B net monthly earnings with explicit health contribution (12% IT Ryczałt)", () => {
      // Patryk's B2B contract: 25,000 PLN gross/mo, 12% IT Ryczałt, standard ZUS 1600 PLN, health contribution 700 PLN
      const b2bResult = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 25000,
        regime: "b2b_ryczalt",
        ryczaltTaxRate: 0.12,
        zusSocialPln: 1600,
        healthContributionPln: 700,
        exchangeRate: 4.30,
      });

      expect(b2bResult.grossMonthlyPln).toBe(25000);
      expect(b2bResult.zusSocialPln).toBe(1600);
      expect(b2bResult.healthContributionPln).toBe(700);
      // Taxable base = gross - ZUS social (25000 - 1600 = 23400) * 12% = 2808
      expect(b2bResult.incomeTaxPln).toBe(2808);
      // Net = 25000 - 1600 - 700 - 2808 = 19892 PLN
      expect(b2bResult.netMonthlyPln).toBe(19892);
      // EUR net = 19892 / 4.30 = ~4626.05 EUR
      expect(b2bResult.netMonthlyEur).toBeCloseTo(4626.05, 2);
      expect(b2bResult.effectiveTaxRatePercentage).toBeCloseTo(20.43, 1);
    });

    it("uses statutory tiered health contribution when health contribution is not provided", () => {
      // Tier 1: <= 60k PLN/yr (e.g. 4000 PLN/mo -> 48k/yr) -> 460 PLN
      expect(calculateRyczaltHealthContribution(48000)).toBe(460);
      const tier1 = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 4000,
        regime: "b2b_ryczalt",
        ryczaltTaxRate: 0.085,
        zusSocialPln: 430, // Mały ZUS
      });
      expect(tier1.healthContributionPln).toBe(460);

      // Tier 2: 60k - 300k PLN/yr (e.g. 20000 PLN/mo -> 240k/yr) -> 770 PLN
      expect(calculateRyczaltHealthContribution(240000)).toBe(770);
      const tier2 = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 20000,
        regime: "b2b_ryczalt",
        ryczaltTaxRate: 0.12,
        zusSocialPln: 1600,
      });
      expect(tier2.healthContributionPln).toBe(770);

      // Tier 3: > 300k PLN/yr (e.g. 30000 PLN/mo -> 360k/yr) -> 1380 PLN
      expect(calculateRyczaltHealthContribution(360000)).toBe(1380);
      const tier3 = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 30000,
        regime: "b2b_ryczalt",
        ryczaltTaxRate: 0.14,
        zusSocialPln: 1600,
      });
      expect(tier3.healthContributionPln).toBe(1380);
    });

    it("supports selectable Ryczałt rates (8.5%, 12%, 14%, 15%, 17%)", () => {
      const rates = [0.085, 0.12, 0.14, 0.15, 0.17];
      for (const rate of rates) {
        const res = calculatePolishB2BNetEarnings({
          grossMonthlyPln: 20000,
          regime: "b2b_ryczalt",
          ryczaltTaxRate: rate,
          zusSocialPln: 1600,
          healthContributionPln: 770,
        });
        const expectedTax = Math.round((20000 - 1600) * rate);
        expect(res.incomeTaxPln).toBe(expectedTax);
        expect(res.netMonthlyPln).toBe(20000 - 1600 - 770 - expectedTax);
      }
    });
  });

  describe("Linear Tax (Podatek Liniowy 19%) Model", () => {
    it("calculates Linear 19% tax with deductible business costs and 4.9% health contribution", () => {
      // Revenue 25,000 PLN, Deductible Costs 3,000 PLN, ZUS Social 1,600 PLN
      // Income before tax = 25000 - 3000 - 1600 = 20400 PLN
      // Tax = 20400 * 0.19 = 3876 PLN
      // Health = 20400 * 0.049 = 999.6 -> 1000 PLN (above 430 PLN min floor)
      // Deductions = 3000 costs + 1600 ZUS + 1000 health + 3876 tax = 9476 PLN
      // Net = 25000 - 9476 = 15524 PLN
      const result = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 25000,
        regime: "b2b_linear",
        deductibleCostsPln: 3000,
        zusSocialPln: 1600,
        exchangeRate: 4.30,
      });

      expect(result.regime).toBe("b2b_linear");
      expect(result.taxableBasePln).toBe(20400);
      expect(result.incomeTaxPln).toBe(3876);
      expect(result.healthContributionPln).toBe(1000);
      expect(result.totalDeductionsPln).toBe(9476);
      expect(result.netMonthlyPln).toBe(15524);
      expect(result.netMonthlyEur).toBeCloseTo(15524 / 4.30, 2);
    });

    it("enforces statutory 430 PLN minimum health floor when 4.9% is below floor", () => {
      // Revenue 5000 PLN, Costs 2000 PLN, ZUS Social 1600 PLN
      // Income before tax = 5000 - 2000 - 1600 = 1400 PLN
      // 4.9% of 1400 = 68.6 PLN -> min floor 430 PLN applied
      const result = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 5000,
        regime: "b2b_linear",
        deductibleCostsPln: 2000,
        zusSocialPln: 1600,
      });

      expect(result.healthContributionPln).toBe(430);
      expect(result.incomeTaxPln).toBe(Math.round(1400 * 0.19)); // 266 PLN
    });
  });

  describe("Tax Scale (Skala Podatkowa 12% / 32%) Model", () => {
    it("calculates 12% rate under 10,000 PLN/mo threshold minus 300 PLN tax-reducing amount", () => {
      // Revenue 10,000 PLN, Costs 1,000 PLN, ZUS Social 1,600 PLN
      // Taxable base = 10000 - 1000 - 1600 = 7400 PLN
      // Tax = 7400 * 0.12 - 300 = 888 - 300 = 588 PLN
      // Health = 9% of 7400 = 666 PLN
      // Deductions = 1000 costs + 1600 ZUS + 666 health + 588 tax = 3854 PLN
      // Net = 10000 - 3854 = 6146 PLN
      const result = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 10000,
        regime: "b2b_scale",
        deductibleCostsPln: 1000,
        zusSocialPln: 1600,
      });

      expect(result.regime).toBe("b2b_scale");
      expect(result.taxableBasePln).toBe(7400);
      expect(result.incomeTaxPln).toBe(588);
      expect(result.healthContributionPln).toBe(666);
      expect(result.netMonthlyPln).toBe(6146);
    });

    it("calculates 32% progressive surplus on taxable income above 10,000 PLN/month", () => {
      // Revenue 20,000 PLN, Costs 2,000 PLN, ZUS Social 1,600 PLN
      // Taxable base = 20000 - 2000 - 1600 = 16400 PLN
      // Base up to 10k: 10000 * 0.12 - 300 = 900 PLN
      // Surplus above 10k: (16400 - 10000) * 0.32 = 6400 * 0.32 = 2048 PLN
      // Total Tax = 900 + 2048 = 2948 PLN
      // Health = 9% of 16400 = 1476 PLN
      // Deductions = 2000 costs + 1600 ZUS + 1476 health + 2948 tax = 8024 PLN
      // Net = 20000 - 8024 = 11976 PLN
      const result = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 20000,
        regime: "b2b_scale",
        deductibleCostsPln: 2000,
        zusSocialPln: 1600,
      });

      expect(result.taxableBasePln).toBe(16400);
      expect(result.incomeTaxPln).toBe(2948);
      expect(result.healthContributionPln).toBe(1476);
      expect(result.netMonthlyPln).toBe(11976);
    });

    it("enforces statutory 430 PLN health floor under scale regime when 9% is below floor", () => {
      const result = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 4000,
        regime: "b2b_scale",
        deductibleCostsPln: 1000,
        zusSocialPln: 1600,
      });

      // Taxable base = 1400. 9% of 1400 = 126 PLN -> Floor is 430 PLN
      expect(result.healthContributionPln).toBe(430);
    });
  });

  describe("ZUS Contribution Options", () => {
    it("provides standard rates for all ZUS options", () => {
      expect(STATUTORY_ZUS_RATES.standard).toBe(1600);
      expect(STATUTORY_ZUS_RATES.maly_zus).toBe(430);
      expect(STATUTORY_ZUS_RATES.ulga_na_start).toBe(0);

      expect(getZusAmountForType("standard")).toBe(1600);
      expect(getZusAmountForType("maly_zus")).toBe(430);
      expect(getZusAmountForType("ulga_na_start")).toBe(0);
      expect(getZusAmountForType("custom", 1250)).toBe(1250);
    });

    it("integrates Ulga na start (0 zł ZUS social)", () => {
      const result = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 10000,
        regime: "b2b_ryczalt",
        ryczaltTaxRate: 0.12,
        zusSocialPln: 0,
        healthContributionPln: 460,
      });

      expect(result.zusSocialPln).toBe(0);
      expect(result.taxableBasePln).toBe(10000);
      expect(result.incomeTaxPln).toBe(1200);
      expect(result.netMonthlyPln).toBe(10000 - 460 - 1200);
    });
  });

  describe("Boundary & Edge Cases", () => {
    it("handles zero revenue gracefully without negative results or division by zero", () => {
      const result = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 0,
        regime: "b2b_linear",
        deductibleCostsPln: 1000,
        zusSocialPln: 1600,
      });

      expect(result.grossMonthlyPln).toBe(0);
      expect(result.taxableBasePln).toBe(0);
      expect(result.incomeTaxPln).toBe(0);
      expect(result.netMonthlyPln).toBe(0);
      expect(result.netMonthlyEur).toBe(0);
      expect(result.effectiveTaxRatePercentage).toBe(0);
    });

    it("handles zero tax floor when deductible costs exceed revenue", () => {
      const result = calculatePolishB2BNetEarnings({
        grossMonthlyPln: 5000,
        regime: "b2b_scale",
        deductibleCostsPln: 8000,
        zusSocialPln: 1600,
      });

      expect(result.taxableBasePln).toBe(0);
      expect(result.incomeTaxPln).toBe(0);
      expect(result.netMonthlyPln).toBe(0);
    });
  });

  describe("calculatePartnerEarnings & calculateHouseholdBudget", () => {
    it("calculates partner earnings for B2B linear and scale regimes", () => {
      const patrykLinear = calculatePartnerEarnings({
        partner: "Patryk",
        regime: "b2b_linear",
        currency: "PLN",
        grossAmount: 25000,
        deductibleCostsPln: 2000,
        zusSocialPln: 1600,
      }, 4.30);

      expect(patrykLinear.partner).toBe("Patryk");
      expect(patrykLinear.regime).toBe("b2b_linear");
      expect(patrykLinear.deductibleCostsPln).toBe(2000);
      expect(patrykLinear.taxableBasePln).toBe(21400);
      expect(patrykLinear.incomeTaxPln).toBe(Math.round(21400 * 0.19));

      const marlenaScale = calculatePartnerEarnings({
        partner: "Marlena",
        regime: "b2b_scale",
        currency: "PLN",
        grossAmount: 12000,
        deductibleCostsPln: 1000,
        zusSocialPln: 430,
      }, 4.30);

      expect(marlenaScale.partner).toBe("Marlena");
      expect(marlenaScale.regime).toBe("b2b_scale");
      expect(marlenaScale.netMonthlyPln).toBeGreaterThan(7000);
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
