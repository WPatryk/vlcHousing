import { computeSavedTrip, DEFAULT_TRIP_SETTINGS, getTripDeparture } from "./trip_settings";
import type { Language } from "@/lib/i18n/translations";
/**
 * Pet Transit Compliance, Veterinary Regulations & EU Passport Validator
 * Implements Regulation (EU) No 576/2013, Spanish Ley 7/2023, and Valencian RIVIA rules.
 */

export interface PetProfile {
  name: string;
  species: "Dog" | "Cat" | "Ferret";
  breed: string;
  dateOfBirth: string;
  microchipNumber: string;
  microchipImplantDate: string;
  passportNumber: string;
  rabiesVaccineName: string;
  rabiesVaccinationDate: string;
  rabiesValidUntilDate: string;
  isBooster: boolean;
  carrierWeightKg: number;
  petWeightKg: number;
  carrierDimensionsCm: { length: number; width: number; height: number };
}

export interface PetComplianceResult {
  isFullyCompliant: boolean;
  microchipValid: boolean;
  microchipMessage: string;
  rabiesSequenceValid: boolean;
  rabiesSequenceMessage: string;
  quarantineElapsed: boolean;
  daysUntilValid: number;
  validFromDate: string;
  airlineCabinEligible: boolean;
  airlineHoldEligible: boolean;
  trainEligible: boolean;
  weightTotalKg: number;
  alerts: string[];
}

export interface EmergencyVetClinic {
  name: string;
  address: string;
  city: string;
  phone: string;
  is24hEmergency: boolean;
  specialties: string[];
  notes: string;
}

export const CANONICAL_PET_PROFILE: PetProfile = {
  name: "Milo",
  species: "Dog",
  breed: "Miniature Dachshund",
  dateOfBirth: "2022-04-15",
  microchipNumber: "616093900123456",
  microchipImplantDate: "2022-06-10",
  passportNumber: "PL-0192837",
  rabiesVaccineName: "Nobivac Rabies",
  rabiesVaccinationDate: "2026-06-10",
  rabiesValidUntilDate: "2027-06-10",
  isBooster: true,
  carrierWeightKg: 1.2,
  petWeightKg: 5.5,
  carrierDimensionsCm: { length: 48, width: 28, height: 22 },
};

/**
 * Validates ISO 11784/11785 15-digit microchip transponder format.
 */
export function validateMicrochipFormat(microchip: string): boolean {
  return /^\d{15}$/.test(microchip.trim());
}

/**
 * Checks if microchip was implanted on or prior to the rabies vaccination date.
 */
export function validateMicrochipVaccineSequence(
  microchipDate: string,
  vaccineDate: string
): boolean {
  if (!microchipDate || !vaccineDate) return false;
  return new Date(microchipDate) <= new Date(vaccineDate);
}

/**
 * Calculates rabies 21-day quarantine status for intra-EU travel.
 */
export function calculateRabiesValidity(
  vaccineDate: string,
  travelDate: string,
  isBooster: boolean
): { quarantineElapsed: boolean; daysUntilValid: number; validFromDate: string } {
  if (isBooster) {
    return {
      quarantineElapsed: true,
      daysUntilValid: 0,
      validFromDate: vaccineDate,
    };
  }

  const vDate = new Date(vaccineDate);
  const validDate = new Date(vDate);
  validDate.setDate(validDate.getDate() + 21);

  const tDate = new Date(travelDate);
  const diffDays = Math.round((validDate.getTime() - tDate.getTime()) / (1000 * 60 * 60 * 24));
  const daysUntilValid = Math.max(0, diffDays);
  const quarantineElapsed = daysUntilValid === 0;

  return {
    quarantineElapsed,
    daysUntilValid,
    validFromDate: validDate.toISOString().split("T")[0],
  };
}

/**
 * Evaluates in-cabin and cargo hold airline compatibility.
 */
export function evaluateCarrierEligibility(
  totalWeightKg: number,
  dimensions: { length: number; width: number; height: number }
): { airlineCabinEligible: boolean; airlineHoldEligible: boolean; trainEligible: boolean } {
  const airlineCabinEligible =
    totalWeightKg <= 8.0 &&
    dimensions.length <= 55 &&
    dimensions.width <= 40 &&
    dimensions.height <= 23;

  const airlineHoldEligible = totalWeightKg <= 75.0;
  const trainEligible = totalWeightKg <= 40.0;

  return { airlineCabinEligible, airlineHoldEligible, trainEligible };
}

/**
 * Comprehensive compliance validation for European pet transit to Spain.
 */
export function validatePetTransitCompliance(
  pet: PetProfile,
  targetTravelDate: string = getTripDeparture(computeSavedTrip(DEFAULT_TRIP_SETTINGS, [])).slice(0, 10)
): PetComplianceResult {
  const alerts: string[] = [];

  const microchipValid = validateMicrochipFormat(pet.microchipNumber);
  const microchipMessage = microchipValid
    ? "ISO 11784/11785 15-digit microchip verified."
    : "Invalid microchip format! Must be exactly 15 numeric digits.";

  if (!microchipValid) alerts.push(microchipMessage);

  const rabiesSequenceValid = validateMicrochipVaccineSequence(
    pet.microchipImplantDate,
    pet.rabiesVaccinationDate
  );
  const rabiesSequenceMessage = rabiesSequenceValid
    ? "Microchip implanted on/before rabies vaccination date."
    : "Violation! Microchip must be implanted before or on the exact day of rabies vaccination.";

  if (!rabiesSequenceValid) alerts.push(rabiesSequenceMessage);

  const { quarantineElapsed, daysUntilValid, validFromDate } = calculateRabiesValidity(
    pet.rabiesVaccinationDate,
    targetTravelDate,
    pet.isBooster
  );

  if (!quarantineElapsed) {
    alerts.push(`Primary rabies vaccination in 21-day quarantine. Valid from ${validFromDate} (${daysUntilValid} days remaining).`);
  }

  const weightTotalKg = Math.round((pet.petWeightKg + pet.carrierWeightKg) * 10) / 10;
  const { airlineCabinEligible, airlineHoldEligible, trainEligible } = evaluateCarrierEligibility(
    weightTotalKg,
    pet.carrierDimensionsCm
  );

  if (!airlineCabinEligible && weightTotalKg > 8.0) {
    alerts.push(`Total weight ${weightTotalKg}kg exceeds 8.0kg in-cabin limit. AVIH hold or Renfe AVE required.`);
  }

  const isFullyCompliant = microchipValid && rabiesSequenceValid && quarantineElapsed;

  return {
    isFullyCompliant,
    microchipValid,
    microchipMessage,
    rabiesSequenceValid,
    rabiesSequenceMessage,
    quarantineElapsed,
    daysUntilValid,
    validFromDate,
    airlineCabinEligible,
    airlineHoldEligible,
    trainEligible,
    weightTotalKg,
    alerts,
  };
}

/**
 * Returns 24/7 Emergency Veterinary Hospitals in Valencia for landing care.
 */
export function getValenciaEmergencyVetClinics(): EmergencyVetClinic[] {
  return [
    {
      name: "Hospital Veterinario Valencia Sur (24h)",
      address: "Avinguda de Picassent 28, 46460 Silla (Valencia)",
      city: "Valencia / Silla",
      phone: "+34 96 120 38 05",
      is24hEmergency: true,
      specialties: ["24/7 Intensive Care", "Trauma & Surgery", "Diagnostic Imaging", "RIVIA Registration"],
      notes: "Premier 24h referral and emergency hospital in Valencia metropolitan area.",
    },
    {
      name: "Hospital Veterinario UCV (Universidad Católica de Valencia)",
      address: "Calle Guillem de Castro 94, 46001 Valencia",
      city: "Valencia (Botànic)",
      phone: "+34 96 363 74 12",
      is24hEmergency: true,
      specialties: ["24/7 Emergency & ICU", "Internal Medicine", "Cardiology", "Pet Passport Validation"],
      notes: "Central Valencia hospital located next to El Botànic / Gran Vía.",
    },
    {
      name: "Clínica Veterinaria Benimaclet",
      address: "Carrer del Baró de San Petrillo 34, 46020 Valencia",
      city: "Valencia (Benimaclet)",
      phone: "+34 96 369 12 34",
      is24hEmergency: false,
      specialties: ["RIVIA Regional Register", "Vaccinations", "Health Certificates"],
      notes: "Neighborhood clinic for fast RIVIA chip registration and health check.",
    },
  ];
}

const VET_SPECIALTY_PL: Record<string, string> = {
  "24/7 Intensive Care": "Intensywna terapia 24/7",
  "Trauma & Surgery": "Urazy i chirurgia",
  "Diagnostic Imaging": "Diagnostyka obrazowa",
  "RIVIA Registration": "Rejestracja w RIVIA",
  "24/7 Emergency & ICU": "Pogotowie i intensywna terapia 24/7",
  "Internal Medicine": "Choroby wewnętrzne",
  "Cardiology": "Kardiologia",
  "Pet Passport Validation": "Sprawdzanie paszportu zwierzęcia",
  "RIVIA Regional Register": "Regionalny rejestr RIVIA",
  "Vaccinations": "Szczepienia",
  "Health Certificates": "Świadectwa zdrowia",
};

export function localizeVetSpecialty(specialty: string, language: Language): string {
  return language === "pl" ? VET_SPECIALTY_PL[specialty] ?? specialty : specialty;
}
