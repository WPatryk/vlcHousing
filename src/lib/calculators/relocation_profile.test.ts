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
      expect(DEFAULT_RELOCATION_PROFILE.vehicleMaxPayloadKg).toBe(450);
      expect(DEFAULT_RELOCATION_PROFILE.trunkCapacityKg).toBe(180);
      expect(DEFAULT_RELOCATION_PROFILE.passengerWeightKg).toBe(160);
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
    it("computes countdown days accurately for future move dates", () => {
      const metrics = calculateProfileDerivedMetrics(
        { ...DEFAULT_RELOCATION_PROFILE, moveDate: "2026-11-15" },
        new Date("2026-10-15T12:00:00Z")
      );
      expect(metrics.daysRemaining).toBe(19);
      expect(metrics.isMovingDay).toBe(false);
      expect(metrics.isPostArrival).toBe(false);
    });

    it("identifies moving day when target date matches reference date", () => {
      const metrics = calculateProfileDerivedMetrics(
        { ...DEFAULT_RELOCATION_PROFILE, moveDate: "2026-11-15" },
        new Date("2026-11-06T08:00:00Z")
      );
      expect(metrics.daysRemaining).toBe(0);
      expect(metrics.isMovingDay).toBe(true);
      expect(metrics.isPostArrival).toBe(false);
    });

    it("computes post-arrival days when target date is in the past", () => {
      const metrics = calculateProfileDerivedMetrics(
        { ...DEFAULT_RELOCATION_PROFILE, moveDate: "2026-11-15" },
        new Date("2026-11-20T12:00:00Z")
      );
      expect(metrics.daysRemaining).toBe(-14);
      expect(metrics.isMovingDay).toBe(false);
      expect(metrics.isPostArrival).toBe(true);
      expect(metrics.daysSinceArrival).toBe(14);
    });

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

    it("calculates vehicle payload budget headroom and warning statuses", () => {
      const metrics = calculateProfileDerivedMetrics(DEFAULT_RELOCATION_PROFILE);
      expect(metrics.totalAllocatedPayloadKg).toBe(340);
      expect(metrics.payloadHeadroomKg).toBe(110);
      expect(metrics.payloadUtilizationPercent).toBe(75.6);
      expect(metrics.isPayloadOverloaded).toBe(false);
    });

    it("flags vehicle overload when combined weight exceeds max payload", () => {
      const overloadedProfile = {
        ...DEFAULT_RELOCATION_PROFILE,
        vehicleMaxPayloadKg: 400,
        trunkCapacityKg: 250,
        passengerWeightKg: 180,
      };
      const metrics = calculateProfileDerivedMetrics(overloadedProfile);
      expect(metrics.totalAllocatedPayloadKg).toBe(430);
      expect(metrics.payloadHeadroomKg).toBe(0);
      expect(metrics.payloadExcessKg).toBe(30);
      expect(metrics.isPayloadOverloaded).toBe(true);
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
        vehicleMaxPayloadKg: -50,
        patrykMonthlyIncomePln: -100,
        patrykDeductibleCostsPln: -500,
        petsCount: -1,
      });
      expect(result.isValid).toBe(false);
      expect(result.errors.vehicleMaxPayloadKg).toBeDefined();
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

  describe("roof bars and empty roof box weights", () => {
    it("defaults to 5 kg bars and a 15 kg empty box, including for legacy rows", () => {
      expect(DEFAULT_RELOCATION_PROFILE).toMatchObject({ roofBarsKg: 5, roofBoxEmptyKg: 15 });
      expect(normalizeRelocationProfile({ roofLoadLimitKg: 75 })).toMatchObject({ roofBarsKg: 5, roofBoxEmptyKg: 15 });
      expect(normalizeRelocationProfile({ roofBarsKg: 7, roofBoxEmptyKg: 12 })).toMatchObject({ roofBarsKg: 7, roofBoxEmptyKg: 12 });
    });

    it("rejects negative weights but accepts zero", () => {
      const base = { moveDate: "2026-11-06", originCity: "Warsaw", destinationCity: "Valencia" };
      expect(validateRelocationProfileInput({ ...base, roofBarsKg: -1, roofBoxEmptyKg: -0.5 }).errors).toMatchObject({
        roofBarsKg: expect.any(String),
        roofBoxEmptyKg: expect.any(String),
      });
      expect(validateRelocationProfileInput({ ...base, roofBarsKg: 0, roofBoxEmptyKg: 0 }).isValid).toBe(true);
    });
  });
});
