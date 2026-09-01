import { describe, it, expect } from "vitest";
import {
  simulateSpanishTaxScenarios,
  calculateSpanishIrpfValenciana,
  TaxRegimeComparison,
} from "./spanish_tax_simulator";

describe("spanish_tax_simulator calculator", () => {
  describe("calculateSpanishIrpfValenciana", () => {
    it("computes progressive Comunitat Valenciana IRPF for €36,000 annual net taxable base", () => {
      const annualBase = 36000;
      const tax = calculateSpanishIrpfValenciana(annualBase);
      // Expected tax ~ €8,000 - €9,000 (effective rate ~24-25%)
      expect(tax).toBeGreaterThan(7500);
      expect(tax).toBeLessThan(10000);
    });

    it("returns 0 tax for zero or negative base", () => {
      expect(calculateSpanishIrpfValenciana(0)).toBe(0);
      expect(calculateSpanishIrpfValenciana(-1000)).toBe(0);
    });
  });

  describe("simulateSpanishTaxScenarios", () => {
    it("simulates €3,500 monthly B2B contractor income across all 3 regimes", () => {
      const result = simulateSpanishTaxScenarios({
        monthlyGrossRevenueEur: 3500,
        polishRyczaltRatePercent: 12.0,
        autonomoExpenseRatioPercent: 10,
        autonomoIsTarifaPlana: true,
      });

      expect(result.polishRyczalt).toBeDefined();
      expect(result.spanishAutonomo).toBeDefined();
      expect(result.beckhamLaw).toBeDefined();

      // Polish Ryczałt 12% + ZUS
      expect(result.polishRyczalt.monthlyGrossEur).toBe(3500);
      expect(result.polishRyczalt.monthlyIncomeTaxEur).toBeCloseTo(420, 0);
      expect(result.polishRyczalt.monthlyNetTakeHomeEur).toBeGreaterThan(2500);

      // Spanish Autónomo Tarifa Plana (€80 RETA)
      expect(result.spanishAutonomo.monthlySocialSecurityEur).toBe(80);
      expect(result.spanishAutonomo.monthlyNetTakeHomeEur).toBeGreaterThan(2300);
      expect(result.spanishAutonomo.effectiveTaxRatePercent).toBeGreaterThan(15);
      expect(result.spanishAutonomo.effectiveTaxRatePercent).toBeLessThan(35);

      // Beckham Law 24% flat
      expect(result.beckhamLaw.monthlyIncomeTaxEur).toBe(840);
      expect(result.beckhamLaw.effectiveTaxRatePercent).toBe(24);

      expect(result.taxResidency183DaysAlertEn).toContain("183 days");
      expect(result.taxResidency183DaysAlertPl).toContain("183 dni");
    });

    it("handles standard Tarifa Plana transition vs full RETA tranches", () => {
      const tarifaPlanaResult = simulateSpanishTaxScenarios({
        monthlyGrossRevenueEur: 4500,
        autonomoIsTarifaPlana: true,
      });

      const fullRetaResult = simulateSpanishTaxScenarios({
        monthlyGrossRevenueEur: 4500,
        autonomoIsTarifaPlana: false,
        customAutonomoRetaQuotaEur: 320,
      });

      expect(tarifaPlanaResult.spanishAutonomo.monthlySocialSecurityEur).toBe(80);
      expect(fullRetaResult.spanishAutonomo.monthlySocialSecurityEur).toBe(320);
      expect(tarifaPlanaResult.spanishAutonomo.monthlyNetTakeHomeEur).toBeGreaterThan(
        fullRetaResult.spanishAutonomo.monthlyNetTakeHomeEur
      );
    });
  });
});
