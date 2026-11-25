/**
 * RIVIA Pet Register & Municipal Dog License Domain Calculator
 * Evaluates Valencian Ley 2/2023 30-day statutory countdown, microchip validation,
 * fee estimations, 7-step registration checklist, and Valencia vet directory.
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
  colegiadoNumber?: string;
  address: string;
  district: string;
  city: string;
  phone: string;
  is24hEmergency: boolean;
  services: string[];
  schedule: string;
  googleMapsUrl: string;
}

export interface RiviaDossierData {
  referenceCode: string;
  generatedDate: string;
  arrivalDate: string;
  registrationCompletedDate?: string;
  pet: RiviaPetProfile;
  owner: RiviaOwnerProfile;
  selectedClinic: RiviaVetClinic;
  hasEmpadronamiento: boolean;
  padronIssuedDate?: string;
}

export interface RiviaCountdownResult {
  arrivalDate: string;
  deadlineDate: string;
  currentDate: string;
  totalWindowDays: number;
  daysElapsed: number;
  daysRemaining: number;
  percentageElapsed: number;
  status: "healthy" | "urgent" | "critical" | "expired" | "completed";
  actionRequired: string;
  isOverdue: boolean;
  statutoryBasis: string;
}

export interface RiviaChecklistStep {
  stepNumber: number;
  id: string;
  title: string;
  authority: string;
  description: string;
  isCompleted: boolean;
  isRequired: boolean;
  officialUrl?: string;
  estimatedFeeEur?: number;
}

export interface RiviaFeeBreakdown {
  veterinaryRiviaFeeEur: number;
  municipalCensoFeeEur: number;
  totalEstimatedFeeEur: number;
}

export interface RiviaValidationResult {
  canProceed: boolean;
  missingFields: string[];
  warnings: string[];
  blockerMessage?: string;
}

export type RiviaRegistrationStatus = RiviaCountdownResult["status"];
export type RiviaChecklistItem = RiviaChecklistStep;
export type ValenciaVeterinaryClinic = RiviaVetClinic;

export interface MicrochipValidationResult {
  valid: boolean;
  formatted: string;
  error?: string;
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
    colegiadoNumber: "ICOVV-COL-1428",
    address: "Carrer de Cadis 56, 46006 València",
    district: "Ruzafa (L'Eixample)",
    city: "València",
    phone: "+34 96 380 68 51",
    is24hEmergency: false,
    services: [
      "RIVIA Official Registration",
      "General Consultations",
      "Vaccinations",
      "EU Passport Validation",
    ],
    schedule: "Mon–Fri: 10:00–14:00, 17:00–20:00 | Sat: 10:30–13:30",
    googleMapsUrl: "https://maps.google.com/?q=Clinica+Veterinaria+Ruzafa+Valencia",
  },
  {
    id: "vet-vet33",
    name: "Vet 33 Clínica Veterinaria",
    colegiadoNumber: "ICOVV-COL-1892",
    address: "Carrer del Literat Azorín 33, 46006 València",
    district: "Ruzafa (L'Eixample)",
    city: "València",
    phone: "+34 96 341 89 95",
    is24hEmergency: false,
    services: [
      "RIVIA Registry Collaborator",
      "Preventive Medicine",
      "Surgery",
      "Clinical Pathology",
    ],
    schedule: "Mon–Fri: 09:30–20:30 | Sat: 10:00–14:00",
    googleMapsUrl: "https://maps.google.com/?q=Vet+33+Valencia",
  },
  {
    id: "vet-ucv-hospital",
    name: "Hospital Veterinario UCV (Universidad Católica de Valencia)",
    colegiadoNumber: "ICOVV-HOSP-002",
    address: "Calle Guillem de Castro 94, 46001 València",
    district: "El Botànic (Extramurs)",
    city: "València",
    phone: "+34 96 363 74 12",
    is24hEmergency: true,
    services: [
      "24/7 ICU & Emergency",
      "RIVIA Registration & Microchip Reading",
      "Specialized Imaging",
      "Internal Medicine",
    ],
    schedule: "Open 24 Hours / 365 Days",
    googleMapsUrl: "https://maps.google.com/?q=Hospital+Veterinario+UCV+Valencia",
  },
  {
    id: "vet-gran-via",
    name: "Clínica Veterinaria Gran Vía",
    colegiadoNumber: "ICOVV-COL-1104",
    address: "Gran Vía de les Germanies 23, 46006 València",
    district: "Gran Vía (L'Eixample)",
    city: "València",
    phone: "+34 96 341 12 88",
    is24hEmergency: false,
    services: [
      "RIVIA Certified Center",
      "Cardiology",
      "Diagnostics",
      "Travel Health Pass",
    ],
    schedule: "Mon–Fri: 10:00–20:00 | Sat: 10:00–13:30",
    googleMapsUrl: "https://maps.google.com/?q=Clinica+Veterinaria+Gran+Via+Valencia",
  },
  {
    id: "vet-benimaclet",
    name: "Clínica Veterinaria Benimaclet",
    colegiadoNumber: "ICOVV-COL-1645",
    address: "Carrer del Baró de San Petrillo 34, 46020 València",
    district: "Benimaclet",
    city: "València",
    phone: "+34 96 369 12 34",
    is24hEmergency: false,
    services: [
      "RIVIA Registration Collaborator",
      "Microchipping",
      "Rabies Prophylaxis",
      "Pet Health Certificates",
    ],
    schedule: "Mon–Fri: 10:00–13:30, 17:00–20:00 | Sat: 10:30–13:30",
    googleMapsUrl: "https://maps.google.com/?q=Clinica+Veterinaria+Benimaclet+Valencia",
  },
  {
    id: "vet-valencia-sur",
    name: "Hospital Veterinario Valencia Sur (24h Referral)",
    colegiadoNumber: "ICOVV-HOSP-001",
    address: "Avinguda de Picassent 28, 46460 Silla (València)",
    district: "Metropolitan South (Silla)",
    city: "Silla / València",
    phone: "+34 96 120 38 05",
    is24hEmergency: true,
    services: [
      "24/7 Trauma Referral Hospital",
      "Advanced Surgery & ICU",
      "RIVIA Registration Protocols",
      "CT/MRI",
    ],
    schedule: "Open 24 Hours / 365 Days",
    googleMapsUrl: "https://maps.google.com/?q=Hospital+Veterinario+Valencia+Sur",
  },
];

export const RIVIA_STATUTORY_WINDOW_DAYS = 30;
export const RIVIA_VET_FEE_ESTIMATE_EUR = 25.0;
export const VALENCIA_CENSO_CANINO_FEE_EUR = 14.43;

const RIVIA_STEP_TEXT: Record<Language, { title: string; description: string }[]> = {
  en: [
    { title: "Vet reads the microchip", description: "An authorised vet scans the 15-digit ISO 11784/11785 microchip in the pet's neck to check that the number matches." },
    { title: "Vet checks the EU pet passport and rabies vaccine", description: "The vet checks the Polish EU pet passport and the date of the last rabies vaccine." },
    { title: "Owner shows ID and address", description: "The owner shows an EU passport or NIE, the Spanish home address and a +34 phone number for the lost-pet search network." },
    { title: "Sign the RIVIA request (Solicitud de Alta / Transferencia)", description: "The owner and the vet sign the official request form, and the vet adds the clinic stamp." },
    { title: "Vet enters the details in RIVIA", description: "The vet enters the pet and owner details in the regional RIVIA system within 2 working days." },
    { title: "You receive the DIRA certificate", description: "The owner receives the DIRA (Documento de Identificación y Registro Animal), which confirms the registration in Valencia." },
    { title: "Register the dog with the city (Censo canino)", description: "Apply online for 'Inscripción de perros en el Censo canino municipal' to get the official city collar tag." },
  ],
  pl: [
    { title: "Weterynarz odczytuje mikroczip", description: "Uprawniony weterynarz skanuje 15-cyfrowy mikroczip ISO 11784/11785 na szyi zwierzęcia i sprawdza, czy numer się zgadza." },
    { title: "Weterynarz sprawdza paszport UE i szczepienie na wściekliznę", description: "Weterynarz sprawdza polski paszport UE zwierzęcia i datę ostatniego szczepienia na wściekliznę." },
    { title: "Pokaż dokument tożsamości i adres", description: "Osoba zgłaszająca pokazuje paszport UE lub NIE, adres zamieszkania w Hiszpanii i numer telefonu +34 dla sieci poszukiwania zaginionych zwierząt." },
    { title: "Podpisz wniosek RIVIA (Solicitud de Alta / Transferencia)", description: "Osoba zgłaszająca i weterynarz podpisują oficjalny wniosek, a weterynarz przybija pieczątkę kliniki." },
    { title: "Weterynarz wpisuje dane do RIVIA", description: "Weterynarz wpisuje dane zwierzęcia i osoby zgłaszającej do regionalnego systemu RIVIA w ciągu 2 dni roboczych." },
    { title: "Otrzymujesz zaświadczenie DIRA", description: "Osoba zgłaszająca otrzymuje DIRA (Documento de Identificación y Registro Animal), które potwierdza rejestrację w Walencji." },
    { title: "Zarejestruj psa w mieście (Censo canino)", description: "Złóż online wniosek 'Inscripción de perros en el Censo canino municipal', aby dostać oficjalny miejski identyfikator na obrożę." },
  ],
};

const RIVIA_VALIDATION_TEXT: Record<Language, Record<"microchip" | "petPassport" | "ownerDocument" | "phone" | "address" | "padronPending" | "blocker", string>> = {
  en: {
    microchip: "Valid microchip number (15 digits, ISO 11784/11785)",
    petPassport: "EU pet passport number",
    ownerDocument: "Owner's ID document (passport or NIE)",
    phone: "Spanish contact phone for RIVIA emergencies",
    address: "Home address in the Valencian Community",
    padronPending: "Padrón certificate (Certificado de Empadronamiento) still missing: you will need it later for the city dog register.",
    blocker: "Some required details are missing for the RIVIA request with the vet.",
  },
  pl: {
    microchip: "Prawidłowy numer mikroczipa (15 cyfr, ISO 11784/11785)",
    petPassport: "Numer europejskiego paszportu zwierzęcia",
    ownerDocument: "Dokument tożsamości osoby zgłaszającej (paszport lub NIE)",
    phone: "Hiszpański numer telefonu do kontaktu w sprawach RIVIA",
    address: "Adres zamieszkania we Wspólnocie Walenckiej",
    padronPending: "Brak zaświadczenia o zameldowaniu (Certificado de Empadronamiento): będzie potrzebne później do miejskiego rejestru psów.",
    blocker: "Brakuje danych potrzebnych do wniosku RIVIA u weterynarza.",
  },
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
 * Validates ISO 11784/11785 15-digit microchip transponder format with structured diagnostics.
 */
export function validateMicrochip(microchip: string): MicrochipValidationResult {
  if (!microchip || typeof microchip !== "string") {
    return { valid: false, formatted: "", error: "Microchip number cannot be empty." };
  }
  const trimmed = microchip.trim();
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, formatted: trimmed, error: "Microchip must contain digits only." };
  }
  if (trimmed.length !== 15) {
    return { valid: false, formatted: trimmed, error: `Microchip must be exactly 15 digits (got ${trimmed.length}).` };
  }
  return { valid: true, formatted: trimmed };
}

/**
 * Validates ISO 11784/11785 15-digit microchip transponder format (boolean helper).
 */
export function validateMicrochipFormat(microchip: string): boolean {
  return validateMicrochip(microchip).valid;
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
  const statutoryBasis = "Ley 2/2023 de la Generalitat Valenciana (Art. 15)";

  const arrDate = new Date(arrivalDate);
  const curDate = new Date(currentDate);
  const deadlineDateObj = new Date(arrDate);
  deadlineDateObj.setUTCDate(deadlineDateObj.getUTCDate() + totalWindowDays);
  const deadlineDate = deadlineDateObj.toISOString().split("T")[0];

  if (registrationCompletedDate) {
    const elapsed = Math.round(
      (new Date(registrationCompletedDate).getTime() - arrDate.getTime()) /
        (1000 * 60 * 60 * 24)
    );
    return {
      arrivalDate,
      deadlineDate,
      currentDate,
      totalWindowDays,
      daysElapsed: Math.max(0, elapsed),
      daysRemaining: 0,
      percentageElapsed: 100,
      status: "completed",
      actionRequired: "RIVIA registration completed with authorized veterinarian.",
      isOverdue: false,
      statutoryBasis,
    };
  }

  const diffTime = curDate.getTime() - arrDate.getTime();
  const daysElapsed = Math.max(0, Math.round(diffTime / (1000 * 60 * 60 * 24)));
  const daysRemaining = totalWindowDays - daysElapsed;
  const percentageElapsed = Math.min(
    100,
    Math.max(0, Math.round((daysElapsed / totalWindowDays) * 100))
  );

  let status: RiviaCountdownResult["status"] = "healthy";
  let actionRequired = `Attend collaborating vet within ${daysRemaining} days to register microchip in RIVIA.`;

  if (daysRemaining < 0) {
    status = "expired";
    actionRequired =
      "Statutory 30-day window expired! Register immediately at a Valencia vet to avoid municipal fines.";
  } else if (daysRemaining <= 5) {
    status = "critical";
    actionRequired = `Critical deadline! Only ${daysRemaining} days left to register at an authorized clinic.`;
  } else if (daysRemaining <= 10) {
    status = "urgent";
    actionRequired = `Urgent: ${daysRemaining} days remaining in statutory RIVIA registration window.`;
  }

  return {
    arrivalDate,
    deadlineDate,
    currentDate,
    totalWindowDays,
    daysElapsed,
    daysRemaining: Math.max(0, daysRemaining),
    percentageElapsed,
    status,
    actionRequired,
    isOverdue: daysRemaining < 0,
    statutoryBasis,
  };
}

/**
 * Calculates estimated veterinary registration and municipal census fees.
 */
export function calculateRiviaRegistrationFees(
  includeMunicipalCensus: boolean = true
): RiviaFeeBreakdown {
  const veterinaryRiviaFeeEur = RIVIA_VET_FEE_ESTIMATE_EUR;
  const municipalCensoFeeEur = includeMunicipalCensus
    ? VALENCIA_CENSO_CANINO_FEE_EUR
    : 0.0;
  const totalEstimatedFeeEur =
    Math.round((veterinaryRiviaFeeEur + municipalCensoFeeEur) * 100) / 100;

  return {
    veterinaryRiviaFeeEur,
    municipalCensoFeeEur,
    totalEstimatedFeeEur,
  };
}

/**
 * Validates prerequisite criteria for RIVIA veterinary transfer submission.
 */
export function validateRiviaPrerequisites(
  dossier: RiviaDossierData,
  language: Language = "en"
): RiviaValidationResult {
  const text = RIVIA_VALIDATION_TEXT[language];
  const missingFields: string[] = [];
  const warnings: string[] = [];

  if (!validateMicrochipFormat(dossier.pet.microchipNumber)) {
    missingFields.push(text.microchip);
  }
  const requiredTextFields: [string, string][] = [
    [dossier.pet.passportNumber, text.petPassport],
    [dossier.owner.docNumber, text.ownerDocument],
    [dossier.owner.phone, text.phone],
    [dossier.owner.addressValencia, text.address],
  ];
  for (const [value, label] of requiredTextFields) {
    if (!value?.trim()) {
      missingFields.push(label);
    }
  }

  if (!dossier.hasEmpadronamiento) {
    warnings.push(text.padronPending);
  }

  const canProceed = missingFields.length === 0;
  const blockerMessage = !canProceed ? text.blocker : undefined;

  return {
    canProceed,
    missingFields,
    warnings,
    blockerMessage,
  };
}

/**
 * Generates the full 7-step RIVIA microchip transfer and municipal license checklist.
 */
export function getRiviaTransferChecklist(
  dossier?: Partial<RiviaDossierData>,
  language: Language = "en"
): RiviaChecklistStep[] {
  const isRegistered = Boolean(dossier?.registrationCompletedDate);
  const text = RIVIA_STEP_TEXT[language];

  return [
    {
      stepNumber: 1,
      id: "step-chip-scan",
      ...text[0],
      authority: "Collaborating Veterinary Clinic (ICOVV)",
      isCompleted: isRegistered,
      isRequired: true,
      estimatedFeeEur: 0.0,
    },
    {
      stepNumber: 2,
      id: "step-passport-rabies",
      ...text[1],
      authority: "Official EU Veterinary Inspection",
      isCompleted: isRegistered,
      isRequired: true,
      estimatedFeeEur: 0.0,
    },
    {
      stepNumber: 3,
      id: "step-owner-identification",
      ...text[2],
      authority: "RIVIA Database Operator",
      isCompleted: isRegistered,
      isRequired: true,
      estimatedFeeEur: 0.0,
    },
    {
      stepNumber: 4,
      id: "step-sign-transfer-form",
      ...text[3],
      authority: "Consell Valencià de Col·legis Veterinaris (CVCV)",
      isCompleted: isRegistered,
      isRequired: true,
      estimatedFeeEur: RIVIA_VET_FEE_ESTIMATE_EUR,
    },
    {
      stepNumber: 5,
      id: "step-telematic-entry",
      ...text[4],
      authority: "RIVIA Platform (https://www.rivia.org)",
      isCompleted: isRegistered,
      isRequired: true,
      officialUrl: "https://www.rivia.org",
      estimatedFeeEur: 0.0,
    },
    {
      stepNumber: 6,
      id: "step-receive-dira",
      ...text[5],
      authority: "Generalitat Valenciana & CVCV",
      isCompleted: isRegistered,
      isRequired: true,
      estimatedFeeEur: 0.0,
    },
    {
      stepNumber: 7,
      id: "step-municipal-censo",
      ...text[6],
      authority: "Ajuntament de València (Sede Electrónica)",
      isCompleted: false,
      isRequired: true,
      officialUrl: "https://sede.valencia.es",
      estimatedFeeEur: VALENCIA_CENSO_CANINO_FEE_EUR,
    },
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
 * Builds default canonical RIVIA dossier data.
 */
export function getDefaultRiviaDossier(
  partnerKey: "Patryk" | "Marlena",
  arrivalDate: string,
  pet?: Parameters<typeof riviaPetFrom>[0]
): RiviaDossierData {
  const isMarlena = partnerKey === "Marlena";
  const printDate = new Date().toISOString().split("T")[0];

  return {
    referenceCode: `RIVIA-TRA-${printDate.replace(/-/g, "")}`,
    generatedDate: printDate,
    arrivalDate,
    pet: riviaPetFrom(pet),
    owner: {
      fullName: isMarlena ? "Marlena" : "Patryk Wieczorek",
      docType: "PASSPORT",
      docNumber: isMarlena ? "EK4829104" : "EA7291048",
      nationality: "Polaca (UE)",
      phone: "+34 611 234 567",
      email: isMarlena ? "marlena@example.com" : "patryk@example.com",
      addressValencia: "Carrer del Pintor Salvador Abril 24, pta 4",
      postalCode: "46005",
      neighborhood: "Ruzafa",
      district: "L'Eixample",
    },
    selectedClinic: CENTRAL_VALENCIA_VET_CLINICS[0], // Clinica Veterinaria Ruzafa
    hasEmpadronamiento: false,
  };
}

/**
 * Interface contract alias for 30-day statutory countdown calculation.
 */
export function calculateRiviaCountdown(
  arrivalDate: string,
  currentDate?: string
): RiviaCountdownResult {
  return calculateRiviaStatutoryCountdown({ arrivalDate, currentDate });
}

/**
 * Interface contract alias for RIVIA fee breakdown.
 */
export function calculateRiviaFees(
  includeMunicipalLicense: boolean = true
): RiviaFeeBreakdown {
  return calculateRiviaRegistrationFees(includeMunicipalLicense);
}

/**
 * Interface contract alias for RIVIA 7-step checklist.
 */
export function getRiviaChecklist(
  currentStatus?: RiviaRegistrationStatus | Partial<RiviaDossierData>
): RiviaChecklistStep[] {
  if (typeof currentStatus === "string") {
    const isCompleted = currentStatus === "completed";
    return getRiviaTransferChecklist(
      isCompleted ? { registrationCompletedDate: "completed" } : undefined
    );
  }
  return getRiviaTransferChecklist(currentStatus);
}

/**
 * Interface contract alias for Central Valencia veterinary clinics directory.
 */
export function getValenciaVeterinaryClinics(
  districtFilter?: string
): RiviaVetClinic[] {
  return getCentralValenciaVetClinics(districtFilter);
}

