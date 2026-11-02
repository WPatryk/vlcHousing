/**
 * Valencia Landing Track & Statutory Bureaucracy Engine
 * Handles Empadronamiento, NIE Verde (EX-18), RIVIA, Cl@ve FNMT, SIP Healthcare, and Banking.
 */

import type { Language } from "@/lib/i18n/translations";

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

export type LandingStreamText = Pick<
  BureaucracyStream,
  "title" | "authority" | "officeLocation" | "targetWindowDescription" | "prerequisites" | "requiredDocuments" | "notes"
>;

/** Display text per language, keyed by stream id. Official names stay in brackets inside the explanation. */
export const LANDING_STREAM_TEXT: Record<Language, Record<string, LandingStreamText>> = {
  en: {
    "stream-padron": {
      title: "Address registration (Empadronamiento)",
      authority: "Valencia City Council citizen office (Ajuntament de València, Oficina d'Atenció Ciutadana)",
      officeLocation: "Edifici Tabacalera (Carrer Amadeu de Savoia 11) / Plaça de l'Ajuntament 1",
      targetWindowDescription: "Days 1–14 after arrival",
      prerequisites: [
        "Signed long-term rental contract (Contrato de Arrendamiento)",
        "Latest IBI property tax receipt or a utility bill from the landlord",
      ],
      requiredDocuments: [
        "Original passports (Patryk and Marlena)",
        "Rental contract for your main home (Contrato de Arrendamiento de Vivienda Habitual), at least 6 months, signed by all tenants",
        "Copy of the landlord's DNI/NIE",
        "Registration form (Hoja de Empadronamiento), filled in and signed",
      ],
      notes: "Do this first: NIE Verde, car registration with DGT and the SIP health card all need it.",
    },
    "stream-bank": {
      title: "Spanish bank account (cuenta bancaria)",
      authority: "A bank of your choice (BBVA / Santander / Sabadell / Openbank)",
      officeLocation: "Any branch in Valencia (Calle Colón / Gran Vía)",
      targetWindowDescription: "Days 1–7 after arrival",
      prerequisites: ["Polish passports", "Proof of income from abroad (CEIDG / PIT-36L / employment contract)"],
      requiredDocuments: [
        "Original EU passport",
        "Proof of income or B2B invoice history (translated into English or Spanish)",
        "Polish tax certificate (CFR-1) or Polish tax number (NIP)",
        "Proof of a Spanish address or the rental contract",
      ],
      notes: "You need a Spanish IBAN for SEPA direct debits: rent, Iberdrola electricity and Aguas de Valencia water.",
    },
    "stream-nie-verde": {
      title: "EU citizen registration certificate (NIE Verde)",
      authority: "Foreigners' office or National Police station (Oficina de Extranjería / Comisaría de Policía Nacional)",
      officeLocation: "Comisaría de Policía Valencia - Patraix (Calle dels Gremis 6) / Bailén 9",
      targetWindowDescription: "Days 14–45 after arrival",
      prerequisites: [
        "Padrón certificate (Certificado de Empadronamiento) issued less than 3 months ago",
        "Proof of funds (€7,200+ per person in an EU or Spanish bank) OR a remote-work contract from the EU",
        "Full health insurance (EHIC/EKUZ card or a Spanish private health policy)",
      ],
      requiredDocuments: [
        "Form EX-18 (Modelo EX-18), filled in, two copies",
        "Original EU passport and a photocopy",
        "Padrón certificate (Certificado de Empadronamiento) in Valencia",
        "Bank certificate with a stamp showing enough funds",
        "Proof of payment of fee Tasa 790 código 012 (€12.00, paid at a bank)",
      ],
      notes: "You get a green paper certificate with your permanent NIE number. When booking, choose the appointment type 'POLICIA - CERTIFICADOS UE'.",
    },
    "stream-rivia": {
      title: "Pet registration in RIVIA (Valencian pet register)",
      authority: "Council of Valencian Veterinary Associations (Consell Valencià de Col·legis Veterinaris, RIVIA)",
      officeLocation: "An authorised partner vet clinic in Valencia",
      targetWindowDescription: "Within 30 days of arrival (Ley 2/2023)",
      prerequisites: ["Microchip to ISO 11784/11785", "EU pet passport", "Spanish NIE or a passport"],
      requiredDocuments: [
        "EU pet passport with the rabies vaccination record",
        "Pet microchip number (15 digits)",
        "Owner's NIE or passport and Valencia home address",
      ],
      notes: "Required in the Valencian region. The local vet scans the chip and enters the owner's details in RIVIA within 2 working days.",
    },
    "stream-digital-cert": {
      title: "Digital certificate for online paperwork (FNMT / Cl@ve Permanente)",
      authority: "Spanish Royal Mint (Fábrica Nacional de Moneda y Timbre, FNMT) / Tax Agency online office (Sede AEAT)",
      officeLocation: "Delegación Especial de la AEAT Valencia (Calle Guillem de Castro 4)",
      targetWindowDescription: "Days 15–30 after arrival",
      prerequisites: ["NIE Verde or an NIE number", "Spanish mobile number (for SMS login codes)"],
      requiredDocuments: ["Original passport and NIE certificate", "FNMT application code you get online"],
      notes: "Lets you do official paperwork fully online: DGT Modelo 06, the Spanish Tax Agency (Agencia Tributaria) and the Valencian tax agency.",
    },
    "stream-sip-health": {
      title: "Public healthcare card (Tarjeta Sanitaria SIP)",
      authority: "Valencian health department (Conselleria de Sanitat Universal i Salut Pública)",
      officeLocation: "Health centre (Centro de Salud) for your neighbourhood: Ruzafa / Botànic / Benimaclet",
      targetWindowDescription: "Days 30–60 after arrival",
      prerequisites: ["Padrón certificate (Certificado de Empadronamiento)", "NIE Verde", "Social Security number (NAF) or form S1"],
      requiredDocuments: [
        "Passport and NIE Verde",
        "Padrón certificate (Certificado de Empadronamiento), less than 3 months old",
        "Form S1 from the Polish NFZ OR Spanish Social Security registration (Alta Autónomo / employment contract)",
        "SIP card application form (Solicitud de Tarjeta SIP)",
      ],
      notes: "Gives you a family doctor (Médico de Cabecera) and access to Valencian public healthcare.",
    },
    "stream-telecom": {
      title: "Spanish mobile SIM and home fibre internet",
      authority: "Phone and internet provider (Digi / Movistar / O2 / Orange)",
      officeLocation: "A shop in Valencia or an online order",
      targetWindowDescription: "Days 1–3 after arrival",
      prerequisites: ["Passport or NIE", "Spanish bank IBAN or a credit card", "Apartment address"],
      requiredDocuments: ["Passport / NIE", "Spanish bank account IBAN for the monthly direct debit"],
      notes: "You need a Spanish mobile number (+34) for government SMS login codes and bank confirmation codes.",
    },
  },
  pl: {
    "stream-padron": {
      title: "Zameldowanie (Empadronamiento)",
      authority: "Biuro obsługi mieszkańców Urzędu Miasta Walencji (Ajuntament de València, Oficina d'Atenció Ciutadana)",
      officeLocation: "Edifici Tabacalera (Carrer Amadeu de Savoia 11) / Plaça de l'Ajuntament 1",
      targetWindowDescription: "Dni 1–14 po przyjeździe",
      prerequisites: [
        "Podpisana długoterminowa umowa najmu (Contrato de Arrendamiento)",
        "Ostatnie potwierdzenie podatku od nieruchomości IBI albo rachunek za media od wynajmującego",
      ],
      requiredDocuments: [
        "Oryginały paszportów (Patryk i Marlena)",
        "Umowa najmu głównego mieszkania (Contrato de Arrendamiento de Vivienda Habitual) na co najmniej 6 miesięcy, podpisana przez wszystkich najemców",
        "Kopia DNI/NIE wynajmującego",
        "Formularz zameldowania (Hoja de Empadronamiento), wypełniony i podpisany",
      ],
      notes: "Zrób to najpierw: jest potrzebne do NIE Verde, rejestracji auta w DGT i karty zdrowia SIP.",
    },
    "stream-bank": {
      title: "Hiszpańskie konto bankowe (cuenta bancaria)",
      authority: "Wybrany bank (BBVA / Santander / Sabadell / Openbank)",
      officeLocation: "Dowolny oddział w Walencji (Calle Colón / Gran Vía)",
      targetWindowDescription: "Dni 1–7 po przyjeździe",
      prerequisites: ["Polskie paszporty", "Dowód dochodu z zagranicy (CEIDG / PIT-36L / umowa o pracę)"],
      requiredDocuments: [
        "Oryginał paszportu UE",
        "Dowód dochodu albo historia faktur B2B (przetłumaczone na angielski lub hiszpański)",
        "Polski certyfikat rezydencji podatkowej (CFR-1) albo polski NIP",
        "Potwierdzenie hiszpańskiego adresu albo umowa najmu",
      ],
      notes: "Hiszpański IBAN jest potrzebny do poleceń zapłaty SEPA: czynszu, prądu z Iberdrola i wody z Aguas de Valencia.",
    },
    "stream-nie-verde": {
      title: "Zaświadczenie o rejestracji obywatela UE (NIE Verde)",
      authority: "Biuro ds. cudzoziemców albo komisariat Policji Narodowej (Oficina de Extranjería / Comisaría de Policía Nacional)",
      officeLocation: "Comisaría de Policía Valencia - Patraix (Calle dels Gremis 6) / Bailén 9",
      targetWindowDescription: "Dni 14–45 po przyjeździe",
      prerequisites: [
        "Zaświadczenie o zameldowaniu (Certificado de Empadronamiento) wydane w ciągu ostatnich 3 miesięcy",
        "Dowód środków (ponad 7200 € na osobę w banku w UE lub w Hiszpanii) ALBO umowa o pracę zdalną z UE",
        "Pełne ubezpieczenie zdrowotne (karta EKUZ/EHIC albo hiszpańska prywatna polisa zdrowotna)",
      ],
      requiredDocuments: [
        "Formularz EX-18 (Modelo EX-18), wypełniony, w dwóch egzemplarzach",
        "Oryginał paszportu UE i jego kopia",
        "Zaświadczenie o zameldowaniu (Certificado de Empadronamiento) w Walencji",
        "Zaświadczenie z banku z pieczątką, które pokazuje wystarczające środki",
        "Potwierdzenie zapłaty opłaty Tasa 790 código 012 (12,00 €, płatne w banku)",
      ],
      notes: "Dostaniesz zielone zaświadczenie z numerem NIE na stałe. Przy rezerwacji wybierz typ wizyty „POLICIA - CERTIFICADOS UE”.",
    },
    "stream-rivia": {
      title: "Rejestracja zwierząt w RIVIA (walencki rejestr zwierząt)",
      authority: "Rada Walenckich Izb Weterynaryjnych (Consell Valencià de Col·legis Veterinaris, RIVIA)",
      officeLocation: "Uprawniona klinika weterynaryjna w Walencji",
      targetWindowDescription: "W ciągu 30 dni od przyjazdu (Ley 2/2023)",
      prerequisites: ["Mikroczip zgodny z ISO 11784/11785", "Paszport zwierzęcia UE", "Hiszpański NIE albo paszport"],
      requiredDocuments: [
        "Paszport zwierzęcia UE z wpisem szczepienia na wściekliznę",
        "Numer mikroczipa zwierzęcia (15 cyfr)",
        "NIE albo paszport właściciela i adres zamieszkania w Walencji",
      ],
      notes: "Obowiązkowe w regionie Walencji. Miejscowy weterynarz odczytuje czip i wpisuje dane właściciela do RIVIA w ciągu 2 dni roboczych.",
    },
    "stream-digital-cert": {
      title: "Certyfikat cyfrowy do spraw urzędowych online (FNMT / Cl@ve Permanente)",
      authority: "Hiszpańska mennica państwowa (Fábrica Nacional de Moneda y Timbre, FNMT) / urząd skarbowy online (Sede AEAT)",
      officeLocation: "Delegación Especial de la AEAT Valencia (Calle Guillem de Castro 4)",
      targetWindowDescription: "Dni 15–30 po przyjeździe",
      prerequisites: ["NIE Verde albo numer NIE", "Hiszpański numer komórkowy (do kodów SMS przy logowaniu)"],
      requiredDocuments: ["Oryginał paszportu i zaświadczenie NIE", "Kod wniosku FNMT uzyskany online"],
      notes: "Pozwala załatwiać sprawy urzędowe w całości online: DGT Modelo 06, hiszpański urząd skarbowy (Agencia Tributaria) i walencki urząd podatkowy.",
    },
    "stream-sip-health": {
      title: "Karta publicznej opieki zdrowotnej (Tarjeta Sanitaria SIP)",
      authority: "Walencki departament zdrowia (Conselleria de Sanitat Universal i Salut Pública)",
      officeLocation: "Przychodnia rejonowa (Centro de Salud) dla Twojej dzielnicy: Ruzafa / Botànic / Benimaclet",
      targetWindowDescription: "Dni 30–60 po przyjeździe",
      prerequisites: ["Zaświadczenie o zameldowaniu (Certificado de Empadronamiento)", "NIE Verde", "Numer ubezpieczenia społecznego (NAF) albo formularz S1"],
      requiredDocuments: [
        "Paszport i NIE Verde",
        "Zaświadczenie o zameldowaniu (Certificado de Empadronamiento), nie starsze niż 3 miesiące",
        "Formularz S1 z polskiego NFZ ALBO rejestracja w hiszpańskim ubezpieczeniu społecznym (Alta Autónomo / umowa o pracę)",
        "Wniosek o kartę SIP (Solicitud de Tarjeta SIP)",
      ],
      notes: "Daje lekarza rodzinnego (Médico de Cabecera) i dostęp do publicznej opieki zdrowotnej w Walencji.",
    },
    "stream-telecom": {
      title: "Hiszpańska karta SIM i światłowód w domu",
      authority: "Operator telefonii i internetu (Digi / Movistar / O2 / Orange)",
      officeLocation: "Sklep w Walencji albo zamówienie online",
      targetWindowDescription: "Dni 1–3 po przyjeździe",
      prerequisites: ["Paszport albo NIE", "Hiszpański IBAN albo karta kredytowa", "Adres mieszkania"],
      requiredDocuments: ["Paszport / NIE", "IBAN hiszpańskiego konta do comiesięcznego polecenia zapłaty"],
      notes: "Hiszpański numer (+34) jest potrzebny do kodów SMS przy logowaniu w urzędach i do kodów potwierdzeń z banku.",
    },
  },
};

/** Uses the selected language's text and keeps the stream's status, deadline and fee. */
export function localizeLandingStream(stream: BureaucracyStream, language: Language): BureaucracyStream {
  return { ...stream, ...LANDING_STREAM_TEXT[language][stream.id] };
}

export function getDefaultLandingStreams(): BureaucracyStream[] {
  const text = LANDING_STREAM_TEXT.en;
  return [
    {
      id: "stream-padron",
      order: 1,
      ...text["stream-padron"],
      statutoryDeadlineDays: 30,
      officialPortalUrl: "https://sede.valencia.es",
      officialFormCode: "Solicitud de Alta en el Padrón Municipal",
      officialFeeEur: 0.0,
      assignedPartner: "Both",
      status: "pending",
    },
    {
      id: "stream-bank",
      order: 2,
      ...text["stream-bank"],
      statutoryDeadlineDays: null,
      officialPortalUrl: "https://www.bbva.es",
      officialFeeEur: 0.0,
      assignedPartner: "Both",
      status: "pending",
    },
    {
      id: "stream-nie-verde",
      order: 3,
      ...text["stream-nie-verde"],
      statutoryDeadlineDays: 90,
      officialPortalUrl: "https://sede.administracionespublicas.gob.es/icpplus/citar?comisaria=valencia",
      officialFormCode: "Modelo EX-18",
      officialFeeEur: 12.0,
      assignedPartner: "Both",
      status: "pending",
    },
    {
      id: "stream-rivia",
      order: 4,
      ...text["stream-rivia"],
      statutoryDeadlineDays: 30,
      officialPortalUrl: "https://www.rivia.org",
      officialFeeEur: 25.0,
      assignedPartner: "Marlena",
      status: "pending",
    },
    {
      id: "stream-digital-cert",
      order: 5,
      ...text["stream-digital-cert"],
      statutoryDeadlineDays: null,
      officialPortalUrl: "https://www.sede.fnmt.gob.es",
      officialFormCode: "FNMT Certificado de Persona Física",
      officialFeeEur: 0.0,
      assignedPartner: "Patryk",
      status: "pending",
    },
    {
      id: "stream-sip-health",
      order: 6,
      ...text["stream-sip-health"],
      statutoryDeadlineDays: null,
      officialPortalUrl: "https://www.san.gva.es",
      officialFeeEur: 0.0,
      assignedPartner: "Both",
      status: "pending",
    },
    {
      id: "stream-telecom",
      order: 7,
      ...text["stream-telecom"],
      statutoryDeadlineDays: null,
      officialPortalUrl: "https://www.digimobil.es",
      officialFeeEur: 30.0,
      assignedPartner: "Both",
      status: "pending",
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
