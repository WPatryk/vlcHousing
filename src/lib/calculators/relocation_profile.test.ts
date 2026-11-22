import { describe, it, expect } from "vitest";
import {
  DEFAULT_RELOCATION_PROFILE,
  calculateProfileDerivedMetrics,
  validateRelocationProfileInput,
  normalizeRelocationProfile,
  formatRelocationDate,
  RelocationProfileData,
} from "./relocation_profile";

describe("relocation_profile calculator", () => {
  describe("DEFAULT_RELOCATION_PROFILE", () => {
    it("has canonical baseline values matching Warsaw to Valencia relocation context", () => {
      expect(DEFAULT_RELOCATION_PROFILE.moveDate).toBe("2026-11-06");
      expect(DEFAULT_RELOCATION_PROFILE.originCity).toBe("Warsaw");
      expect(DEFAULT_RELOCATION_PROFILE.destinationCity).toBe("Valencia");
      expect(DEFAULT_RELOCATION_PROFILE.petsCount).toBe(2);
      expect(DEFAULT_RELOCATION_PROFILE.petsType).toBe("cats");
      expect(DEFAULT_RELOCATION_PROFILE.petNames).toBe("Mimi & Gucio");
      expect(DEFAULT_RELOCATION_PROFILE.patrykMonthlyIncomePln).toBe(26000);
      expect(DEFAULT_RELOCATION_PROFILE.patrykTaxForm).toBe("ryczalt");
      expect(DEFAULT_RELOCATION_PROFILE.patrykDeductibleCostsPln).toBe(0);
      expect(DEFAULT_RELOCATION_PROFILE.patrykZusType).toBe("standard");
      expect(DEFAULT_RELOCATION_PROFILE.marlenaMonthlyIncomePln).toBe(12000);
      expect(DEFAULT_RELOCATION_PROFILE.marlenaTaxForm).toBe("ryczalt");
      expect(DEFAULT_RELOCATION_PROFILE.marlenaDeductibleCostsPln).toBe(0);
      expect(DEFAULT_RELOCATION_PROFILE.marlenaZusType).toBe("standard");
      expect(DEFAULT_RELOCATION_PROFILE.warsawApartmentRentPln).toBe(3000);
      expect(DEFAULT_RELOCATION_PROFILE.warsawApartmentAdminFeePln).toBe(800);
      expect(DEFAULT_RELOCATION_PROFILE.warsawRyczaltTaxRate).toBe(0.085);
      expect(DEFAULT_RELOCATION_PROFILE.liquidReservesEur).toBe(15000);
      expect(DEFAULT_RELOCATION_PROFILE.exchangeRateEurPln).toBe(4.30);
      expect(DEFAULT_RELOCATION_PROFILE.hasCompletedOnboarding).toBe(false);
      expect(DEFAULT_RELOCATION_PROFILE.setupCoreCompleted).toBe(false);
    });
  });

  describe("calculateProfileDerivedMetrics", () => {
    it("calculates Warsaw net rental surplus in PLN and EUR", () => {
      const metrics = calculateProfileDerivedMetrics(DEFAULT_RELOCATION_PROFILE);
      expect(metrics.warsawNetSurplusPln).toBe(1945);
      expect(metrics.warsawNetSurplusEur).toBe(452.33);
      expect(metrics.warsawTaxPln).toBe(255);
    });

    it("aggregates household income in EUR and PLN with FX conversion", () => {
      const metrics = calculateProfileDerivedMetrics(DEFAULT_RELOCATION_PROFILE);
      expect(metrics.patrykIncomeEur).toBe(6046.51);
      expect(metrics.marlenaIncomeEur).toBe(2790.7);
      expect(metrics.totalBaseIncomePln).toBe(38000);
      expect(metrics.totalBaseIncomeEur).toBe(8837.21);
      expect(metrics.totalEffectiveIncomeEur).toBe(9289.54);
    });

    it("evaluates maximum recommended rent thresholds under 30% and 35% DTI rules", () => {
      const metrics = calculateProfileDerivedMetrics(DEFAULT_RELOCATION_PROFILE);
      expect(metrics.maxRecommendedRent30Eur).toBe(2786.86);
      expect(metrics.maxRecommendedRent35Eur).toBe(3251.34);
    });

    it("handles zero or edge-case financial numbers gracefully", () => {
      const zeroProfile = {
        ...DEFAULT_RELOCATION_PROFILE,
        patrykMonthlyIncomePln: 0,
        marlenaMonthlyIncomePln: 0,
        warsawApartmentRentPln: 0,
        warsawApartmentAdminFeePln: 0,
        exchangeRateEurPln: 0,
      };
      const metrics = calculateProfileDerivedMetrics(zeroProfile);
      expect(metrics.totalBaseIncomePln).toBe(0);
      expect(metrics.totalBaseIncomeEur).toBe(0);
      expect(metrics.warsawNetSurplusPln).toBe(0);
      expect(metrics.maxRecommendedRent35Eur).toBe(0);
    });
  });

  describe("validateRelocationProfileInput", () => {
    it("validates valid profile inputs successfully", () => {
      const result = validateRelocationProfileInput(DEFAULT_RELOCATION_PROFILE);
      expect(result.isValid).toBe(true);
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    it("returns error for invalid move date format", () => {
      const result = validateRelocationProfileInput({
        ...DEFAULT_RELOCATION_PROFILE,
        moveDate: "invalid-date",
      });
      expect(result.isValid).toBe(false);
      expect(result.errors.moveDate).toBeDefined();
    });

    it("returns error for negative numbers or unreasonable values", () => {
      const result = validateRelocationProfileInput({
        ...DEFAULT_RELOCATION_PROFILE,
        patrykMonthlyIncomePln: -100,
        patrykDeductibleCostsPln: -500,
        petsCount: -1,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors.patrykMonthlyIncomePln).toBeDefined();
      expect(result.errors.patrykDeductibleCostsPln).toBeDefined();
      expect(result.errors.petsCount).toBeDefined();
    });

    it("returns error when origin or destination city is blank", () => {
      const result = validateRelocationProfileInput({
        ...DEFAULT_RELOCATION_PROFILE,
        originCity: "   ",
        destinationCity: "",
      });
      expect(result.isValid).toBe(false);
      expect(result.errors.originCity).toBeDefined();
      expect(result.errors.destinationCity).toBeDefined();
    });
  });

  describe("normalizeRelocationProfile", () => {
    it("normalizes and fills missing B2B regime fields with default values", () => {
      const normalized = normalizeRelocationProfile({
        patrykMonthlyIncomePln: 20000,
        patrykTaxForm: "linear",
        patrykDeductibleCostsPln: 1500,
        patrykZusType: "maly_zus",
      });
      expect(normalized.patrykTaxForm).toBe("linear");
      expect(normalized.patrykDeductibleCostsPln).toBe(1500);
      expect(normalized.patrykZusType).toBe("maly_zus");
      expect(normalized.marlenaTaxForm).toBe("ryczalt");
      expect(normalized.marlenaZusType).toBe("standard");
    });
  });

  describe("formatRelocationDate", () => {
    it("formats ISO date string into readable date", () => {
      const formatted = formatRelocationDate("2026-11-15", "en");
      expect(formatted).toContain("15");
      expect(formatted).toContain("Nov");
      expect(formatted).toContain("2026");
    });

    it("handles fallback for invalid date strings", () => {
      const formatted = formatRelocationDate("not-a-date");
      expect(formatted).toBe("not-a-date");
    });
  });
});
