/**
 * Valencian Public Healthcare Onboarding & SIP Registration Engine
 * Administered by Conselleria de Sanitat Universal i Salut Pública (Generalitat Valenciana).
 * Handles Centro de Salud assignment, primary care doctor allocation, S1 Form vs Alta Autónomo
 * entitlement checklists, statutory prerequisite gating, and A4 printable SIP application dossiers.
 */

export interface PrimaryCareDoctor {
  id: string;
  fullName: string;
  collegiateNumber: string;
  specialty: "Medicina Familiar y Comunitaria" | "Pediatría";
  shift: "morning" | "afternoon";
  consultationRoom: string;
}

export interface EmergencyPointPac {
  name: string;
  has24hEmergency: boolean;
  emergencySchedule: string;
  phone: string;
}

export interface ValenciaHealthCenter {
  id: string;
  name: string;
  neighborhood: string;
  district: string;
  postalCodes: string[];
  address: string;
  phone: string;
  appointmentPhone: string;
  schedule: string;
  emergencyPointPac: EmergencyPointPac;
  referenceHospital: string;
  hospitalAddress: string;
  availableDoctors: PrimaryCareDoctor[];
}

export interface SipApplicant {
  id: string;
  partnerKey: "Patryk" | "Marlena";
  fullName: string;
  docType: "PASSPORT" | "NIE" | "DNI";
  docNumber: string;
  nationality: string;
  birthDate: string;
  birthPlace: string;
  gender: "M" | "F";
  addressValencia: string;
  postalCode: string;
  neighborhood: string;
  phone: string;
  email: string;
}

export type SipCoveragePathway = "alta_autonomo" | "s1_polish_nfz";

export interface SipDossierData {
  applicant: SipApplicant;
  coveragePathway: SipCoveragePathway;
  isPadronCompleted: boolean;
  padronIssuedDate?: string;
  socialSecurityNumber?: string; // NAF (12 digits)
  hasInssEntitlementCert: boolean;
  s1FormCertificateNumber?: string;
  isS1ValidatedByInss: boolean;
  assignedHealthCenter: ValenciaHealthCenter;
  assignedDoctor: PrimaryCareDoctor;
  submissionOffice: string;
  officialFormCode: string;
  portalUrl: string;
  notes?: string;
}

export interface PrerequisiteGatingResult {
  canProceed: boolean;
  missingPrerequisites: string[];
  warnings: string[];
  blockerMessage?: string;
}

export interface SipPathwayStep {
  stepNumber: number;
  title: string;
  description: string;
  officialUrl?: string;
  authority: string;
}

export interface SipPathwayChecklist {
  pathway: SipCoveragePathway;
  title: string;
  authority: string;
  description: string;
  steps: SipPathwayStep[];
  requiredDocuments: string[];
}

export const OFFICIAL_SIP_PORTALS = {
  sanitatGva: "https://www.san.gva.es",
  citaPreviaSanitat: "https://www.san.gva.es/es/web/portal-del-paciente/cita-previa",
  sedeSeguridadSocial: "https://sede.seg-social.gob.es",
  inssAsistenciaSanitaria: "https://sede.seg-social.gob.es/wps/portal/sede/sede/Ciudadanos/asistencia+sanitaria",
  nfzPolandS1: "https://www.nfz.gov.pl/dla-pacjenta/leczenie-za-granica/formularze-unijne/formularz-s1/",
};

/**
 * Returns canonical directory of Valencia Centros de Salud across key residential districts.
 */
export function getValenciaHealthCenters(): ValenciaHealthCenter[] {
  return [
    {
      id: "cs-ruzafa",
      name: "Centro de Salud Ruzafa (Russafa)",
      neighborhood: "Ruzafa (Russafa)",
      district: "L'Eixample",
      postalCodes: ["46004", "46005", "46006"],
      address: "Carrer del Pintor Salvador Abril 51, 46005 València",
      phone: "+34 961 97 18 00",
      appointmentPhone: "+34 963 86 60 00",
      schedule: "Lunes a Viernes: 08:00 - 21:00",
      emergencyPointPac: {
        name: "PAC Ruzafa (Punto de Atención Continuada)",
        has24hEmergency: true,
        emergencySchedule: "Lunes a Sábado: 15:00 - 08:00 • Domingos y Festivos: 24h",
        phone: "+34 961 97 18 10",
      },
      referenceHospital: "Hospital Universitari i Politècnic La Fe",
      hospitalAddress: "Avinguda de Fernando Abril Martorell 106, 46026 València",
      availableDoctors: [
        {
          id: "doc-101",
          fullName: "Dra. Elena Martí Albiol",
          collegiateNumber: "46/28491",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "morning",
          consultationRoom: "Consulta 12 (Planta 1)",
        },
        {
          id: "doc-102",
          fullName: "Dr. Vicent Navarro Ferrandis",
          collegiateNumber: "46/19302",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "afternoon",
          consultationRoom: "Consulta 14 (Planta 1)",
        },
        {
          id: "doc-103",
          fullName: "Dra. Carmen Soler Gomis",
          collegiateNumber: "46/30122",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "morning",
          consultationRoom: "Consulta 18 (Planta 2)",
        },
      ],
    },
    {
      id: "cs-guillem-de-castro",
      name: "Centro de Salud Guillem de Castro (El Botànic)",
      neighborhood: "El Botànic",
      district: "Extramurs / Ciutat Vella",
      postalCodes: ["46001", "46002", "46003", "46008"],
      address: "Carrer de Guillem de Castro 106, 46003 València",
      phone: "+34 961 97 22 00",
      appointmentPhone: "+34 963 86 60 00",
      schedule: "Lunes a Viernes: 08:00 - 21:00",
      emergencyPointPac: {
        name: "PAC Guillem de Castro",
        has24hEmergency: true,
        emergencySchedule: "Lunes a Sábado: 15:00 - 08:00 • Festivos: 24h",
        phone: "+34 961 97 22 15",
      },
      referenceHospital: "Hospital General Universitari de València",
      hospitalAddress: "Avinguda de les Tres Creus 2, 46014 València",
      availableDoctors: [
        {
          id: "doc-201",
          fullName: "Dr. Marc Barberà Costa",
          collegiateNumber: "46/21045",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "morning",
          consultationRoom: "Consulta 4 (Planta Baja)",
        },
        {
          id: "doc-202",
          fullName: "Dra. Laura Gil Peñalver",
          collegiateNumber: "46/27589",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "afternoon",
          consultationRoom: "Consulta 7 (Planta 1)",
        },
      ],
    },
    {
      id: "cs-benimaclet",
      name: "Centro de Salud Benimaclet",
      neighborhood: "Benimaclet",
      district: "Benimaclet",
      postalCodes: ["46020"],
      address: "Carrer de la Guàrdia Civil 19, 46020 València",
      phone: "+34 961 97 34 00",
      appointmentPhone: "+34 963 86 60 00",
      schedule: "Lunes a Viernes: 08:00 - 21:00",
      emergencyPointPac: {
        name: "PAC Benimaclet",
        has24hEmergency: true,
        emergencySchedule: "Tardes desde las 15:00 y fines de semana 24h",
        phone: "+34 961 97 34 10",
      },
      referenceHospital: "Hospital Clínic Universitari de València",
      hospitalAddress: "Avinguda de Blasco Ibáñez 17, 46010 València",
      availableDoctors: [
        {
          id: "doc-301",
          fullName: "Dr. Francesc Roig Monfort",
          collegiateNumber: "46/18449",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "morning",
          consultationRoom: "Consulta 8 (Planta 1)",
        },
        {
          id: "doc-302",
          fullName: "Dra. Patricia Sanchis Vila",
          collegiateNumber: "46/31092",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "afternoon",
          consultationRoom: "Consulta 11 (Planta 2)",
        },
      ],
    },
    {
      id: "cs-chile",
      name: "Centro de Salud Chile (Pla del Real)",
      neighborhood: "Pla del Real / Mestalla",
      district: "El Pla del Real",
      postalCodes: ["46010", "46021"],
      address: "Carrer de Xile 12, 46021 València",
      phone: "+34 961 97 45 00",
      appointmentPhone: "+34 963 86 60 00",
      schedule: "Lunes a Viernes: 08:00 - 21:00",
      emergencyPointPac: {
        name: "PAC Chile",
        has24hEmergency: true,
        emergencySchedule: "Lunes a Sábado: 15:00 - 08:00 • Festivos: 24h",
        phone: "+34 961 97 45 15",
      },
      referenceHospital: "Hospital Clínic Universitari de València",
      hospitalAddress: "Avinguda de Blasco Ibáñez 17, 46010 València",
      availableDoctors: [
        {
          id: "doc-401",
          fullName: "Dr. Andreu Serra Benavent",
          collegiateNumber: "46/23891",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "morning",
          consultationRoom: "Consulta 5 (Planta 1)",
        },
      ],
    },
    {
      id: "cs-salvador-pau",
      name: "Centro de Salud Salvador Pau (Camins al Grau)",
      neighborhood: "Camins al Grau / Albors",
      district: "Camins al Grau",
      postalCodes: ["46022", "46023"],
      address: "Carrer de Salvador Pau 42, 46021 València",
      phone: "+34 961 97 51 00",
      appointmentPhone: "+34 963 86 60 00",
      schedule: "Lunes a Viernes: 08:00 - 21:00",
      emergencyPointPac: {
        name: "PAC Salvador Pau",
        has24hEmergency: true,
        emergencySchedule: "Noches y fines de semana 24h",
        phone: "+34 961 97 51 10",
      },
      referenceHospital: "Hospital Clínic Universitari de València",
      hospitalAddress: "Avinguda de Blasco Ibáñez 17, 46010 València",
      availableDoctors: [
        {
          id: "doc-501",
          fullName: "Dra. Isabel Beltrán Doménech",
          collegiateNumber: "46/29104",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "morning",
          consultationRoom: "Consulta 6 (Planta 1)",
        },
      ],
    },
    {
      id: "cs-padre-jofre",
      name: "Centro de Salud Padre Jofré (Arrancapins / Patraix)",
      neighborhood: "Arrancapins / Patraix",
      district: "Extramurs / Patraix",
      postalCodes: ["46007", "46018"],
      address: "Carrer de Francesc de Vinatea 15, 46007 València",
      phone: "+34 961 97 60 00",
      appointmentPhone: "+34 963 86 60 00",
      schedule: "Lunes a Viernes: 08:00 - 21:00",
      emergencyPointPac: {
        name: "PAC Padre Jofré",
        has24hEmergency: true,
        emergencySchedule: "Lunes a Sábado: 15:00 - 08:00 • Festivos: 24h",
        phone: "+34 961 97 60 12",
      },
      referenceHospital: "Hospital Universitari i Politècnic La Fe",
      hospitalAddress: "Avinguda de Fernando Abril Martorell 106, 46026 València",
      availableDoctors: [
        {
          id: "doc-601",
          fullName: "Dr. Joan Llopis Vives",
          collegiateNumber: "46/17820",
          specialty: "Medicina Familiar y Comunitaria",
          shift: "morning",
          consultationRoom: "Consulta 9 (Planta 1)",
        },
      ],
    },
  ];
}

/**
 * Finds the assigned Centro de Salud based on neighborhood name, district, or postal code.
 */
export function findHealthCenterByNeighborhood(neighborhoodOrPostalCode: string): ValenciaHealthCenter {
  const centers = getValenciaHealthCenters();
  const query = (neighborhoodOrPostalCode || "").toLowerCase().trim();

  const found = centers.find((c) => {
    if (c.postalCodes.some((pc) => query.includes(pc))) return true;
    if (c.neighborhood.toLowerCase().includes(query)) return true;
    if (query.includes("ruzafa") || query.includes("russafa") || query.includes("eixample")) {
      return c.id === "cs-ruzafa";
    }
    if (query.includes("botanic") || query.includes("botànic") || query.includes("ciutat vella") || query.includes("extramurs")) {
      return c.id === "cs-guillem-de-castro";
    }
    if (query.includes("benimaclet")) {
      return c.id === "cs-benimaclet";
    }
    if (query.includes("chile") || query.includes("pla del real") || query.includes("mestalla")) {
      return c.id === "cs-chile";
    }
    if (query.includes("salvador pau") || query.includes("camins al grau") || query.includes("albors")) {
      return c.id === "cs-salvador-pau";
    }
    if (query.includes("patraix") || query.includes("arrancapins") || query.includes("jofre")) {
      return c.id === "cs-padre-jofre";
    }
    return false;
  });

  return found || centers[0]; // defaults to Ruzafa
}

/**
 * Returns available primary care doctors for a specific health center.
 */
export function getAvailableDoctors(healthCenterId: string): PrimaryCareDoctor[] {
  const centers = getValenciaHealthCenters();
  const center = centers.find((c) => c.id === healthCenterId);
  return center ? center.availableDoctors : [];
}

/**
 * Generates official step-by-step checklist and document package for the chosen entitlement pathway.
 */
export function getSipEntitlementChecklist(pathway: SipCoveragePathway): SipPathwayChecklist {
  if (pathway === "alta_autonomo") {
    return {
      pathway: "alta_autonomo",
      title: "Vía 1: Régimen Especial Trabajadores Autónomos (RETA / INSS)",
      authority: "Instituto Nacional de la Seguridad Social (INSS) & TGSS",
      description:
        "Afiliación a la Seguridad Social española como profesional autónomo (B2B). Otorga derecho pleno a la asistencia sanitaria pública valenciana para el titular y beneficiarios.",
      steps: [
        {
          stepNumber: 1,
          title: "Obtención del Número de Afiliación (NAF)",
          description: "Solicitar el NAF online en el portal Import@ss de la Tesorería General de la Seguridad Social con NIE o Pasaporte.",
          officialUrl: "https://portal.seg-social.gob.es",
          authority: "TGSS Import@ss",
        },
        {
          stepNumber: 2,
          title: "Alta en el Censo de Empresarios (Modelo 036 / 037)",
          description: "Declaración censal de inicio de actividad económica en la Agencia Tributaria (AEAT) en el epígrafe IAE correspondiente.",
          officialUrl: "https://sede.agenciatributaria.gob.es",
          authority: "Agencia Tributaria (AEAT)",
        },
        {
          stepNumber: 3,
          title: "Alta en RETA en la Seguridad Social",
          description: "Formalizar el alta en autónomos dentro de los 30 días posteriores al inicio de actividad con tarifa plana estatal de 80€/mes.",
          officialUrl: "https://portal.seg-social.gob.es",
          authority: "TGSS",
        },
        {
          stepNumber: 4,
          title: "Descargar Documento de Acreditación del Derecho a la Asistencia Sanitaria",
          description: "Obtener el certificado acreditativo oficial del INSS en la Sede Electrónica para presentarlo en el Centro de Salud.",
          officialUrl: OFFICIAL_SIP_PORTALS.inssAsistenciaSanitaria,
          authority: "INSS",
        },
        {
          stepNumber: 5,
          title: "Inscripción en el Centro de Salud y Emisión de Tarjeta SIP",
          description: "Presentar el certificado del INSS + Padrón + Pasaporte/NIE en el mostrador del Centro de Salud para asignar médico de cabecera.",
          officialUrl: OFFICIAL_SIP_PORTALS.sanitatGva,
          authority: "Conselleria de Sanitat Universal",
        },
      ],
      requiredDocuments: [
        "Certificado de Empadronamiento en Valencia (emitido < 3 meses)",
        "Pasaporte Original en vigor + NIE Verde (o resguardo EX-18)",
        "Documento de Acreditación del Derecho a la Asistencia Sanitaria expedido por el INSS",
        "Justificante de Alta en TGSS (Resolución de Alta en RETA)",
        "Formulario Solicitud de Tarjeta SIP cumplimentado",
      ],
    };
  }

  // S1 Polish NFZ pathway
  return {
    pathway: "s1_polish_nfz",
    title: "Vía 2: Formulario S1 / Transferencia Transfronteriza (NFZ Polska ➔ INSS)",
    authority: "Narodowy Fundusz Zdrowia (NFZ) & CAISS / INSS Valencia",
    description:
      "Transferencia del derecho a la cobertura médica pública desde Polonia a España bajo los Reglamentos Comunitarios (CE 883/2004 y 987/2009) para trabajadores en remoto, teletrabajadores y pensionistas.",
    steps: [
      {
        stepNumber: 1,
        title: "Solicitud del Formulario S1 en NFZ (Polonia)",
        description: "Solicitar el documento S1 / 'Zaświadczenie o prawie do świadczeń rzeczowych' en el Oddział Wojewódzki NFZ (Warszawa / Mazowiecki OW NFZ).",
        officialUrl: OFFICIAL_SIP_PORTALS.nfzPolandS1,
        authority: "NFZ Polska (Centrala)",
      },
      {
        stepNumber: 2,
        title: "Cita Previa en CAISS / INSS en Valencia",
        description: "Reservar cita en el Centro de Atención e Información de la Seguridad Social (CAISS) en Valencia (Calle Bailén 9 o Sant Vicent Màrtir 92).",
        officialUrl: OFFICIAL_SIP_PORTALS.sedeSeguridadSocial,
        authority: "CAISS / INSS Valencia",
      },
      {
        stepNumber: 3,
        title: "Registro y Homologación del Formulario S1 en INSS",
        description: "Presentar el original del S1 de NFZ junto con el Padrón y Pasaporte para que el INSS emita el documento de cobertura sanitaria española.",
        officialUrl: OFFICIAL_SIP_PORTALS.inssAsistenciaSanitaria,
        authority: "INSS España",
      },
      {
        stepNumber: 4,
        title: "Alta en el Centro de Salud Asignado y Emisión de SIP",
        description: "Entregar el reconocimiento del INSS en el Centro de Salud de tu barrio (Ruzafa / Botànic) para la asignación de médico de familia.",
        officialUrl: OFFICIAL_SIP_PORTALS.sanitatGva,
        authority: "Centro de Salud / Conselleria de Sanitat",
      },
    ],
    requiredDocuments: [
      "Original del Formulario S1 expedido por el NFZ de Polonia",
      "Certificado de Empadronamiento en Valencia (< 3 meses de antigüedad)",
      "Pasaporte Polaco en vigor + Fotocopia",
      "Documento de Reconocimiento del Derecho Sanitario emitido por el INSS / CAISS Valencia",
      "Formulario Solicitud de Tarjeta Sanitaria SIP",
    ],
  };
}

/**
 * Validates prerequisite conditions for submitting SIP card registration.
 */
export function validateSipPrerequisites(
  data: SipDossierData,
  currentDate: string = new Date().toISOString().split("T")[0]
): PrerequisiteGatingResult {
  const missing: string[] = [];
  const warnings: string[] = [];
  let blockerMessage: string | undefined;

  // Gate 1: Padrón Municipal verification
  if (!data.isPadronCompleted || !data.padronIssuedDate) {
    missing.push("Certificado de Empadronamiento en Valencia (obligatorio)");
    blockerMessage =
      "Prerequisito Bloqueante: El Certificado de Empadronamiento (Padrón Municipal) es imprescindible para determinar la Zona Básica de Salud y asignar el Centro de Salud correspondiente.";
  } else {
    // Check 3 months validity (< 90 days)
    const pDate = new Date(data.padronIssuedDate);
    const cDate = new Date(currentDate);
    const daysDiff = Math.round((cDate.getTime() - pDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDiff > 90) {
      missing.push("Certificado de Empadronamiento caducado (debe tener menos de 3 meses de antigüedad)");
      blockerMessage =
        "El Certificado de Empadronamiento tiene más de 3 meses de antigüedad. Debes solicitar un volante actualizado en el Ajuntament de València.";
    }
  }

  // Gate 2: Identity document verification
  if (!data.applicant.docNumber || data.applicant.docNumber.trim() === "") {
    missing.push("Número de Pasaporte en vigor o NIE del solicitante");
  }

  // Gate 3: Entitlement verification by pathway
  if (data.coveragePathway === "alta_autonomo") {
    if (!data.socialSecurityNumber && !data.hasInssEntitlementCert) {
      missing.push("Número de Afiliación a la Seguridad Social (NAF) o Certificado de Asistencia Sanitaria del INSS");
    }
  } else if (data.coveragePathway === "s1_polish_nfz") {
    if (!data.s1FormCertificateNumber || !data.isS1ValidatedByInss) {
      missing.push("Formulario S1 emitido por el NFZ y validado en CAISS / INSS Valencia");
    }
  }

  return {
    canProceed: missing.length === 0,
    missingPrerequisites: missing,
    warnings,
    blockerMessage,
  };
}

/**
 * Returns canonical preconfigured SIP dossier for Patryk or Marlena.
 */
export function getDefaultSipDossier(
  partner: "Patryk" | "Marlena" = "Patryk",
  pathway: SipCoveragePathway = "alta_autonomo"
): SipDossierData {
  const isPatryk = partner === "Patryk";
  const healthCenter = findHealthCenterByNeighborhood("Ruzafa");
  const doctor = healthCenter.availableDoctors[0];

  const applicant: SipApplicant = {
    id: isPatryk ? "sip-patryk" : "sip-marlena",
    partnerKey: partner,
    fullName: isPatryk ? "Patryk Wieczorek" : "Marlena",
    docType: "PASSPORT",
    docNumber: isPatryk ? "EA7291048" : "EB8392019",
    nationality: "Polaca (UE)",
    birthDate: isPatryk ? "1992-04-15" : "1994-08-22",
    birthPlace: isPatryk ? "Warszawa, Polska" : "Kraków, Polska",
    gender: isPatryk ? "M" : "F",
    addressValencia: "Carrer de Russafa 24, pta 6",
    postalCode: "46004",
    neighborhood: "Ruzafa (Russafa)",
    phone: isPatryk ? "+48 500 000 070" : "+48 600 000 567",
    email: isPatryk ? "patryk@example.com" : "marlena@example.com",
  };

  return {
    applicant,
    coveragePathway: pathway,
    isPadronCompleted: false,
    padronIssuedDate: "2026-11-21",
    socialSecurityNumber: isPatryk ? "461234567890" : undefined,
    hasInssEntitlementCert: isPatryk,
    s1FormCertificateNumber: !isPatryk ? "PL/S1/2026/099482" : undefined,
    isS1ValidatedByInss: !isPatryk,
    assignedHealthCenter: healthCenter,
    assignedDoctor: doctor,
    submissionOffice: healthCenter.name,
    officialFormCode: "Solicitud de Tarjeta Sanitaria Individual (SIP) - GVA Sanitat",
    portalUrl: OFFICIAL_SIP_PORTALS.sanitatGva,
    notes: "Presentar en el mostrador del Centro de Salud con volante de empadronamiento y pasaporte original.",
  };
}

/**
 * Generates consistent official reference code for SIP dossier printouts.
 */
export function generateSipReferenceCode(dateStr?: string): string {
  const date = dateStr || new Date().toISOString().split("T")[0];
  return "VLC-SIP-" + date.replace(/-/g, "");
}
