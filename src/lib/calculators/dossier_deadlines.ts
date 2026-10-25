import { computeSavedTrip, DEFAULT_TRIP_SETTINGS, getTripDeparture } from "./trip_settings";
/**
 * Document Dossier & Statutory Expiration Deadline Calculations
 * Handles DGT Modelo 06 (60 days), RIVIA (30 days), and Rabies 21-day quarantine rules.
 */

export interface DeadlineCountdownResult {
  title: string;
  legalBasis: string;
  startDate: string | null;
  deadlineDate: string | null;
  totalWindowDays: number;
  daysElapsed: number;
  daysRemaining: number;
  percentageElapsed: number;
  status: "healthy" | "urgent" | "critical" | "expired" | "not_started";
  actionRequired: string;
}

export interface RabiesComplianceResult {
  title: string;
  legalBasis: string;
  vaccinationDate: string;
  targetTravelDate: string;
  validFromDate: string;
  daysSinceVaccination: number;
  daysRemainingForValidity: number;
  isValidForTravel: boolean;
  status: "valid" | "quarantine_pending" | "expired";
  actionRequired: string;
}

export interface FullDossierStatus {
  dgtModelo06: DeadlineCountdownResult;
  riviaPetRegister: DeadlineCountdownResult;
  rabiesCompliance: RabiesComplianceResult;
  padronFreshness: DeadlineCountdownResult;
  allCriticalDocumentsValid: boolean;
}

function addDaysToDate(dateStr: string, days: number): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function getDayDifference(date1Str: string, date2Str: string): number {
  const d1 = new Date(date1Str);
  const d2 = new Date(date2Str);
  const diffTime = d2.getTime() - d1.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Calculates 60-day DGT Modelo 06 vehicle matriculation tax exemption countdown.
 */
export function calculateDgtModelo06Countdown(params: {
  empadronamientoDate?: string | null;
  currentDate?: string;
}): DeadlineCountdownResult {
  const {
    empadronamientoDate,
    currentDate = new Date().toISOString().split("T")[0],
  } = params;

  const totalWindowDays = 60;

  if (!empadronamientoDate) {
    return {
      title: "DGT Modelo 06 Tax Exemption (100% IEDMT Saving)",
      legalBasis: "Ley 38/1992 Art. 66.1.d",
      startDate: null,
      deadlineDate: null,
      totalWindowDays,
      daysElapsed: 0,
      daysRemaining: totalWindowDays,
      percentageElapsed: 0,
      status: "not_started",
      actionRequired: "File within 60 days after completing Empadronamiento.",
    };
  }

  const deadlineDate = addDaysToDate(empadronamientoDate, totalWindowDays);
  const daysElapsed = getDayDifference(empadronamientoDate, currentDate);
  const daysRemaining = totalWindowDays - daysElapsed;
  const percentageElapsed = Math.min(100, Math.max(0, Math.round((daysElapsed / totalWindowDays) * 100)));

  let status: DeadlineCountdownResult["status"] = "healthy";
  if (daysRemaining < 0) {
    status = "expired";
  } else if (daysRemaining <= 5) {
    status = "critical";
  } else if (daysRemaining <= 15) {
    status = "urgent";
  }

  return {
    title: "DGT Modelo 06 Tax Exemption (100% IEDMT Saving)",
    legalBasis: "Ley 38/1992 Art. 66.1.d",
    startDate: empadronamientoDate,
    deadlineDate,
    totalWindowDays,
    daysElapsed,
    daysRemaining,
    percentageElapsed,
    status,
    actionRequired:
      status === "expired"
        ? "60-day window expired. Standard IEDMT matriculation tax applies."
        : `Submit Modelo 06 to Agencia Tributaria in Valencia within ${daysRemaining} days.`,
  };
}

/**
 * Calculates 30-day Valencian RIVIA animal identification register deadline.
 */
export function calculateRiviaRegistrationCountdown(params: {
  arrivalDate?: string | null;
  currentDate?: string;
}): DeadlineCountdownResult {
  const {
    arrivalDate,
    currentDate = new Date().toISOString().split("T")[0],
  } = params;

  const totalWindowDays = 30;

  if (!arrivalDate) {
    return {
      title: "RIVIA Valencian Animal Register Registration",
      legalBasis: "Valencian Law 2/2023 Animal Protection",
      startDate: null,
      deadlineDate: null,
      totalWindowDays,
      daysElapsed: 0,
      daysRemaining: totalWindowDays,
      percentageElapsed: 0,
      status: "not_started",
      actionRequired: "Visit local Valencia vet within 30 days of arrival.",
    };
  }

  const deadlineDate = addDaysToDate(arrivalDate, totalWindowDays);
  const daysElapsed = getDayDifference(arrivalDate, currentDate);
  const daysRemaining = totalWindowDays - daysElapsed;
  const percentageElapsed = Math.min(100, Math.max(0, Math.round((daysElapsed / totalWindowDays) * 100)));

  let status: DeadlineCountdownResult["status"] = "healthy";
  if (daysRemaining < 0) {
    status = "expired";
  } else if (daysRemaining <= 5) {
    status = "critical";
  } else if (daysRemaining <= 10) {
    status = "urgent";
  }

  return {
    title: "RIVIA Valencian Animal Register Registration",
    legalBasis: "Valencian Law 2/2023 Animal Protection",
    startDate: arrivalDate,
    deadlineDate,
    totalWindowDays,
    daysElapsed,
    daysRemaining,
    percentageElapsed,
    status,
    actionRequired:
      status === "expired"
        ? "Overdue! Take pet passport & microchip to Valencia vet immediately."
        : `Register microchip in RIVIA database with Spanish vet within ${daysRemaining} days.`,
  };
}

/**
 * Calculates Rabies 21-day quarantine validity under EU Regulation 576/2013.
 */
export function calculateRabiesQuarantineStatus(params: {
  vaccinationDate: string;
  targetTravelDate: string;
}): RabiesComplianceResult {
  const { vaccinationDate, targetTravelDate } = params;

  const validFromDate = addDaysToDate(vaccinationDate, 21);
  const daysSinceVaccination = getDayDifference(vaccinationDate, targetTravelDate);
  const daysRemainingForValidity = Math.max(0, 21 - daysSinceVaccination);
  const isValidForTravel = daysSinceVaccination >= 21;

  return {
    title: "Rabies Primary Vaccination 21-Day Waiting Rule",
    legalBasis: "EU Regulation (EU) No 576/2013 Annex III",
    vaccinationDate,
    targetTravelDate,
    validFromDate,
    daysSinceVaccination,
    daysRemainingForValidity,
    isValidForTravel,
    status: isValidForTravel ? "valid" : "quarantine_pending",
    actionRequired: isValidForTravel
      ? "Fully compliant for international transit across Poland, Germany, France, and Spain."
      : `Cannot travel until ${validFromDate} (${daysRemainingForValidity} days remaining in quarantine).`,
  };
}

/**
 * Aggregates all legal and document countdown statuses.
 */
export function calculateDossierDeadlines(params: {
  empadronamientoDate?: string | null;
  arrivalDate?: string | null;
  rabiesVaccinationDate?: string;
  targetTravelDate?: string;
  currentDate?: string;
}): FullDossierStatus {
  const {
    empadronamientoDate,
    arrivalDate,
    rabiesVaccinationDate = "2026-06-10",
    targetTravelDate = getTripDeparture(computeSavedTrip(DEFAULT_TRIP_SETTINGS, [])).slice(0, 10),
    currentDate = new Date().toISOString().split("T")[0],
  } = params;

  const dgtModelo06 = calculateDgtModelo06Countdown({ empadronamientoDate, currentDate });
  const riviaPetRegister = calculateRiviaRegistrationCountdown({ arrivalDate, currentDate });
  const rabiesCompliance = calculateRabiesQuarantineStatus({
    vaccinationDate: rabiesVaccinationDate,
    targetTravelDate,
  });

  const padronFreshness: DeadlineCountdownResult = {
    title: "Certificado de Empadronamiento Freshness (< 90 Days)",
    legalBasis: "DGT & Spanish Administrative Procedure Act",
    startDate: empadronamientoDate || null,
    deadlineDate: empadronamientoDate ? addDaysToDate(empadronamientoDate, 90) : null,
    totalWindowDays: 90,
    daysElapsed: empadronamientoDate ? getDayDifference(empadronamientoDate, currentDate) : 0,
    daysRemaining: empadronamientoDate ? 90 - getDayDifference(empadronamientoDate, currentDate) : 90,
    percentageElapsed: empadronamientoDate ? Math.round((getDayDifference(empadronamientoDate, currentDate) / 90) * 100) : 0,
    status: empadronamientoDate ? "healthy" : "not_started",
    actionRequired: "Valid for 90 days for vehicle matriculation and NIE registration.",
  };

  const allCriticalDocumentsValid =
    dgtModelo06.status !== "expired" &&
    riviaPetRegister.status !== "expired" &&
    rabiesCompliance.isValidForTravel;

  return {
    dgtModelo06,
    riviaPetRegister,
    rabiesCompliance,
    padronFreshness,
    allCriticalDocumentsValid,
  };
}
