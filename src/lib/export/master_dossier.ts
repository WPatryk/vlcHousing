
/**
 * Relocation Master Document Binder & 1-Click Dossier Exporter
 * Bundles and coordinates all 10 statutory A4 printable dossiers.
 */

export type DocumentOutputLanguage = "es" | "esVa" | "esEn" | "pl" | "en" | "screen";

export interface MasterDossierItem {
  id: string;
  category: "housing" | "warsaw" | "pet" | "transit" | "landing";
  titleEn: string;
  titlePl: string;
  subtitleEn: string;
  subtitlePl: string;
  outputLanguage: DocumentOutputLanguage;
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
 * Returns the catalog of all printable relocation documents.
 * outputLanguage is the language the printed page is written in, not the screen language.
 */
export function getMasterDossierCatalog(): MasterDossierItem[] {
  return [
    {
      id: "solvency_dossier",
      category: "housing",
      titleEn: "Solvency summary for the landlord (Seguro de Impago)",
      titlePl: "Podsumowanie wypłacalności dla wynajmującego (Seguro de Impago)",
      subtitleEn: "Income, rent as a share of income (35% comparison) and savings, for the landlord or rent-guarantee insurer. An estimate, not an insurer decision.",
      subtitlePl: "Dochód, czynsz jako część dochodu (porównanie z 35%) i oszczędności dla wynajmującego lub ubezpieczyciela czynszu. To szacunek, nie decyzja ubezpieczyciela.",
      outputLanguage: "es",
      jurisdiction: "ES Arrendamientos",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-SOLV",
    },
    {
      id: "warsaw_handover",
      category: "warsaw",
      titleEn: "Warsaw flat handover record (protokół zdawczo-odbiorczy)",
      titlePl: "Protokół zdawczo-odbiorczy mieszkania w Warszawie",
      subtitleEn: "Meter readings, keys, furniture list and the statements of both sides (art. 675 of the Polish Civil Code).",
      subtitlePl: "Odczyty liczników, klucze, spis wyposażenia i oświadczenia stron (art. 675 Kodeksu cywilnego).",
      outputLanguage: "pl",
      jurisdiction: "PL Kodeks Cywilny",
      pagesEstimate: 2,
      isReady: true,
      refPrefix: "WAW-PROT",
    },
    {
      id: "pet_transit_pass",
      category: "pet",
      titleEn: "EU pet travel pass",
      titlePl: "Karta podróży zwierzęcia (UE)",
      subtitleEn: "Microchip, rabies vaccination with the 21-day wait (EU 576/2013) and carrier details.",
      subtitlePl: "Mikroczip, szczepienie przeciw wściekliźnie z 21-dniowym okresem oczekiwania (UE 576/2013) i dane transportera.",
      outputLanguage: "en",
      jurisdiction: "EU 576/2013",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "PET-PASS",
    },
    {
      id: "road_emergency_dossier",
      category: "transit",
      titleEn: "Emergency information for the trip",
      titlePl: "Informacje awaryjne na podróż",
      subtitleEn: "Saved day plan, overnight stays, emergency numbers, equipment and tolls for the selected route.",
      subtitlePl: "Zapisany plan dni, noclegi, numery alarmowe, wyposażenie i opłaty dla wybranej trasy.",
      outputLanguage: "screen",
      jurisdiction: "EU",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "ROAD-EMERG",
    },
    {
      id: "dgt_matriculation",
      category: "landing",
      titleEn: "Car registration in Spain (DGT and Modelo 06)",
      titlePl: "Rejestracja auta w Hiszpanii (DGT i Modelo 06)",
      subtitleEn: "Steps and documents for Spanish plates, the Modelo 06 registration tax exemption, the ITV inspection and Valencia road tax (IVTM).",
      subtitlePl: "Kroki i dokumenty do hiszpańskiej rejestracji, zwolnienia z podatku rejestracyjnego (Modelo 06), przeglądu ITV i podatku drogowego w Walencji (IVTM).",
      outputLanguage: "es",
      jurisdiction: "DGT / AEAT España",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "DGT-M06",
    },
    {
      id: "lau_contract_audit",
      category: "housing",
      titleEn: "Rental contract check (LAU and Ley 12/2023)",
      titlePl: "Sprawdzenie umowy najmu (LAU i Ley 12/2023)",
      subtitleEn: "Checked contract terms such as the agency fee, deposit and guarantee limits and contract length. Suggested replies stay in Spanish.",
      subtitlePl: "Sprawdzone warunki umowy, np. prowizja agencji, limity kaucji i gwarancji oraz długość umowy. Proponowane odpowiedzi są po hiszpańsku.",
      outputLanguage: "screen",
      jurisdiction: "LAU & Ley 12/2023",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "LAU-AUDIT",
    },
    {
      id: "transit_pocket_card",
      category: "transit",
      titleEn: "Pocket card for the trip",
      titlePl: "Karta podręczna na podróż",
      subtitleEn: "One A4 page folded into four: emergency numbers, car and tolls, pet details and booked hotels.",
      subtitlePl: "Jedna strona A4 złożona na cztery: numery alarmowe, auto i opłaty, dane zwierzęcia i zarezerwowane hotele.",
      outputLanguage: "screen",
      jurisdiction: "EU",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "ROAD-POCKET",
    },
    {
      id: "padron_dossier",
      category: "landing",
      titleEn: "Padrón registration request (Ajuntament de València)",
      titlePl: "Wniosek o zameldowanie (padrón, Ajuntament de València)",
      subtitleEn: "Town hall registration for both of you, with the rental contract as proof of address.",
      subtitlePl: "Zameldowanie w urzędzie miasta dla was obojga, z umową najmu jako dowodem adresu.",
      outputLanguage: "esVa",
      jurisdiction: "Ajuntament de València",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-PADRON",
    },
    {
      id: "ex18_dossier",
      category: "landing",
      titleEn: "EU registration certificate and NIE (form EX-18)",
      titlePl: "Zaświadczenie o rejestracji obywatela UE i NIE (formularz EX-18)",
      subtitleEn: "For the Policía Nacional: proof of funds, health cover and the Tasa 790-012 receipt.",
      subtitlePl: "Dla Policía Nacional: dowód środków, ubezpieczenie zdrowotne i potwierdzenie opłaty Tasa 790-012.",
      outputLanguage: "es",
      jurisdiction: "Policía Nacional / Extranjería",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-EX18",
    },
    {
      id: "sip_healthcare_dossier",
      category: "landing",
      titleEn: "SIP health card and family doctor",
      titlePl: "Karta zdrowia SIP i lekarz rodzinny",
      subtitleEn: "Registration with the Valencian health service, your health centre (Centro de Salud) and family doctor.",
      subtitlePl: "Rejestracja w walenckiej służbie zdrowia, przychodnia (Centro de Salud) i lekarz rodzinny.",
      outputLanguage: "esVa",
      jurisdiction: "GVA Sanitat Universal",
      pagesEstimate: 1,
      isReady: true,
      refPrefix: "VLC-SIP",
    },
    {
      id: "sepa_mandate",
      category: "landing",
      titleEn: "SEPA direct debit mandate (Orden de Domiciliación)",
      titlePl: "Polecenie zapłaty SEPA (Orden de Domiciliación)",
      subtitleEn: "Lets a company take regular payments from your Spanish bank account, for example for electricity, water, internet or rent.",
      subtitlePl: "Pozwala firmie pobierać regularne płatności z hiszpańskiego konta, np. za prąd, wodę, internet lub czynsz.",
      outputLanguage: "esEn",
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


