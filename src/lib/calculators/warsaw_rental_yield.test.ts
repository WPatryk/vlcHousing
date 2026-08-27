import { describe, it, expect } from "vitest";
import {
  calculateWarsawRentalYield,
  calculateEffectiveSpanishRent,
  calculateCombinedSolvencyWithRentalIncome,
  calculateHouseholdIncome,
} from "./warsaw_rental_yield";

describe("Warsaw Rental Yield Calculator (Polish najem prywatny)", () => {
  it("calculates standard net surplus with default 8.5% ryczałt tax and 4.30 FX rate", () => {
    const result = calculateWarsawRentalYield({
      grossRentPln: 3000,
      czynszAdminFeePln: 800,
      ryczaltTaxRate: 0.085,
      maintenanceReservePln: 0,
      exchangeRate: 4.30,
    });

    // 3000 * 0.085 = 255 PLN tax
    expect(result.taxPln).toBe(255);
    // 3000 - 800 - 255 = 1945 PLN net
    expect(result.netMonthlySurplusPln).toBe(1945);
    // 1945 / 4.30 = 452.33 EUR
    expect(result.netMonthlySurplusEur).toBe(452.33);
    // Annual PLN: 1945 * 12 = 23340
    expect(result.annualNetSurplusPln).toBe(23340);
    // Annual EUR: 452.33 * 12 = 5427.96
    expect(result.annualNetSurplusEur).toBe(5427.96);
    expect(result.exchangeRateUsed).toBe(4.30);
  });

  it("applies default parameter values when optional inputs are omitted", () => {
    const result = calculateWarsawRentalYield({
      grossRentPln: 3000,
      czynszAdminFeePln: 800,
    });

    expect(result.ryczaltTaxRate).toBe(0.085);
    expect(result.maintenanceReservePln).toBe(0);
    expect(result.exchangeRateUsed).toBe(4.30);
    expect(result.netMonthlySurplusPln).toBe(1945);
    expect(result.netMonthlySurplusEur).toBe(452.33);
  });

  it("accounts for custom maintenance reserve and custom tax rates", () => {
    const result = calculateWarsawRentalYield({
      grossRentPln: 3500,
      czynszAdminFeePln: 900,
      ryczaltTaxRate: 0.125,
      maintenanceReservePln: 150,
      exchangeRate: 4.25,
    });

    // 3500 * 0.125 = 437.5 PLN
    expect(result.taxPln).toBe(437.5);
    // 3500 - 900 - 437.5 - 150 = 2012.5 PLN
    expect(result.netMonthlySurplusPln).toBe(2012.5);
    // 2012.5 / 4.25 = 473.53 EUR
    expect(result.netMonthlySurplusEur).toBe(473.53);
    expect(result.annualNetSurplusPln).toBe(24150);
    expect(result.annualNetSurplusEur).toBe(5682.36);
  });

  it("gracefully handles zero or negative surplus edge cases", () => {
    const result = calculateWarsawRentalYield({
      grossRentPln: 0,
      czynszAdminFeePln: 800,
      exchangeRate: 4.30,
    });

    expect(result.taxPln).toBe(0);
    expect(result.netMonthlySurplusPln).toBe(-800);
    expect(result.netMonthlySurplusEur).toBe(-186.05);
  });
});

describe("Effective Spanish Rent Calculator", () => {
  it("computes net out-of-pocket rent and savings percentage accurately in both EUR and PLN", () => {
    const result = calculateEffectiveSpanishRent(1200, 452.33, 4.30);

    // 1200 - 452.33 = 747.67 EUR
    expect(result.effectiveOutOfPocketRentEur).toBe(747.67);
    // 747.67 * 4.30 = 3214.98 PLN
    expect(result.effectiveOutOfPocketRentPln).toBe(3214.98);
    // 1200 * 4.30 = 5160 PLN
    expect(result.spanishRentPln).toBe(5160);
    // (452.33 / 1200) * 100 = 37.7%
    expect(result.savingsPercentage).toBe(37.7);
    // 452.33 * 12 = 5427.96 EUR
    expect(result.annualNetSavingsEur).toBe(5427.96);
    // 5427.96 * 4.30 = 23340.23 PLN
    expect(result.annualNetSavingsPln).toBe(23340.23);
    expect(result.exchangeRateUsed).toBe(4.30);
  });

  it("caps out-of-pocket rent at 0 and savings percentage at 100% when yield exceeds rent", () => {
    const result = calculateEffectiveSpanishRent(800, 950, 4.30);

    expect(result.effectiveOutOfPocketRentEur).toBe(0);
    expect(result.effectiveOutOfPocketRentPln).toBe(0);
    expect(result.savingsPercentage).toBe(100);
    expect(result.annualNetSavingsEur).toBe(9600);
    expect(result.annualNetSavingsPln).toBe(41280);
  });

  it("handles zero rent without division by zero errors", () => {
    const result = calculateEffectiveSpanishRent(0, 452.33, 4.30);

    expect(result.effectiveOutOfPocketRentEur).toBe(0);
    expect(result.effectiveOutOfPocketRentPln).toBe(0);
    expect(result.savingsPercentage).toBe(0);
    expect(result.annualNetSavingsEur).toBe(0);
    expect(result.annualNetSavingsPln).toBe(0);
  });
});

describe("Combined Solvency Simulator (Seguro de Impago 35% DTI)", () => {
  it("evaluates solvency without Warsaw rental yield", () => {
    const result = calculateCombinedSolvencyWithRentalIncome({
      monthlyRentEur: 1200,
      baseNetIncomeEur: 4200,
      warsawRentalYieldEur: 452.33,
      includeWarsawYield: false,
      existingMonthlyDebtsEur: 0,
      dtiThreshold: 0.35,
    });

    expect(result.combinedIncomeEur).toBe(4200);
    expect(result.dtiRatio).toBeCloseTo(0.2857, 3);
    expect(result.dtiPercentage).toBe(28.6);
    expect(result.isSolvent).toBe(true);
    expect(result.maxAllowedRentEur).toBe(1470);
    expect(result.minRequiredIncomeEur).toBe(3428.57);
    expect(result.riskRating).toBe("Low");
  });

  it("evaluates expanded solvency when Warsaw rental yield is included", () => {
    const result = calculateCombinedSolvencyWithRentalIncome({
      monthlyRentEur: 1200,
      baseNetIncomeEur: 4200,
      warsawRentalYieldEur: 452.33,
      includeWarsawYield: true,
      existingMonthlyDebtsEur: 0,
      dtiThreshold: 0.35,
    });

    // 4200 + 452.33 = 4652.33
    expect(result.combinedIncomeEur).toBe(4652.33);
    // 1200 / 4652.33 = 0.2579 (25.8%)
    expect(result.dtiRatio).toBeCloseTo(0.2579, 3);
    expect(result.dtiPercentage).toBe(25.8);
    expect(result.isSolvent).toBe(true);
    // 4652.33 * 0.35 = 1628.32 EUR
    expect(result.maxAllowedRentEur).toBe(1628.32);
    expect(result.riskRating).toBe("Low");
  });

  it("turns an insolvent tenant profile into a solvent profile with rental yield inclusion", () => {
    const withoutYield = calculateCombinedSolvencyWithRentalIncome({
      monthlyRentEur: 1600,
      baseNetIncomeEur: 4200,
      warsawRentalYieldEur: 500,
      includeWarsawYield: false,
    });

    // 1600 / 4200 = 38.1% > 35% -> Insolvent
    expect(withoutYield.isSolvent).toBe(false);
    expect(withoutYield.dtiPercentage).toBe(38.1);
    expect(withoutYield.riskRating).toBe("High (Insolvent)");

    const withYield = calculateCombinedSolvencyWithRentalIncome({
      monthlyRentEur: 1600,
      baseNetIncomeEur: 4200,
      warsawRentalYieldEur: 500,
      includeWarsawYield: true,
    });

    // 1600 / 4700 = 34.0% <= 35% -> Solvent!
    expect(withYield.isSolvent).toBe(true);
    expect(withYield.dtiPercentage).toBe(34.0);
    expect(withYield.riskRating).toBe("Moderate");
  });

  it("deducts existing monthly debts from disposable income", () => {
    const result = calculateCombinedSolvencyWithRentalIncome({
      monthlyRentEur: 1200,
      baseNetIncomeEur: 4200,
      warsawRentalYieldEur: 450,
      includeWarsawYield: true,
      existingMonthlyDebtsEur: 650,
      dtiThreshold: 0.35,
    });

    // Effective income = 4200 + 450 - 650 = 4000
    expect(result.combinedIncomeEur).toBe(4650);
    expect(result.effectiveIncomeEur).toBe(4000);
    // 1200 / 4000 = 30.0%
    expect(result.dtiPercentage).toBe(30.0);
    expect(result.maxAllowedRentEur).toBe(1400);
  });
});

describe("Household Multi-Earner Income Aggregator (Patryk & Marlena)", () => {
  it("aggregates dual EUR incomes accurately", () => {
    const result = calculateHouseholdIncome({
      patrykIncome: 2500,
      patrykCurrency: "EUR",
      marlenaIncome: 1700,
      marlenaCurrency: "EUR",
      exchangeRate: 4.30,
    });

    expect(result.patrykIncomeEur).toBe(2500);
    expect(result.patrykIncomePln).toBe(10750);
    expect(result.marlenaIncomeEur).toBe(1700);
    expect(result.marlenaIncomePln).toBe(7310);
    expect(result.totalHouseholdIncomeEur).toBe(4200);
    expect(result.totalHouseholdIncomePln).toBe(18060);
    expect(result.effectiveDisposableIncomeEur).toBe(4200);
  });

  it("aggregates mixed PLN and EUR incomes with accurate currency conversion", () => {
    // Patryk in EUR (2,500 €), Marlena in PLN (8,600 PLN -> 2,000 € at 4.30 rate)
    const result = calculateHouseholdIncome({
      patrykIncome: 2500,
      patrykCurrency: "EUR",
      marlenaIncome: 8600,
      marlenaCurrency: "PLN",
      exchangeRate: 4.30,
    });

    expect(result.patrykIncomeEur).toBe(2500);
    expect(result.marlenaIncomeEur).toBe(2000);
    expect(result.marlenaIncomePln).toBe(8600);
    expect(result.totalHouseholdIncomeEur).toBe(4500);
    expect(result.totalHouseholdIncomePln).toBe(19350);
  });

  it("deducts debts in PLN from mixed household income", () => {
    const result = calculateHouseholdIncome({
      patrykIncome: 10750,
      patrykCurrency: "PLN",
      marlenaIncome: 7310,
      marlenaCurrency: "PLN",
      debtsAmount: 2150,
      debtsCurrency: "PLN",
      exchangeRate: 4.30,
    });

    expect(result.totalHouseholdIncomeEur).toBe(4200);
    expect(result.totalHouseholdIncomePln).toBe(18060);
    expect(result.debtsEur).toBe(500);
    expect(result.debtsPln).toBe(2150);
    expect(result.effectiveDisposableIncomeEur).toBe(3700);
    expect(result.effectiveDisposableIncomePln).toBe(15910);
  });
});
