/**
 * Valencian Public Healthcare Onboarding & SIP Registration Engine
 * Administered by Conselleria de Sanitat Universal i Salut Pública (Generalitat Valenciana).
 * Handles Centro de Salud assignment, primary care doctor allocation, S1 Form vs Alta Autónomo
 * entitlement checklists, statutory prerequisite gating, and A4 printable SIP application dossiers.
 */

import type { Language } from "@/lib/i18n/translations";

const SIP_PATHWAY_TEXT: Record<
  Language,
  Record<SipCoveragePathway, { title: string; description: string; steps: { title: string; description: string }[] }>
> = {
  en: {
    alta_autonomo: {
      title: "Steps for option A: Spanish Social Security as self-employed (Autónomo, RETA)",
      description: "You join Spanish social security as a self-employed professional (B2B). This gives you and the family members on your insurance full public healthcare in Valencia.",
      steps: [
        { title: "Get your social security number (NAF)", description: "Apply for the NAF online on the Import@ss portal of the Social Security Treasury (TGSS) with your NIE or passport." },
        { title: "Register your business with the tax office (Modelo 036 / 037)", description: "Tell the tax office (AEAT) that you are starting your business, under the right activity code (epígrafe IAE)." },
        { title: "Register as self-employed (alta en RETA)", description: "Register with social security as self-employed within 30 days of starting your business. The state flat rate (tarifa plana) is €80 a month." },
        { title: "Download your health cover certificate from the INSS", description: "Get the official INSS certificate (Documento de Acreditación del Derecho a la Asistencia Sanitaria) online and bring it to the health centre." },
        { title: "Register at the health centre and get the SIP card", description: "Bring the INSS certificate, the padrón certificate and your passport or NIE to the health centre desk. They will assign your family doctor (médico de cabecera)." },
      ],
    },
    s1_polish_nfz: {
      title: "Steps for option B: form S1 from the Polish NFZ",
      description: "Your right to public healthcare moves from Poland to Spain under EU Regulations 883/2004 and 987/2009. This route is for remote workers and pensioners.",
      steps: [
        { title: "Ask the NFZ in Poland for form S1", description: "Request form S1 (Zaświadczenie o prawie do świadczeń rzeczowych) from your regional NFZ branch (Mazowiecki OW NFZ, Warsaw)." },
        { title: "Book an appointment at CAISS / INSS in Valencia", description: "Book an appointment at a social security information office (CAISS) in Valencia (Calle Bailén 9 or Sant Vicent Màrtir 92)." },
        { title: "Register form S1 with the INSS", description: "Bring the original S1 from the NFZ with your padrón certificate and passport. The INSS then issues your Spanish health cover document." },
        { title: "Register at your health centre and get the SIP card", description: "Give the INSS document to the health centre in your area (for example Ruzafa or Botànic). They will assign your family doctor." },
      ],
    },
  },
  pl: {
    alta_autonomo: {
      title: "Kroki dla opcji A: hiszpańskie ubezpieczenie społeczne jako osoba samozatrudniona (Autónomo, RETA)",
      description: "Zgłaszasz się do hiszpańskiego ubezpieczenia społecznego jako osoba samozatrudniona (B2B). Daje to Tobie i osobom zgłoszonym do Twojego ubezpieczenia pełny dostęp do publicznej opieki zdrowotnej w Walencji.",
      steps: [
        { title: "Uzyskaj numer ubezpieczenia społecznego (NAF)", description: "Złóż wniosek o NAF online na portalu Import@ss hiszpańskiego urzędu ubezpieczeń (TGSS), podając NIE lub paszport." },
        { title: "Zgłoś działalność w urzędzie skarbowym (Modelo 036 / 037)", description: "Zgłoś w urzędzie skarbowym (AEAT) rozpoczęcie działalności z właściwym kodem działalności (epígrafe IAE)." },
        { title: "Zarejestruj się jako osoba samozatrudniona (alta en RETA)", description: "Zarejestruj się w ubezpieczeniu społecznym jako osoba samozatrudniona w ciągu 30 dni od rozpoczęcia działalności. Państwowa stawka ryczałtowa (tarifa plana) to 80 € miesięcznie." },
        { title: "Pobierz z INSS zaświadczenie o prawie do opieki zdrowotnej", description: "Pobierz online oficjalne zaświadczenie INSS (Documento de Acreditación del Derecho a la Asistencia Sanitaria) i zabierz je do przychodni." },
        { title: "Zapisz się w przychodni i odbierz kartę SIP", description: "Zanieś do rejestracji w przychodni zaświadczenie INSS, zaświadczenie o zameldowaniu i paszport lub NIE. Tam zostanie przydzielony lekarz rodzinny (médico de cabecera)." },
      ],
    },
    s1_polish_nfz: {
      title: "Kroki dla opcji B: formularz S1 z polskiego NFZ",
      description: "Prawo do publicznej opieki zdrowotnej przechodzi z Polski do Hiszpanii na podstawie rozporządzeń UE 883/2004 i 987/2009. Ta ścieżka jest dla osób pracujących zdalnie i emerytów.",
      steps: [
        { title: "Poproś NFZ w Polsce o formularz S1", description: "Złóż wniosek o formularz S1 (Zaświadczenie o prawie do świadczeń rzeczowych) w swoim oddziale wojewódzkim NFZ (Mazowiecki OW NFZ, Warszawa)." },
        { title: "Umów wizytę w CAISS / INSS w Walencji", description: "Umów wizytę w biurze informacji ubezpieczeń społecznych (CAISS) w Walencji (Calle Bailén 9 lub Sant Vicent Màrtir 92)." },
        { title: "Zarejestruj formularz S1 w INSS", description: "Zanieś oryginał S1 z NFZ razem z zaświadczeniem o zameldowaniu i paszportem. INSS wyda wtedy hiszpański dokument o prawie do opieki zdrowotnej." },
        { title: "Zapisz się w swojej przychodni i odbierz kartę SIP", description: "Oddaj dokument z INSS w przychodni w swojej okolicy (np. Ruzafa lub Botànic). Tam zostanie przydzielony lekarz rodzinny." },
      ],
    },
  },
};

const SIP_PREREQUISITE_TEXT: Record<Language, Record<"padronMissing" | "padronMissingBlocker" | "padronExpired" | "padronExpiredBlocker" | "identity" | "socialSecurity" | "s1", string>> = {
  en: {
    padronMissing: "Padrón certificate for your Valencia address (Certificado de Empadronamiento), required",
    padronMissingBlocker: "You need the padrón certificate (Certificado de Empadronamiento) first. Your address decides your health area (Zona Básica de Salud) and your health centre.",
    padronExpired: "Padrón certificate is too old (it must be less than 3 months old)",
    padronExpiredBlocker: "Your padrón certificate (Certificado de Empadronamiento) is more than 3 months old. Ask the Ajuntament de València for a new one (volante).",
    identity: "Valid passport number or NIE of the applicant",
    socialSecurity: "Spanish social security number (NAF) or the INSS health cover certificate",
    s1: "Form S1 from the NFZ, registered at CAISS / INSS Valencia",
  },
  pl: {
    padronMissing: "Zaświadczenie o zameldowaniu w Walencji (Certificado de Empadronamiento), wymagane",
    padronMissingBlocker: "Najpierw potrzebne jest zaświadczenie o zameldowaniu (Certificado de Empadronamiento). Od adresu zależy rejon (Zona Básica de Salud) i przychodnia.",
    padronExpired: "Zaświadczenie o zameldowaniu jest za stare (musi mieć mniej niż 3 miesiące)",
    padronExpiredBlocker: "Zaświadczenie o zameldowaniu (Certificado de Empadronamiento) ma więcej niż 3 miesiące. Poproś Ajuntament de València o nowe (volante).",
    identity: "Numer ważnego paszportu lub NIE osoby składającej wniosek",
    socialSecurity: "Hiszpański numer ubezpieczenia społecznego (NAF) lub zaświadczenie INSS o prawie do opieki zdrowotnej",
    s1: "Formularz S1 z NFZ, zarejestrowany w CAISS / INSS Valencia",
  },
};

const SIP_SCHEDULE_TEXT: Record<Language, Record<string, string>> = {
  en: {
    "Lunes a Viernes: 08:00 - 21:00": "Monday to Friday: 08:00–21:00",
    "Lunes a Sábado: 15:00 - 08:00 • Domingos y Festivos: 24h": "Monday to Saturday: 15:00–08:00 • Sundays and public holidays: 24 hours",
    "Lunes a Sábado: 15:00 - 08:00 • Festivos: 24h": "Monday to Saturday: 15:00–08:00 • Public holidays: 24 hours",
    "Tardes desde las 15:00 y fines de semana 24h": "Afternoons from 15:00 and weekends 24 hours",
    "Noches y fines de semana 24h": "Nights and weekends 24 hours",
  },
  pl: {
    "Lunes a Viernes: 08:00 - 21:00": "Od poniedziałku do piątku: 08:00–21:00",
    "Lunes a Sábado: 15:00 - 08:00 • Domingos y Festivos: 24h": "Od poniedziałku do soboty: 15:00–08:00 • Niedziele i święta: całą dobę",
    "Lunes a Sábado: 15:00 - 08:00 • Festivos: 24h": "Od poniedziałku do soboty: 15:00–08:00 • Święta: całą dobę",
    "Tardes desde las 15:00 y fines de semana 24h": "Po południu od 15:00, w weekendy całą dobę",
    "Noches y fines de semana 24h": "Noce i weekendy całą dobę",
  },
};

export function localizeSipSchedule(schedule: string, language: Language): string {
  return SIP_SCHEDULE_TEXT[language][schedule] ?? schedule;
}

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
export function getSipEntitlementChecklist(pathway: SipCoveragePathway, language: Language = "en"): SipPathwayChecklist {
  const text = SIP_PATHWAY_TEXT[language][pathway];
  if (pathway === "alta_autonomo") {
    return {
      pathway: "alta_autonomo",
      title: text.title,
      authority: "Instituto Nacional de la Seguridad Social (INSS) & TGSS",
      description: text.description,
      steps: [
        { stepNumber: 1, ...text.steps[0], officialUrl: "https://portal.seg-social.gob.es", authority: "TGSS Import@ss" },
        { stepNumber: 2, ...text.steps[1], officialUrl: "https://sede.agenciatributaria.gob.es", authority: "Agencia Tributaria (AEAT)" },
        { stepNumber: 3, ...text.steps[2], officialUrl: "https://portal.seg-social.gob.es", authority: "TGSS" },
        { stepNumber: 4, ...text.steps[3], officialUrl: OFFICIAL_SIP_PORTALS.inssAsistenciaSanitaria, authority: "INSS" },
        { stepNumber: 5, ...text.steps[4], officialUrl: OFFICIAL_SIP_PORTALS.sanitatGva, authority: "Conselleria de Sanitat Universal" },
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
    title: text.title,
    authority: "Narodowy Fundusz Zdrowia (NFZ) & CAISS / INSS Valencia",
    description: text.description,
    steps: [
      { stepNumber: 1, ...text.steps[0], officialUrl: OFFICIAL_SIP_PORTALS.nfzPolandS1, authority: "NFZ Polska (Centrala)" },
      { stepNumber: 2, ...text.steps[1], officialUrl: OFFICIAL_SIP_PORTALS.sedeSeguridadSocial, authority: "CAISS / INSS Valencia" },
      { stepNumber: 3, ...text.steps[2], officialUrl: OFFICIAL_SIP_PORTALS.inssAsistenciaSanitaria, authority: "INSS España" },
      { stepNumber: 4, ...text.steps[3], officialUrl: OFFICIAL_SIP_PORTALS.sanitatGva, authority: "Centro de Salud / Conselleria de Sanitat" },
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
  currentDate: string = new Date().toISOString().split("T")[0],
  language: Language = "en"
): PrerequisiteGatingResult {
  const text = SIP_PREREQUISITE_TEXT[language];
  const missing: string[] = [];
  const warnings: string[] = [];
  let blockerMessage: string | undefined;

  // Gate 1: Padrón Municipal verification
  if (!data.isPadronCompleted || !data.padronIssuedDate) {
    missing.push(text.padronMissing);
    blockerMessage = text.padronMissingBlocker;
  } else {
    // Check 3 months validity (< 90 days)
    const pDate = new Date(data.padronIssuedDate);
    const cDate = new Date(currentDate);
    const daysDiff = Math.round((cDate.getTime() - pDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDiff > 90) {
      missing.push(text.padronExpired);
      blockerMessage = text.padronExpiredBlocker;
    }
  }

  // Gate 2: Identity document verification
  if (!data.applicant.docNumber || data.applicant.docNumber.trim() === "") {
    missing.push(text.identity);
  }

  // Gate 3: Entitlement verification by pathway
  const isEntitlementMissingByPathway: Record<SipCoveragePathway, boolean> = {
    alta_autonomo: !data.socialSecurityNumber && !data.hasInssEntitlementCert,
    s1_polish_nfz: !data.s1FormCertificateNumber || !data.isS1ValidatedByInss,
  };
  const entitlementText: Record<SipCoveragePathway, string> = {
    alta_autonomo: text.socialSecurity,
    s1_polish_nfz: text.s1,
  };
  if (isEntitlementMissingByPathway[data.coveragePathway]) {
    missing.push(entitlementText[data.coveragePathway]);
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
