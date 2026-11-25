import type { Language } from "@/lib/i18n/translations";

/** First value of `pet_travel.flight_on`; the screens read the saved date. */
export const CAT_FLIGHT_DATE = "2026-12-30";
/**
 * Pet travel rules: rabies validity on the flight day, step dates counted from the flight, Valencia vets.
 * Implements Regulation (EU) No 576/2013, Spanish Ley 7/2023, and Valencian RIVIA rules.
 */

export interface EmergencyVetClinic {
  name: string;
  address: string;
  city: string;
  phone: string;
  is24hEmergency: boolean;
  specialties: string[];
  notes: string;
}

export const RABIES_WAIT_DAYS = 21;

export function addDays(date: string, days: number): string {
  const moved = new Date(`${date}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

export interface PetRabiesDates {
  chipOn: string | null;
  rabiesOn: string | null;
  rabiesValidUntil: string | null;
  isRabiesBooster: boolean;
}

export type RabiesStatus =
  | { code: "valid" | "noData" | "chipAfterVaccine" | "vaccineAfterFlight" | "expiresBeforeFlight" }
  | { code: "tooSoon"; validFrom: string };

/**
 * EU 576/2013: chip on or before the vaccine, vaccine on or before the flight, 21 days after a first vaccine (not a booster), still valid on the flight day.
 * A valid-until date before the vaccine date then always falls before the flight too.
 */
export function rabiesStatus({ chipOn, rabiesOn, rabiesValidUntil, isRabiesBooster }: PetRabiesDates, flightOn: string): RabiesStatus {
  if (!chipOn || !rabiesOn || !rabiesValidUntil) return { code: "noData" };
  if (chipOn > rabiesOn) return { code: "chipAfterVaccine" };
  if (rabiesOn > flightOn) return { code: "vaccineAfterFlight" };
  if (rabiesValidUntil < flightOn) return { code: "expiresBeforeFlight" };
  const validFrom = addDays(rabiesOn, RABIES_WAIT_DAYS);
  if (!isRabiesBooster && validFrom > flightOn) return { code: "tooSoon", validFrom };
  return { code: "valid" };
}

export const PET_STEP_STATUSES = ["pending", "in_progress", "completed"] as const;
export const CHIP_NUMBER_MAX_LENGTH = 30;

/** A seeded step is counted from the flight; a step added by hand keeps the date typed in. */
export function petStepDueOn(step: { daysFromFlight: number | null; targetDate: string | null }, flightOn: string): string | null {
  return step.daysFromFlight === null ? step.targetDate : addDays(flightOn, step.daysFromFlight);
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
