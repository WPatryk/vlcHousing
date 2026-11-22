import { describe, it, expect } from "vitest";
import {
  validateMicrochipFormat,
  validateMicrochipVaccineSequence,
  calculateRabiesValidity,
  evaluateCarrierEligibility,
  validatePetTransitCompliance,
  getValenciaEmergencyVetClinics,
  CANONICAL_PET_PROFILE,
  PetProfile,
} from "./pet_transit_compliance";

describe("pet_transit_compliance calculator", () => {
  it("validates 15-digit ISO microchip format", () => {
    expect(validateMicrochipFormat("616093900123456")).toBe(true);
    expect(validateMicrochipFormat("12345")).toBe(false);
    expect(validateMicrochipFormat("61609390012345A")).toBe(false);
  });

  it("validates microchip and rabies vaccine sequence correctly", () => {
    // Microchip before vaccine: valid
    expect(validateMicrochipVaccineSequence("2022-06-10", "2026-06-10")).toBe(true);
    // Microchip same day as vaccine: valid
    expect(validateMicrochipVaccineSequence("2026-06-10", "2026-06-10")).toBe(true);
    // Microchip after vaccine: invalid under EU Reg 576/2013
    expect(validateMicrochipVaccineSequence("2026-06-15", "2026-06-10")).toBe(false);
  });

  it("calculates booster vaccination validity without 21-day quarantine", () => {
    const booster = calculateRabiesValidity("2026-06-10", "2026-06-11", true);
    expect(booster.quarantineElapsed).toBe(true);
    expect(booster.daysUntilValid).toBe(0);
  });

  it("calculates primary rabies 21-day waiting period properly", () => {
    // 5 days after primary vaccination: not valid yet
    const early = calculateRabiesValidity("2026-11-01", "2026-11-06", false);
    expect(early.quarantineElapsed).toBe(false);
    expect(early.daysUntilValid).toBe(16);

    // 25 days after primary vaccination: valid
    const valid = calculateRabiesValidity("2026-10-01", "2026-10-26", false);
    expect(valid.quarantineElapsed).toBe(true);
    expect(valid.daysUntilValid).toBe(0);
  });

  it("evaluates airline in-cabin and train carrier eligibility", () => {
    const cabinPet = evaluateCarrierEligibility(6.7, { length: 48, width: 28, height: 22 });
    expect(cabinPet.airlineCabinEligible).toBe(true);
    expect(cabinPet.trainEligible).toBe(true);

    const heavyPet = evaluateCarrierEligibility(14.0, { length: 65, width: 45, height: 40 });
    expect(heavyPet.airlineCabinEligible).toBe(false);
    expect(heavyPet.airlineHoldEligible).toBe(true);
    expect(heavyPet.trainEligible).toBe(true);
  });

  it("validates complete canonical pet profile with full compliance", () => {
    const compliance = validatePetTransitCompliance(CANONICAL_PET_PROFILE, "2026-11-15");
    expect(compliance.isFullyCompliant).toBe(true);
    expect(compliance.microchipValid).toBe(true);
    expect(compliance.rabiesSequenceValid).toBe(true);
    expect(compliance.airlineCabinEligible).toBe(true);
    expect(compliance.alerts.length).toBe(0);
  });

  it("checks rabies validity on the cat's booked flight day by default", () => {
    const vaccinatedDecember10: PetProfile = { ...CANONICAL_PET_PROFILE, microchipImplantDate: "2026-12-01", rabiesVaccinationDate: "2026-12-10", isBooster: false };
    expect(validatePetTransitCompliance(vaccinatedDecember10).daysUntilValid).toBe(1);
  });

  it("flags non-compliant pet with illegal microchip sequence", () => {
    const invalidPet: PetProfile = {
      ...CANONICAL_PET_PROFILE,
      microchipImplantDate: "2026-07-01",
      rabiesVaccinationDate: "2026-06-10",
    };

    const result = validatePetTransitCompliance(invalidPet, "2026-11-15");
    expect(result.isFullyCompliant).toBe(false);
    expect(result.rabiesSequenceValid).toBe(false);
    expect(result.alerts.some((a) => a.includes("Violation"))).toBe(true);
  });

  it("returns emergency vet clinics in Valencia with phone and 24h flag", () => {
    const clinics = getValenciaEmergencyVetClinics();
    expect(clinics.length).toBeGreaterThanOrEqual(3);
    const sur = clinics.find((c) => c.name.includes("Valencia Sur"));
    expect(sur?.is24hEmergency).toBe(true);
    expect(sur?.phone).toContain("+34");
  });
});
