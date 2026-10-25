import { DEFAULT_ROUTE_DISTANCE_LABEL } from "@/lib/routes/route_catalog";

/**
 * Relocation Master Document Binder & 1-Click Dossier Exporter
 * Bundles and coordinates all 10 statutory A4 printable dossiers.
 */

export interface MasterDossierItem {
  id: string;
  category: "housing" | "warsaw" | "pet" | "transit" | "landing";
  titleEn: string;
  titlePl: string;
  subtitleEn: string;
  subtitlePl: string;
  jurisdiction: string;
  pagesEstimate: number;
  isReady: boolean;
  refPrefix: string;
}

export interface MasterDossierBundleSummary {
  totalDossiers: number;
  readyDossiersCount: number;
  totalPagesEstimate: number;
  dossiers: MasterDossierItem[];
  bundleRefCode: string;
  generatedDate: string;
}

/**
 * Returns the catalog of all 10 official statutory relocation dossiers.
 */
export function getMasterDossierCatalog(): MasterDossierItem[] {
  return [
    {
      id: "solvency_dossier",
      category: "housing",
      titleEn: "Tenant Solvency Dossier (Seguro de Impago)",
      titlePl: "Dossier Wypłacalności Najemcy (Seguro de Impago)",
      subtitleEn: "Underwritten by ARAG / Caser with B2B income, DTI < 35%, and liquid runway",
      subtitlePl: "Ocena ryzyka ARAG / Caser, dochody B2B, DTI < 35% i rezerwy finansowe",
      jurisdiction: "ES Arrendamientos",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-SOLV",
    },
    {
      id: "warsaw_handover",
      category: "warsaw",
      titleEn: "Warsaw Handover Protocol (Protokół zdawczo-odbiorczy)",
      titlePl: "Warszawski Protokół Zdawczo-Odbiorczy Mieszkania",
      subtitleEn: "Structured utility meters, key counts, fixture catalog, and Civil Code art. 675",
      subtitlePl: "Stany liczników, klucze, inwentarz wyposażenia i klauzule art. 675 k.c.",
      jurisdiction: "PL Kodeks Cywilny",
      pagesEstimate: 2,
      isReady: true,
      refPrefix: "WAW-PROT",
    },
    {
      id: "pet_transit_pass",
      category: "pet",
      titleEn: "EU Pet Transit Compliance Pass & Travel Dossier",
      titlePl: "Paszport Podróży Zwierzęcia UE & Zgodność Weterynaryjna",
      subtitleEn: "ISO 11784/11785 microchip, EU 576/2013 21-day rabies clearance, and carrier bounds",
      subtitlePl: "Mikroczip ISO, 21 dni kwarantanny wścieklizny UE 576/2013 i wymiary klatki",
      jurisdiction: "EU 576/2013",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "PET-PASS",
    },
    {
      id: "road_emergency_dossier",
      category: "transit",
      titleEn: `Route A ${DEFAULT_ROUTE_DISTANCE_LABEL} Road Trip & Emergency Dossier`,
      titlePl: `Trasa A ${DEFAULT_ROUTE_DISTANCE_LABEL}: Karta Drogowa & Procedury Awaryjne`,
      subtitleEn: "4-day checkpoint itinerary, 24h assistance hotlines in PL/DE/FR/ES, and toll badges",
      subtitlePl: "Plan 4 dni podróży, infolinie assistance PL/DE/FR/ES i transpondery",
      jurisdiction: "EU Transit Corridor",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "ROAD-EMERG",
    },
    {
      id: "dgt_matriculation",
      category: "landing",
      titleEn: "DGT Vehicle Matriculation & Modelo 06 Dossier",
      titlePl: "Legalizacja Samochodu DGT & Zwolnienie Podatkowe Modelo 06",
      subtitleEn: "Ley 38/1992 Art. 66.1.d 100% tax exemption, ITV checklist, and IVTM municipal tax",
      subtitlePl: "100% zwolnienia z akcyzy (Modelo 06), przegląd ITV i podatek drogowy IVTM",
      jurisdiction: "DGT / AEAT España",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "DGT-M06",
    },
    {
      id: "lau_contract_audit",
      category: "housing",
      titleEn: "Valencia Rental Contract & LAU 12/2023 Audit Sheet",
      titlePl: "Audyt Umowy Najmu w Walencji & Zgodność z LAU 12/2023",
      subtitleEn: "0€ tenant agency fee, 1m fianza + max 2m guarantee cap, and 5-yr statutory duration",
      subtitlePl: "0€ prowizji od najemcy, limit 1m kaucji + max 2m gwarancji, ochrona 5 lat",
      jurisdiction: "LAU & Ley 12/2023",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "LAU-AUDIT",
    },
    {
      id: "transit_pocket_card",
      category: "transit",
      titleEn: "Mobile Offline Transit Pocket Card & Road Dossier",
      titlePl: "Kieszonkowa Karta Tranzytowa Offline & Dossier Drogowe",
      subtitleEn: "Foldable 4-panel A4 emergency hotlines, vehicle credentials, microchip IDs, and hotel vouchers",
      subtitlePl: "Składana 4-panelowa karta A4: telefony alarmowe, polisa OC/AC, mikroczip psa i rezerwacje hoteli",
      jurisdiction: "EU Transit Corridor",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "ROAD-POCKET",
    },
    {
      id: "padron_dossier",
      category: "landing",
      titleEn: "Empadronamiento Municipal Dossier (Padrón de Habitantes)",
      titlePl: "Urzędowy Wniosek o Zameldowanie (Padrón Municipal)",
      subtitleEn: "Ajuntament de València registration packet, lease proof, and dual-partner application",
      subtitlePl: "Pakiet meldunkowy w Urzędzie Miasta Walencja, umowa najmu i wniosek dla pary",
      jurisdiction: "Ajuntament de València",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-PADRON",
    },
    {
      id: "ex18_dossier",
      category: "landing",
      titleEn: "NIE Verde / EX-18 EU Citizen Registration Dossier",
      titlePl: "Wniosek o NIE Verde / Rejestracja Obywatela UE (Modelo EX-18)",
      subtitleEn: "Policía Nacional EU registry, proof of funds, and Tasa 790-012 receipt package",
      subtitlePl: "Rejestracja w Policji Krajowej, potwierdzenie środków finansowych i opłata Tasa 790-012",
      jurisdiction: "Policía Nacional / Extranjería",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-EX18",
    },
    {
      id: "sip_healthcare_dossier",
      category: "landing",
      titleEn: "SIP Public Healthcare & Doctor Onboarding Dossier",
      titlePl: "Wniosek o Kartę Zdrowia SIP & Wybór Lekarza Rodzinnego",
      subtitleEn: "Conselleria de Sanitat Universal registration, Centro de Salud & family doctor assignment",
      subtitlePl: "Rejestracja w Conselleria de Sanitat, przypisanie Centro de Salud i lekarza pierwszego kontaktu",
      jurisdiction: "GVA Sanitat Universal",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-SIP",
    },
    {
      id: "sepa_mandate",
      category: "landing",
      titleEn: "SEPA Direct Debit Mandate (Orden de Domiciliación)",
      titlePl: "Polecenie Zapłaty SEPA (Orden de Domiciliación SEPA)",
      subtitleEn: "EPC Core Direct Debit authorization for utilities, community fees, and rent routing",
      subtitlePl: "Zgoda na polecenie zapłaty SEPA CORE dla mediów (prąd, woda, internet, czynsz)",
      jurisdiction: "SEPA EPC / Banco de España",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-SEPA",
    },
  ];
}

/**
 * Calculates summary metrics for the relocation document binder.
 */
export function calculateMasterDossierBundleSummary(
  targetDate?: string,
  dossiersList?: MasterDossierItem[]
): MasterDossierBundleSummary {
  const dossiers = dossiersList ?? getMasterDossierCatalog();
  const dateStr = targetDate || new Date().toISOString().split("T")[0];
  const bundleRefCode = "VLC-BUNDLE-" + dateStr.replace(/-/g, "");

  const totalDossiers = dossiers.length;
  const readyDossiersCount = dossiers.filter((d) => d.isReady).length;
  const totalPagesEstimate = dossiers.reduce((acc, d) => acc + d.pagesEstimate, 0);

  return {
    totalDossiers,
    readyDossiersCount,
    totalPagesEstimate,
    dossiers,
    bundleRefCode,
    generatedDate: dateStr,
  };
}


