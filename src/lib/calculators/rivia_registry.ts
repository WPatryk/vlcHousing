/**
 * RIVIA Pet Register Domain Calculator
 * Evaluates Valencian Ley 2/2023 30-day statutory countdown, microchip validation,
 * fee estimations, 6-step registration checklist, and Valencia vet directory.
 */

import type { Language } from "@/lib/i18n/translations";

export interface RiviaPetProfile {
  name: string;
  species: "Felina";
  breed: string;
  sex: "Macho" | "Hembra" | "";
  neutered?: boolean;
  dateOfBirth: string;
  color: string;
  microchipNumber: string;
  microchipImplantDate: string;
  microchipLocation: string;
  passportNumber: string;
  rabiesVaccineName: string;
  rabiesVaccinationDate: string;
  rabiesValidUntilDate: string;
  isBooster: boolean;
}

export interface RiviaOwnerProfile {
  fullName: string;
  docType: "PASSPORT" | "NIE";
  docNumber: string;
  nationality: string;
  phone: string;
  email: string;
  addressValencia: string;
  postalCode: string;
  neighborhood: string;
  district: string;
}

export interface RiviaVetClinic {
  id: string;
  name: string;
  address: string;
  district: string;
  city: string;
  phone: string;
  is24hEmergency: boolean;
  schedule: string;
}

export interface RiviaDossierData {
  referenceCode: string;
  generatedDate: string;
  arrivalDate: string;
  pet: RiviaPetProfile;
  owner: RiviaOwnerProfile;
  selectedClinic: RiviaVetClinic;
  hasEmpadronamiento: boolean;
}

export interface RiviaCountdownResult {
  arrivalDate: string;
  deadlineDate: string;
  daysRemaining: number;
  percentageElapsed: number;
  status: "healthy" | "urgent" | "critical" | "expired" | "completed";
}

export interface RiviaChecklistStep {
  stepNumber: number;
  id: string;
  title: string;
  authority: string;
  description: string;
  officialUrl?: string;
}

export interface RiviaFeeBreakdown {
  veterinaryRiviaFeeEur: number;
  totalEstimatedFeeEur: number;
}

export interface RiviaValidationResult {
  warnings: string[];
}

/** The RIVIA request prints what Casita knows about the cat; the vet fills in the rest by hand. */
export function riviaPetFrom(pet?: { name: string; chipNumber: string | null; chipOn: string | null; rabiesOn: string | null; rabiesValidUntil: string | null; isRabiesBooster: boolean }): RiviaPetProfile {
  return {
    name: pet?.name ?? "",
    species: "Felina",
    breed: "",
    sex: "",
    dateOfBirth: "",
    color: "",
    microchipNumber: pet?.chipNumber ?? "",
    microchipImplantDate: pet?.chipOn ?? "",
    microchipLocation: "",
    passportNumber: "",
    rabiesVaccineName: "",
    rabiesVaccinationDate: pet?.rabiesOn ?? "",
    rabiesValidUntilDate: pet?.rabiesValidUntil ?? "",
    isBooster: pet?.isRabiesBooster ?? false,
  };
}

export const CENTRAL_VALENCIA_VET_CLINICS: RiviaVetClinic[] = [
  {
    id: "vet-ruzafa",
    name: "Clínica Veterinaria Ruzafa",
    address: "Carrer de Cadis 56, 46006 València",
    district: "Ruzafa (L'Eixample)",
    city: "València",
    phone: "+34 96 380 68 51",
    is24hEmergency: false,
    schedule: "Mon–Fri: 10:00–14:00, 17:00–20:00 | Sat: 10:30–13:30",
  },
  {
    id: "vet-vet33",
    name: "Vet 33 Clínica Veterinaria",
    address: "Carrer del Literat Azorín 33, 46006 València",
    district: "Ruzafa (L'Eixample)",
    city: "València",
    phone: "+34 96 341 89 95",
    is24hEmergency: false,
    schedule: "Mon–Fri: 09:30–20:30 | Sat: 10:00–14:00",
  },
  {
    id: "vet-ucv-hospital",
    name: "Hospital Veterinario UCV (Universidad Católica de Valencia)",
    address: "Calle Guillem de Castro 94, 46001 València",
    district: "El Botànic (Extramurs)",
    city: "València",
    phone: "+34 96 363 74 12",
    is24hEmergency: true,
    schedule: "Open 24 Hours / 365 Days",
  },
  {
    id: "vet-gran-via",
    name: "Clínica Veterinaria Gran Vía",
    address: "Gran Vía de les Germanies 23, 46006 València",
    district: "Gran Vía (L'Eixample)",
    city: "València",
    phone: "+34 96 341 12 88",
    is24hEmergency: false,
    schedule: "Mon–Fri: 10:00–20:00 | Sat: 10:00–13:30",
  },
  {
    id: "vet-benimaclet",
    name: "Clínica Veterinaria Benimaclet",
    address: "Carrer del Baró de San Petrillo 34, 46020 València",
    district: "Benimaclet",
    city: "València",
    phone: "+34 96 369 12 34",
    is24hEmergency: false,
    schedule: "Mon–Fri: 10:00–13:30, 17:00–20:00 | Sat: 10:30–13:30",
  },
  {
    id: "vet-valencia-sur",
    name: "Hospital Veterinario Valencia Sur (24h Referral)",
    address: "Avinguda de Picassent 28, 46460 Silla (València)",
    district: "Metropolitan South (Silla)",
    city: "Silla / València",
    phone: "+34 96 120 38 05",
    is24hEmergency: true,
    schedule: "Open 24 Hours / 365 Days",
  },
];

export const RIVIA_STATUTORY_WINDOW_DAYS = 30;
export const RIVIA_VET_FEE_ESTIMATE_EUR = 25.0;

const RIVIA_STEP_TEXT: Record<Language, { title: string; authority: string; description: string }[]> = {
  en: [
    { title: "Vet reads the microchip", authority: "Collaborating Veterinary Clinic (ICOVV)", description: "An authorised vet scans the 15-digit ISO 11784/11785 microchip in the pet's neck to check that the number matches." },
    { title: "Vet checks the EU pet passport and rabies vaccine", authority: "Official EU Veterinary Inspection", description: "The vet checks the Polish EU pet passport and the date of the last rabies vaccine." },
    { title: "Owner shows ID and address", authority: "RIVIA Database Operator", description: "The owner shows an EU passport or NIE, the Spanish home address and a +34 phone number for the lost-pet search network." },
    { title: "Sign the RIVIA request (Solicitud de Alta / Transferencia)", authority: "Consell Valencià de Col·legis Veterinaris (CVCV)", description: "The owner and the vet sign the official request form, and the vet adds the clinic stamp." },
    { title: "Vet enters the details in RIVIA", authority: "RIVIA Platform (https://www.rivia.org)", description: "The vet enters the pet and owner details in the regional RIVIA system within 2 working days." },
    { title: "You receive the DIRA certificate", authority: "Generalitat Valenciana & CVCV", description: "The owner receives the DIRA (Documento de Identificación y Registro Animal), which confirms the registration in Valencia." },
  ],
  pl: [
    { title: "Weterynarz odczytuje mikroczip", authority: "Współpracująca klinika weterynaryjna (ICOVV)", description: "Uprawniony weterynarz skanuje 15-cyfrowy mikroczip ISO 11784/11785 na szyi zwierzęcia i sprawdza, czy numer się zgadza." },
    { title: "Weterynarz sprawdza paszport UE i szczepienie na wściekliznę", authority: "Urzędowa kontrola weterynaryjna UE", description: "Weterynarz sprawdza polski paszport UE zwierzęcia i datę ostatniego szczepienia na wściekliznę." },
    { title: "Pokaż dokument tożsamości i adres", authority: "Operator bazy RIVIA", description: "Osoba zgłaszająca pokazuje paszport UE lub NIE, adres zamieszkania w Hiszpanii i numer telefonu +34 dla sieci poszukiwania zaginionych zwierząt." },
    { title: "Podpisz wniosek RIVIA (Solicitud de Alta / Transferencia)", authority: "Consell Valencià de Col·legis Veterinaris (CVCV)", description: "Osoba zgłaszająca i weterynarz podpisują oficjalny wniosek, a weterynarz przybija pieczątkę kliniki." },
    { title: "Weterynarz wpisuje dane do RIVIA", authority: "Platforma RIVIA (https://www.rivia.org)", description: "Weterynarz wpisuje dane zwierzęcia i osoby zgłaszającej do regionalnego systemu RIVIA w ciągu 2 dni roboczych." },
    { title: "Otrzymujesz zaświadczenie DIRA", authority: "Generalitat Valenciana & CVCV", description: "Osoba zgłaszająca otrzymuje DIRA (Documento de Identificación y Registro Animal), które potwierdza rejestrację w Walencji." },
  ],
};

const PADRON_PENDING_TEXT: Record<Language, string> = {
  en: "Bring the padrón certificate (Certificado de Empadronamiento) to the vet.",
  pl: "Zabierz do weterynarza zaświadczenie o zameldowaniu (Certificado de Empadronamiento).",
};

const CLINIC_SCHEDULE_PL: Record<string, string> = {
  "Mon–Fri: 10:00–14:00, 17:00–20:00 | Sat: 10:30–13:30": "pon.–pt.: 10:00–14:00, 17:00–20:00 | sob.: 10:30–13:30",
  "Mon–Fri: 09:30–20:30 | Sat: 10:00–14:00": "pon.–pt.: 09:30–20:30 | sob.: 10:00–14:00",
  "Open 24 Hours / 365 Days": "Czynne całą dobę, 365 dni w roku",
  "Mon–Fri: 10:00–20:00 | Sat: 10:00–13:30": "pon.–pt.: 10:00–20:00 | sob.: 10:00–13:30",
  "Mon–Fri: 10:00–13:30, 17:00–20:00 | Sat: 10:30–13:30": "pon.–pt.: 10:00–13:30, 17:00–20:00 | sob.: 10:30–13:30",
};

export function localizeClinicSchedule(schedule: string, language: Language): string {
  return language === "pl" ? CLINIC_SCHEDULE_PL[schedule] ?? schedule : schedule;
}

/**
 * Validates ISO 11784/11785 15-digit microchip transponder format.
 */
export function validateMicrochipFormat(microchip: string): boolean {
  return typeof microchip === "string" && /^\d{15}$/.test(microchip.trim());
}

/**
 * Calculates statutory 30-day countdown timer from physical arrival date.
 */
export function calculateRiviaStatutoryCountdown(params: {
  arrivalDate: string;
  currentDate?: string;
  registrationCompletedDate?: string;
}): RiviaCountdownResult {
  const {
    arrivalDate,
    currentDate = new Date().toISOString().split("T")[0],
    registrationCompletedDate,
  } = params;

  const totalWindowDays = RIVIA_STATUTORY_WINDOW_DAYS;

  const arrDate = new Date(arrivalDate);
  const curDate = new Date(currentDate);
  const deadlineDateObj = new Date(arrDate);
  deadlineDateObj.setUTCDate(deadlineDateObj.getUTCDate() + totalWindowDays);
  const deadlineDate = deadlineDateObj.toISOString().split("T")[0];

  if (registrationCompletedDate) {
    return { arrivalDate, deadlineDate, daysRemaining: 0, percentageElapsed: 100, status: "completed" };
  }

  const diffTime = curDate.getTime() - arrDate.getTime();
  const daysElapsed = Math.max(0, Math.round(diffTime / (1000 * 60 * 60 * 24)));
  const daysRemaining = totalWindowDays - daysElapsed;
  const percentageElapsed = Math.min(
    100,
    Math.max(0, Math.round((daysElapsed / totalWindowDays) * 100))
  );

  let status: RiviaCountdownResult["status"] = "healthy";
  if (daysRemaining < 0) {
    status = "expired";
  } else if (daysRemaining <= 5) {
    status = "critical";
  } else if (daysRemaining <= 10) {
    status = "urgent";
  }

  return {
    arrivalDate,
    deadlineDate,
    daysRemaining: Math.max(0, daysRemaining),
    percentageElapsed,
    status,
  };
}

/**
 * Estimated vet registration fee; a cat has no city register fee (the Censo canino is for dogs).
 */
export function calculateRiviaRegistrationFees(): RiviaFeeBreakdown {
  return {
    veterinaryRiviaFeeEur: RIVIA_VET_FEE_ESTIMATE_EUR,
    totalEstimatedFeeEur: RIVIA_VET_FEE_ESTIMATE_EUR,
  };
}

/**
 * Validates prerequisite criteria for RIVIA veterinary transfer submission.
 */
export function validateRiviaPrerequisites(
  dossier: RiviaDossierData,
  language: Language = "en"
): RiviaValidationResult {
  return { warnings: dossier.hasEmpadronamiento ? [] : [PADRON_PENDING_TEXT[language]] };
}

/**
 * Generates the full 6-step RIVIA microchip transfer checklist.
 */
export function getRiviaTransferChecklist(language: Language = "en"): RiviaChecklistStep[] {
  const text = RIVIA_STEP_TEXT[language];

  return [
    { stepNumber: 1, id: "step-chip-scan", ...text[0] },
    { stepNumber: 2, id: "step-passport-rabies", ...text[1] },
    { stepNumber: 3, id: "step-owner-identification", ...text[2] },
    { stepNumber: 4, id: "step-sign-transfer-form", ...text[3] },
    { stepNumber: 5, id: "step-telematic-entry", ...text[4], officialUrl: "https://www.rivia.org" },
    { stepNumber: 6, id: "step-receive-dira", ...text[5] },
  ];
}

/**
 * Returns veterinary clinics filtered by district or all clinics.
 */
export function getCentralValenciaVetClinics(
  districtFilter?: string
): RiviaVetClinic[] {
  if (!districtFilter || districtFilter === "all") {
    return CENTRAL_VALENCIA_VET_CLINICS;
  }
  return CENTRAL_VALENCIA_VET_CLINICS.filter((c) =>
    c.district.toLowerCase().includes(districtFilter.toLowerCase())
  );
}

/**
 * Builds default canonical RIVIA dossier data. Casita stores no owner details, so every owner field starts blank.
 */
export function getDefaultRiviaDossier(
  arrivalDate: string,
  pet?: Parameters<typeof riviaPetFrom>[0]
): RiviaDossierData {
  const printDate = new Date().toISOString().split("T")[0];

  return {
    referenceCode: `RIVIA-TRA-${printDate.replace(/-/g, "")}`,
    generatedDate: printDate,
    arrivalDate,
    pet: riviaPetFrom(pet),
    owner: {
      fullName: "",
      docType: "PASSPORT",
      docNumber: "",
      nationality: "",
      phone: "",
      email: "",
      addressValencia: "",
      postalCode: "",
      neighborhood: "",
      district: "",
    },
    selectedClinic: CENTRAL_VALENCIA_VET_CLINICS[0], // Clinica Veterinaria Ruzafa
    hasEmpadronamiento: false,
  };
}

