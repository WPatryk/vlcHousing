/**
 * Cita Previa Assistant & Padrón / EX-18 Government Dossier Engine
 * Handles Empadronamiento (Ajuntament de València), NIE Verde / EX-18 (Policía Nacional),
 * prerequisite gating chains, Tasa 790 Código 012 fee tracking, and statutory deadline timers.
 */

export const TASA_790_012_FEE_EUR = 12.0;

export const OFFICIAL_CITA_PREVIA_PORTALS = {
  valenciaSedePadron: "https://sede.valencia.es/sede/registro/procedimiento/EX.PD.05",
  valenciaSedeGeneral: "https://sede.valencia.es",
  policiaNacionalNieVerde: "https://sede.administracionespublicas.gob.es/icpplus/citar?comisaria=valencia",
  tasa790012: "https://sede.policia.gob.es/Tasa790_012/",
  fnmtDigitalCert: "https://www.sede.fnmt.gob.es",
  dgtCitaPrevia: "https://sede.dgt.gob.es/es/otros-tramites/cita-previa-jefaturas/",
};

export interface ApplicantData {
  id: string;
  partnerKey: "Patryk" | "Marlena";
  fullName: string;
  docType: "PASSPORT" | "DNI_NIE";
  docNumber: string;
  nationality: string;
  birthDate: string;
  birthPlace: string;
  addressValencia: string;
  postalCode: string;
  phone: string;
  email: string;
  economicActivity: "remote_b2b" | "employee" | "student" | "non_active";
  liquidFundsEur: number;
  healthInsuranceType: "ekuz_s1" | "private_no_copay";
  healthInsuranceProvider?: string;
}

export interface PadronDossierData {
  dwellingAddress: string;
  neighborhood: string;
  district: string;
  cadastralReference: string;
  landlordName: string;
  landlordDocNumber: string;
  landlordPhone: string;
  leaseStartDate: string;
  leaseDurationMonths: number;
  monthlyRentEur: number;
  applicants: ApplicantData[];
  submissionOffice: string;
  officialFormCode: string;
  portalUrl: string;
  notes?: string;
}

export interface Ex18DossierData {
  applicant: ApplicantData;
  padronIssuedDate?: string;
  isPadronCompleted: boolean;
  tasa790Status: "pending" | "form_generated" | "paid_at_bank";
  tasa790FeeEur: number;
  tasa790Nrc?: string;
  bankPaymentReceiptNumber?: string;
  submissionOffice: string;
  officialFormCode: string;
  portalUrl: string;
  appointmentDate?: string;
  appointmentTime?: string;
}

export interface PrerequisiteGatingResult {
  canProceed: boolean;
  missingPrerequisites: string[];
  blockerMessage?: string;
  warnings: string[];
  remainingExemptionDays?: number;
  isExpired?: boolean;
}

export interface Tasa790Step {
  stepNumber: number;
  title: string;
  description: string;
  officialUrl?: string;
}

export interface Tasa790Checklist {
  formCode: string;
  trámiteTitle: string;
  feePerApplicantEur: number;
  applicantsCount: number;
  totalFeeEur: number;
  steps: Tasa790Step[];
  participatingBanks: string[];
}

export interface BureaucracyTimelineDeadlines {
  arrivalDate: string;
  currentDate: string;
  daysSinceArrival: number;
  padronRemainingDays: number;
  padronStatus: "healthy" | "urgent" | "critical" | "expired";
  ex18RemainingDays: number;
  ex18Status: "healthy" | "urgent" | "critical" | "expired";
  dgtRemainingDays: number;
  dgtStatus: "healthy" | "urgent" | "critical" | "expired" | "not_started";
}

/**
 * Returns canonical applicant profiles for Patryk and Marlena.
 */
export function getDefaultApplicants(): ApplicantData[] {
  return [
    {
      id: "app-patryk",
      partnerKey: "Patryk",
      fullName: "Patryk Wieczorek",
      docType: "PASSPORT",
      docNumber: "EA7291048",
      nationality: "Polaca (UE)",
      birthDate: "1992-04-15",
      birthPlace: "Warszawa, Polska",
      addressValencia: "Carrer de Russafa 24, pta 6",
      postalCode: "46004",
      phone: "+48 500 000 070",
      email: "patryk@example.com",
      economicActivity: "remote_b2b",
      liquidFundsEur: 18500,
      healthInsuranceType: "ekuz_s1",
      healthInsuranceProvider: "NFZ Polska (Form S1 / EKUZ)",
    },
    {
      id: "app-marlena",
      partnerKey: "Marlena",
      fullName: "Marlena",
      docType: "PASSPORT",
      docNumber: "EB8392019",
      nationality: "Polaca (UE)",
      birthDate: "1994-08-22",
      birthPlace: "Kraków, Polska",
      addressValencia: "Carrer de Russafa 24, pta 6",
      postalCode: "46004",
      phone: "+48 600 000 567",
      email: "marlena@example.com",
      economicActivity: "employee",
      liquidFundsEur: 12000,
      healthInsuranceType: "ekuz_s1",
      healthInsuranceProvider: "NFZ Polska (Form S1 / EKUZ)",
    },
  ];
}

/**
 * Returns pre-configured default Padron dossier data.
 */
export function getDefaultPadronData(): PadronDossierData {
  return {
    dwellingAddress: "Carrer de Russafa 24, pta 6, 46004 València",
    neighborhood: "Ruzafa (Russafa)",
    district: "L'Eixample",
    cadastralReference: "9482103YJ2898B0006TR",
    landlordName: "Carlos Vicente Navarro Gómez",
    landlordDocNumber: "22849103D",
    landlordPhone: "+34 612 345 678",
    leaseStartDate: "2026-11-20",
    leaseDurationMonths: 12,
    monthlyRentEur: 1450,
    applicants: getDefaultApplicants(),
    submissionOffice: "Ajuntament de València - OAC Tabacalera (Carrer Amadeu de Savoia 11)",
    officialFormCode: "Solicitud de Alta / Modificación en el Padrón Municipal de Habitantes",
    portalUrl: OFFICIAL_CITA_PREVIA_PORTALS.valenciaSedePadron,
    notes: "Requires original passports of all co-inhabitants + signed lease + landlord IBI bill.",
  };
}

/**
 * Returns pre-configured default EX-18 dossier data for a specific partner.
 */
export function getDefaultEx18Data(partner: "Patryk" | "Marlena"): Ex18DossierData {
  const applicants = getDefaultApplicants();
  const applicant = applicants.find((a) => a.partnerKey === partner) || applicants[0];

  return {
    applicant,
    padronIssuedDate: "2026-11-21",
    isPadronCompleted: false,
    tasa790Status: "pending",
    tasa790FeeEur: TASA_790_012_FEE_EUR,
    tasa790Nrc: "NRC-PENDING-BANK",
    bankPaymentReceiptNumber: "",
    submissionOffice: "Comisaría de Policía Valencia - Patraix (Calle dels Gremis 6) / Bailén 9",
    officialFormCode: "Modelo EX-18 (Certificado de Registro de Ciudadano de la Unión)",
    portalUrl: OFFICIAL_CITA_PREVIA_PORTALS.policiaNacionalNieVerde,
    appointmentDate: "2026-12-04",
    appointmentTime: "09:30",
  };
}

/**
 * Validates prerequisite conditions for submitting Empadronamiento.
 */
export function validatePadronPrerequisites(data: PadronDossierData): PrerequisiteGatingResult {
  const missing: string[] = [];
  const warnings: string[] = [];

  if (!data.dwellingAddress || data.dwellingAddress.trim() === "") {
    missing.push("Domicilio / Dirección del Contrato de Arrendamiento");
  }
  if (!data.landlordName || data.landlordName.trim() === "") {
    missing.push("Datos del Propietario / Arrendador (Nombre e IBI)");
  }
  if (!data.leaseStartDate) {
    missing.push("Fecha de inicio del Contrato de Arrendamiento");
  }
  if (!data.applicants || data.applicants.length === 0) {
    missing.push("Al menos un solicitante empadronado con pasaporte en vigor");
  } else {
    data.applicants.forEach((app) => {
      if (!app.docNumber || app.docNumber.trim() === "") {
        missing.push(`Número de Pasaporte en vigor de ${app.fullName || "solicitante"}`);
      }
    });
  }

  if (data.leaseDurationMonths < 6) {
    warnings.push("Los contratos de duración inferior a 6 meses pueden requerir autorización especial del arrendador.");
  }

  return {
    canProceed: missing.length === 0,
    missingPrerequisites: missing,
    warnings,
  };
}

/**
 * Validates prerequisite conditions for submitting NIE Verde (Modelo EX-18).
 * Enforces strict prerequisite gating if Padrón is missing.
 */
export function validateEx18Prerequisites(
  data: Ex18DossierData,
  padronStatus: "pending" | "appointment_booked" | "documents_submitted" | "completed"
): PrerequisiteGatingResult {
  const missing: string[] = [];
  const warnings: string[] = [];
  let blockerMessage: string | undefined;

  // Gate 1: Padrón Municipal is mandatory
  const isPadronDone = padronStatus === "completed" || data.isPadronCompleted;
  if (!isPadronDone) {
    missing.push("Certificado de Empadronamiento en Valencia (emitido hace menos de 3 meses)");
    blockerMessage =
      "Prerequisito Bloqueante: El Padrón Municipal es obligatorio para solicitar el NIE Verde (Certificado UE). Debes tramitar primero el Empadronamiento en el Ajuntament de València.";
  }

  // Gate 2: Financial solvency threshold (€7,200 liquid per person or active remote B2B/employee)
  const isSolvent =
    data.applicant.economicActivity === "remote_b2b" ||
    data.applicant.economicActivity === "employee" ||
    data.applicant.liquidFundsEur >= 7200;

  if (!isSolvent) {
    missing.push(
      "Acreditación de medios económicos suficientes (mínimo legal €7.200 por persona o contrato B2B/empleo)"
    );
  }

  // Gate 3: Comprehensive health insurance (EKUZ/S1 or Spanish private health policy)
  if (!data.applicant.healthInsuranceType) {
    missing.push("Seguro de Enfermedad (Formulario S1 / Tarjeta Sanitaria Europea EKUZ o Seguro Privado sin copago)");
  }

  // Gate 4: Tasa 790-012 check
  if (data.tasa790Status !== "paid_at_bank") {
    warnings.push("Tasa 790 Código 012 pendiente de pago en sucursal bancaria (€12.00)");
  }

  return {
    canProceed: missing.length === 0,
    missingPrerequisites: missing,
    blockerMessage,
    warnings,
  };
}

/**
 * Validates prerequisite conditions for DGT Vehicle Matriculation (Modelo 06).
 */
export function validateDgtPrerequisites(
  padronStatus: string,
  padronCompletedDate?: string,
  currentDate: string = new Date().toISOString().split("T")[0]
): PrerequisiteGatingResult {
  if (padronStatus !== "completed" || !padronCompletedDate) {
    return {
      canProceed: false,
      missingPrerequisites: ["Certificado de Empadronamiento en Valencia"],
      blockerMessage:
        "El Padrón Municipal es imprescindible para la exención del 100% de la tasa de matriculación DGT Modelo 06.",
      warnings: [],
      isExpired: false,
    };
  }

  const pDate = new Date(padronCompletedDate);
  const cDate = new Date(currentDate);
  const daysDiff = Math.round((cDate.getTime() - pDate.getTime()) / (1000 * 60 * 60 * 24));
  const remainingDays = Math.max(0, 60 - daysDiff);
  const isExpired = daysDiff > 60;

  if (isExpired) {
    return {
      canProceed: false,
      missingPrerequisites: ["Plazo de 60 días naturales desde el empadronamiento superado"],
      blockerMessage:
        "El plazo estatutario de 60 días naturales para la exención del 100% IEDMT (Modelo 06 Ley 38/1992) ha expirado.",
      warnings: [],
      remainingExemptionDays: 0,
      isExpired: true,
    };
  }

  return {
    canProceed: true,
    missingPrerequisites: [],
    warnings: [],
    remainingExemptionDays: remainingDays,
    isExpired: false,
  };
}

/**
 * Generates the official Tasa 790 Código 012 fee and banking checklist.
 */
export function getTasa790Checklist(applicantsCount: number = 2): Tasa790Checklist {
  const feePerApplicant = TASA_790_012_FEE_EUR;
  const totalFee = feePerApplicant * Math.max(1, applicantsCount);

  return {
    formCode: "790-012",
    trámiteTitle: "Certificado de registro de residente comunitario o Tarjeta de residencia de familiar de un ciudadano de la Unión",
    feePerApplicantEur: feePerApplicant,
    applicantsCount,
    totalFeeEur: totalFee,
    steps: [
      {
        stepNumber: 1,
        title: "Generar Formulario 790-012 Telemáticamente",
        description: "Rellenar online los datos personales en la Sede de la Policía Nacional y descargar el PDF de 3 copias.",
        officialUrl: OFFICIAL_CITA_PREVIA_PORTALS.tasa790012,
      },
      {
        stepNumber: 2,
        title: "Imprimir las 3 Copias del Formulario",
        description: "Imprimir 'Ejemplar para la Administración', 'Ejemplar para el Interesado' y 'Ejemplar para la Entidad Colaboradora'.",
      },
      {
        stepNumber: 3,
        title: "Abonar la Tasa en Sucursal Bancaria o Cajero Automático",
        description: "Pagar €12.00 por solicitante en efectivo o con tarjeta en cualquier banco colaborador (BBVA, CaixaBank, Santander). El cajero/banco imprimirá la validación mecánica o código NRC.",
      },
      {
        stepNumber: 4,
        title: "Presentar el 'Ejemplar para la Administración' en Comisaría",
        description: "Llevar la copia original con el sello bancario o resguardo mecánico del cajero a la cita de NIE Verde EX-18.",
      },
    ],
    participatingBanks: [
      "BBVA",
      "CaixaBank",
      "Banco Santander",
      "Banco Sabadell",
      "Bankinter",
      "Abanca",
      "Cajamar",
      "Ibercaja",
    ],
  };
}

/**
 * Calculates bureaucracy timeline deadlines and statutory remaining days.
 */
export function calculateBureaucracyTimelineDeadlines(
  arrivalDate: string = "2026-11-19",
  padronCompletedDate?: string,
  currentDate: string = new Date().toISOString().split("T")[0]
): BureaucracyTimelineDeadlines {
  const arrDate = new Date(arrivalDate);
  const curDate = new Date(currentDate);
  const daysSinceArrival = Math.max(0, Math.round((curDate.getTime() - arrDate.getTime()) / (1000 * 60 * 60 * 24)));

  // Padrón target: 30 days
  const padronRemainingDays = Math.max(0, 30 - daysSinceArrival);
  let padronStatus: "healthy" | "urgent" | "critical" | "expired" = "healthy";
  if (padronRemainingDays === 0) padronStatus = "expired";
  else if (padronRemainingDays <= 5) padronStatus = "critical";
  else if (padronRemainingDays <= 25) padronStatus = "urgent";

  // NIE Verde statutory limit: 90 days (RD 240/2007)
  const ex18RemainingDays = Math.max(0, 90 - daysSinceArrival);
  let ex18Status: "healthy" | "urgent" | "critical" | "expired" = "healthy";
  if (ex18RemainingDays === 0) ex18Status = "expired";
  else if (ex18RemainingDays <= 15) ex18Status = "critical";
  else if (ex18RemainingDays <= 45) ex18Status = "urgent";

  // DGT Modelo 06: 60 days from Padron date
  let dgtRemainingDays = 0;
  let dgtStatus: "healthy" | "urgent" | "critical" | "expired" | "not_started" = "not_started";
  if (padronCompletedDate) {
    const pDate = new Date(padronCompletedDate);
    const daysSincePadron = Math.max(0, Math.round((curDate.getTime() - pDate.getTime()) / (1000 * 60 * 60 * 24)));
    dgtRemainingDays = Math.max(0, 60 - daysSincePadron);
    if (dgtRemainingDays === 0) dgtStatus = "expired";
    else if (dgtRemainingDays <= 10) dgtStatus = "critical";
    else if (dgtRemainingDays <= 30) dgtStatus = "urgent";
    else dgtStatus = "healthy";
  }

  return {
    arrivalDate,
    currentDate,
    daysSinceArrival,
    padronRemainingDays,
    padronStatus,
    ex18RemainingDays,
    ex18Status,
    dgtRemainingDays,
    dgtStatus,
  };
}
