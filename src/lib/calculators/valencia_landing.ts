/**
 * Valencia Landing Track & Statutory Bureaucracy Engine
 * Handles Empadronamiento, NIE Verde (EX-18), RIVIA, Cl@ve FNMT, SIP Healthcare, and Banking.
 */

export interface BureaucracyStream {
  id: string;
  order: number;
  title: string;
  authority: string;
  officeLocation: string;
  statutoryDeadlineDays: number | null; // null if no strict legal deadline
  targetWindowDescription: string;
  prerequisites: string[];
  requiredDocuments: string[];
  officialPortalUrl: string;
  officialFormCode?: string;
  officialFeeEur?: number;
  assignedPartner: "Patryk" | "Marlena" | "Both";
  status: "pending" | "appointment_booked" | "documents_submitted" | "completed";
  appointmentDate?: string;
  notes?: string;
}

export interface LandingReadinessResult {
  totalStreams: number;
  completedStreams: number;
  inProgressStreams: number;
  pendingStreams: number;
  readinessPercentage: number;
  criticalDeadlines: { streamTitle: string; deadlineDays: number; status: string }[];
  allPrerequisitesMet: boolean;
}

export function getDefaultLandingStreams(): BureaucracyStream[] {
  return [
    {
      id: "stream-padron",
      order: 1,
      title: "Empadronamiento (Padrón Municipal)",
      authority: "Ajuntament de València (Oficina d'Atenció Ciutadana)",
      officeLocation: "Edifici Tabacalera (Carrer Amadeu de Savoia 11) / Plaça de l'Ajuntament 1",
      statutoryDeadlineDays: 30,
      targetWindowDescription: "Day 1 – 14 Post-Arrival",
      prerequisites: ["Signed Long-Term Rental Contract (Contrato de Arrendamiento)", "Last IBI or Utility Bill from Landlord"],
      requiredDocuments: [
        "Original Passports (Patryk & Marlena)",
        "Contrato de Arrendamiento de Vivienda Habitual (min 6 months, signed by all tenants)",
        "DNI/NIE copy of Landlord",
        "Hoja de Empadronamiento form completed and signed",
      ],
      officialPortalUrl: "https://sede.valencia.es",
      officialFormCode: "Solicitud de Alta en el Padrón Municipal",
      officialFeeEur: 0.0,
      assignedPartner: "Both",
      status: "pending",
      notes: "Crucial prerequisite for NIE Verde, DGT matriculation, and SIP health card.",
    },
    {
      id: "stream-bank",
      order: 2,
      title: "Spanish Bank Account (Cuenta Bancaria ES)",
      authority: "Commercial Bank (BBVA / Santander / Sabadell / Openbank)",
      officeLocation: "Any retail branch in Valencia (Calle Colón / Gran Vía)",
      statutoryDeadlineDays: null,
      targetWindowDescription: "Day 1 – 7 Post-Arrival",
      prerequisites: ["Polish Passports", "Proof of Foreign Income (CEIDG / PIT-36L / Employment Contract)"],
      requiredDocuments: [
        "Original EU Passport",
        "Proof of Income / B2B Invoice History (translated to EN/ES)",
        "Polish Tax Certificate (CFR-1 or Polish tax identification NIP)",
        "Proof of Spanish Address or Rental Contract",
      ],
      officialPortalUrl: "https://www.bbva.es",
      officialFeeEur: 0.0,
      assignedPartner: "Both",
      status: "pending",
      notes: "ES IBAN required for SEPA direct debit of rent, Iberdrola electric, and Aguas de Valencia.",
    },
    {
      id: "stream-nie-verde",
      order: 3,
      title: "Certificado de Registro de Ciudadano de la Unión (NIE Verde)",
      authority: "Oficina de Extranjería / Comisaría de Policía Nacional",
      officeLocation: "Comisaría de Policía Valencia - Patraix (Calle dels Gremis 6) / Bailén 9",
      statutoryDeadlineDays: 90,
      targetWindowDescription: "Day 14 – 45 Post-Arrival",
      prerequisites: [
        "Empadronamiento Certificate (issued < 3 months ago)",
        "Verifiable Proof of Funds (€7,200+ per person in EU/ES bank) OR EU Remote Contract",
        "Comprehensive Health Insurance (EKUZ / EHIC or Spanish Private Health Policy)",
      ],
      requiredDocuments: [
        "Formulario Modelo EX-18 completed in duplicate",
        "Original EU Passport + Photocopier",
        "Certificado de Empadronamiento in Valencia",
        "Bank certificate with stamp showing sufficient funds",
        "Justificante de Pago Tasa 790 Código 012 (€12.00 paid at bank)",
      ],
      officialPortalUrl: "https://sede.administracionespublicas.gob.es/icpplus/citar?comisaria=valencia",
      officialFormCode: "Modelo EX-18",
      officialFeeEur: 12.0,
      assignedPartner: "Both",
      status: "pending",
      notes: "Issues green paper certificate with permanent NIE. Book 'POLICIA - CERTIFICADOS UE' appointment.",
    },
    {
      id: "stream-rivia",
      order: 4,
      title: "RIVIA Valencian Pet Registry Registration",
      authority: "Consell Valencià de Col·legis Veterinaris (RIVIA)",
      officeLocation: "Authorized Collaborating Veterinary Clinic in Valencia",
      statutoryDeadlineDays: 30,
      targetWindowDescription: "Within 30 Days of Arrival (Ley 2/2023)",
      prerequisites: ["ISO 11784/11785 Microchip", "EU Pet Passport", "Spanish NIE or Passport"],
      requiredDocuments: [
        "EU Pet Passport with Rabies Vaccination Record",
        "Pet Microchip Number (15 digits)",
        "Owner NIE / Passport + Valencia Residential Address",
      ],
      officialPortalUrl: "https://www.rivia.org",
      officialFeeEur: 25.0,
      assignedPartner: "Marlena",
      status: "pending",
      notes: "Mandatory regional registration. Local vet scans chip and registers owner details in RIVIA within 2 business days.",
    },
    {
      id: "stream-digital-cert",
      order: 5,
      title: "Certificado Digital FNMT / Cl@ve Permanente",
      authority: "Fábrica Nacional de Moneda y Timbre (FNMT) / Sede AEAT",
      officeLocation: "Delegación Especial de la AEAT Valencia (Calle Guillem de Castro 4)",
      statutoryDeadlineDays: null,
      targetWindowDescription: "Day 15 – 30 Post-Arrival",
      prerequisites: ["NIE Verde or NIE number", "Spanish Mobile Number (for 2FA SMS)"],
      requiredDocuments: [
        "Original Passport & NIE Certificate",
        "FNMT Application Code generated online",
      ],
      officialPortalUrl: "https://www.sede.fnmt.gob.es",
      officialFormCode: "FNMT Certificado de Persona Física",
      officialFeeEur: 0.0,
      assignedPartner: "Patryk",
      status: "pending",
      notes: "Essential for 100% online administrative filings: DGT Modelo 06, Agencia Tributaria, and Valencian tax agency.",
    },
    {
      id: "stream-sip-health",
      order: 6,
      title: "Tarjeta Sanitaria SIP (Public Healthcare Registration)",
      authority: "Conselleria de Sanitat Universal i Salut Pública",
      officeLocation: "Centro de Salud assigned by neighborhood (Ruzafa / Botànic / Benimaclet)",
      statutoryDeadlineDays: null,
      targetWindowDescription: "Day 30 – 60 Post-Arrival",
      prerequisites: ["Certificado de Empadronamiento", "NIE Verde", "Social Security Number (NAF) or S1 Form"],
      requiredDocuments: [
        "Passport + NIE Verde",
        "Certificado de Empadronamiento (< 3 months old)",
        "Form S1 from Polish NFZ OR Spanish Social Security affiliation (Alta Autónomo / Contrato)",
        "Solicitud de Tarjeta SIP form",
      ],
      officialPortalUrl: "https://www.san.gva.es",
      officialFeeEur: 0.0,
      assignedPartner: "Both",
      status: "pending",
      notes: "Assigns your family doctor (Médico de Cabecera) and provides Valencian public healthcare access.",
    },
    {
      id: "stream-telecom",
      order: 7,
      title: "Spanish Mobile SIM & Fiber Internet Installation",
      authority: "Telecom Provider (Digi / Movistar / O2 / Orange)",
      officeLocation: "Local retail store in Valencia / Online dispatch",
      statutoryDeadlineDays: null,
      targetWindowDescription: "Day 1 – 3 Post-Arrival",
      prerequisites: ["Passport or NIE", "Spanish Bank IBAN or Credit Card", "Apartment Address"],
      requiredDocuments: [
        "Passport / NIE",
        "Spanish Bank Account IBAN for monthly direct debit",
      ],
      officialPortalUrl: "https://www.digimobil.es",
      officialFeeEur: 30.0,
      assignedPartner: "Both",
      status: "pending",
      notes: "Spanish mobile number (+34) is required for government 2FA SMS and bank OTP codes.",
    },
  ];
}

/**
 * Calculates overall bureaucracy readiness progress and identifies critical approaching statutory deadlines.
 */
export function calculateLandingReadiness(
  streams: BureaucracyStream[],
  arrivalDate: string = "2026-11-19",
  currentDate: string = new Date().toISOString().split("T")[0]
): LandingReadinessResult {
  const totalStreams = streams.length;
  const completedStreams = streams.filter((s) => s.status === "completed").length;
  const inProgressStreams = streams.filter(
    (s) => s.status === "appointment_booked" || s.status === "documents_submitted"
  ).length;
  const pendingStreams = streams.filter((s) => s.status === "pending").length;

  const readinessPercentage = totalStreams > 0 ? Math.round((completedStreams / totalStreams) * 100) : 0;

  const arrDate = new Date(arrivalDate);
  const curDate = new Date(currentDate);
  const daysSinceArrival = Math.max(0, Math.round((curDate.getTime() - arrDate.getTime()) / (1000 * 60 * 60 * 24)));

  const criticalDeadlines = streams
    .filter((s) => s.statutoryDeadlineDays !== null)
    .map((s) => {
      const remainingDays = Math.max(0, (s.statutoryDeadlineDays || 0) - daysSinceArrival);
      let status = "healthy";
      if (remainingDays <= 5) status = "critical";
      else if (remainingDays <= 15) status = "urgent";

      return {
        streamTitle: s.title,
        deadlineDays: remainingDays,
        status,
      };
    });

  const padronDone = streams.find((s) => s.id === "stream-padron")?.status === "completed";
  const allPrerequisitesMet = padronDone;

  return {
    totalStreams,
    completedStreams,
    inProgressStreams,
    pendingStreams,
    readinessPercentage,
    criticalDeadlines,
    allPrerequisitesMet,
  };
}

/**
 * Updates a stream status and returns the updated array.
 */
export function updateStreamStatus(
  streams: BureaucracyStream[],
  streamId: string,
  newStatus: BureaucracyStream["status"],
  appointmentDate?: string
): BureaucracyStream[] {
  return streams.map((s) => {
    if (s.id !== streamId) return s;
    return {
      ...s,
      status: newStatus,
      appointmentDate: appointmentDate ?? s.appointmentDate,
    };
  });
}
