import { translations } from "@/lib/i18n/translations";
import { formatNumber } from "@/lib/calculators/currency_converter";
import { formatRelocationDate } from "@/lib/calculators/relocation_profile";

import {
  Property,
  CargoBox,
  CargoItem,
  Milestone,
  WarsawApartmentItem,
  PetTransitStep,
  RelocationExpense,
} from "@/db/schema";
import { getMasterDossierCatalog } from "@/lib/export/master_dossier";

const RENT_CENT_DECIMALS = 2;

const SEARCH_LABELS: Record<string, readonly [string, string]> = {
  "interested": [
    "Interested",
    "Do rozważenia"
  ],
  "contacted": [
    "Contacted",
    "Po kontakcie"
  ],
  "visited": [
    "Viewed",
    "Obejrzane"
  ],
  "applied": [
    "Application sent",
    "Zgłoszenie wysłane"
  ],
  "accepted": [
    "Accepted",
    "Zaakceptowane"
  ],
  "rejected": [
    "Rejected",
    "Odrzucone"
  ],
  "purchased": [
    "Bought",
    "Kupione"
  ],
  "rented": [
    "Rented",
    "Wynajęte"
  ],
  "pending": [
    "To do",
    "Do zrobienia"
  ],
  "in_progress": [
    "In progress",
    "W trakcie"
  ],
  "completed": [
    "Done",
    "Gotowe"
  ],
  "blocked": [
    "Blocked",
    "Zablokowane"
  ],
  "Car Trunk": [
    "Car luggage",
    "Bagaż do auta"
  ],
  "Courier Freight": [
    "Courier",
    "Kurier"
  ],
  "Sell WAW": [
    "Sell in Warsaw",
    "Sprzedaż w Warszawie"
  ],
  "Buy VLC": [
    "Buy in Valencia",
    "Zakup w Walencji"
  ],
  "brand_new": [
    "New",
    "Nowe"
  ],
  "good": [
    "Good",
    "Dobry"
  ],
  "fair": [
    "Worn",
    "Zużyte"
  ],
  "needs_repair": [
    "Needs repair",
    "Do naprawy"
  ],
  "Furniture": [
    "Furniture",
    "Meble"
  ],
  "Appliances": [
    "Appliances",
    "Sprzęt AGD"
  ],
  "Kitchenware": [
    "Kitchenware",
    "Wyposażenie kuchni"
  ],
  "Electronics": [
    "Electronics",
    "Elektronika"
  ],
  "Fixtures": [
    "Fixed fittings",
    "Stałe wyposażenie"
  ],
  "Other": [
    "Other",
    "Inne"
  ],
  "Phase 1: Warsaw Exit": [
    "Leaving Warsaw",
    "Wyjazd z Warszawy"
  ],
  "Phase 2: Cargo & Rentals": [
    "Packing and housing",
    "Pakowanie i mieszkanie"
  ],
  "Phase 3: Road & Pet Transit": [
    "Car and pet travel",
    "Podróż autem i zwierzęta"
  ],
  "Phase 4: Valencia Landing": [
    "Life in Valencia",
    "Życie w Walencji"
  ]
};

function searchLabel(value: string | null, language: "en" | "pl") {
  return SEARCH_LABELS[value ?? ""]?.[language === "pl" ? 1 : 0] ?? value ?? "";
}

export type SearchResultCategory =
  | "workspaces"
  | "properties"
  | "cargo"
  | "timeline"
  | "handover"
  | "pet"
  | "dossiers"
  | "actions";

export interface SearchItem {
  id: string;
  category: SearchResultCategory;
  titleEn: string;
  titlePl: string;
  subtitleEn?: string;
  subtitlePl?: string;
  keywords: string[];
  assignedTo?: "Patryk" | "Marlena" | "Both" | "all";
  routeTab?: string;
  actionId?: string;
  badge?: string;
  shortcut?: string;
  metadata?: Record<string, unknown>;
}

export interface SearchResult {
  item: SearchItem;
  score: number;
  matchedTokens: string[];
}

export interface SearchIndexData {
  properties?: Property[];
  cargoBoxes?: CargoBox[];
  cargoItems?: CargoItem[];
  milestones?: Milestone[];
  warsawItems?: WarsawApartmentItem[];
  petSteps?: PetTransitStep[];
  expenses?: RelocationExpense[];
}

export interface SearchOptions {
  partner?: string; // 'all' | 'Patryk' | 'Marlena' | 'Both'
  category?: SearchResultCategory;
  limit?: number;
  language?: "en" | "pl";
}

/**
 * Normalizes text for search indexing and query matching:
 * - Converts to lowercase & trims
 * - Removes Polish, Spanish, and standard Latin diacritics (accents, tildes, cedillas, slashes)
 */
export function normalizeSearchText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .trim()
    .replace(/\u0142/g, "l")
    .replace(/\u0141/g, "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Checks whether an item matches the partner filter.
 */
function matchesPartnerFilter(
  itemPartner: string | undefined,
  selectedPartner: string | undefined
): boolean {
  if (!selectedPartner || selectedPartner === "all") return true;
  if (!itemPartner || itemPartner === "Both" || itemPartner === "all") return true;
  return itemPartner === selectedPartner;
}

/**
 * Calculates relevance match score for a single item against query tokens.
 */
function calculateScore(
  item: SearchItem,
  queryTokens: string[],
  normalizedQuery: string
): { score: number; matchedTokens: string[] } {
  if (queryTokens.length === 0) return { score: 10, matchedTokens: [] };

  const normTitleEn = normalizeSearchText(item.titleEn);
  const normTitlePl = normalizeSearchText(item.titlePl);
  const normSubEn = normalizeSearchText(item.subtitleEn || "");
  const normSubPl = normalizeSearchText(item.subtitlePl || "");
  const normKeywords = item.keywords.map((k) => normalizeSearchText(k));
  const normBadge = normalizeSearchText(item.badge || "");
  const normCategory = normalizeSearchText(item.category);

  const fullSearchCorpus = [
    normTitleEn,
    normTitlePl,
    normSubEn,
    normSubPl,
    ...normKeywords,
    normBadge,
    normCategory,
  ].join(" ");

  const matchedTokens: string[] = [];

  for (const token of queryTokens) {
    if (fullSearchCorpus.includes(token)) {
      matchedTokens.push(token);
    }
  }

  // AND semantics: all query tokens must appear in the corpus
  if (matchedTokens.length < queryTokens.length) {
    return { score: 0, matchedTokens: [] };
  }

  let score = 0;

  // Exact phrase match in titles
  if (normTitleEn === normalizedQuery || normTitlePl === normalizedQuery) {
    score += 150;
  } else if (normTitleEn.startsWith(normalizedQuery) || normTitlePl.startsWith(normalizedQuery)) {
    score += 80;
  } else if (normTitleEn.includes(normalizedQuery) || normTitlePl.includes(normalizedQuery)) {
    score += 50;
  }

  // Token level matches
  for (const token of queryTokens) {
    if (normTitleEn.includes(token) || normTitlePl.includes(token)) {
      score += 30;
    }
    if (normSubEn.includes(token) || normSubPl.includes(token)) {
      score += 15;
    }
    if (normKeywords.some((k) => k.includes(token))) {
      score += 10;
    }
    if (normBadge.includes(token)) {
      score += 8;
    }
  }

  // Category specific base weights
  if (item.category === "workspaces") score += 20;
  if (item.category === "actions") score += 15;

  return { score, matchedTokens };
}

/**
 * Builds static workspace items for the command palette.
 */
function getWorkspaceItems(): SearchItem[] {
  return [
    {
      id: "ws_mission_control",
      category: "workspaces",
      titleEn: translations.en.nav.missionControl,
      titlePl: translations.pl.nav.missionControl,
      subtitleEn: "Your move at a glance and today’s tasks",
      subtitlePl: "Podsumowanie przeprowadzki i zadania na dziś",
      keywords: ["overview", "dashboard", "sync", "pulpit", "podsumowanie", "start", "hud"],
      routeTab: "mission-control",
      shortcut: "1",
      badge: "Workspace [1]",
    },
    {
      id: "ws_timeline",
      category: "workspaces",
      titleEn: translations.en.nav.timeline,
      titlePl: translations.pl.nav.timeline,
      subtitleEn: "Tasks, deadlines and calendar",
      subtitlePl: "Zadania, terminy i kalendarz",
      keywords: ["timeline", "tasks", "milestones", "zadania", "terminy", "kalendarz", "faza", "t-30"],
      routeTab: "timeline",
      shortcut: "2",
      badge: "Workspace [2]",
    },
    {
      id: "ws_runway",
      category: "workspaces",
      titleEn: translations.en.nav.runway,
      titlePl: translations.pl.nav.runway,
      subtitleEn: "Income, expenses and savings for the move",
      subtitlePl: "Dochody, wydatki i oszczędności na przeprowadzkę",
      keywords: ["budget", "runway", "expenses", "finances", "budzet", "wydatki", "koszty", "pieniadze"],
      routeTab: "runway",
      shortcut: "3",
      badge: "Workspace [3]",
    },
    {
      id: "ws_housing",
      category: "workspaces",
      titleEn: translations.en.nav.housing,
      titlePl: translations.pl.nav.housing,
      subtitleEn: "Homes, viewings and rental documents",
      subtitlePl: "Mieszkania, oglądanie ofert i dokumenty do najmu",
      keywords: ["housing", "rent", "flat", "apartment", "mieszkanie", "wynajem", "idealista", "ruzafa", "botanic"],
      routeTab: "housing",
      shortcut: "4",
      badge: "Workspace [4]",
    },
    {
      id: "ws_warsaw_handover",
      category: "workspaces",
      titleEn: translations.en.nav.warsawHandover,
      titlePl: translations.pl.nav.warsawHandover,
      subtitleEn: "Meter readings, furniture and the handover record",
      subtitlePl: "Liczniki, wyposażenie i protokół zdania mieszkania",
      keywords: ["warsaw", "handover", "protokol", "zdanie", "warszawa", "liczniki", "kaucja", "meble"],
      routeTab: "warsaw-handover",
      shortcut: "5",
      badge: "Workspace [5]",
    },
    {
      id: "ws_cargo",
      category: "workspaces",
      titleEn: translations.en.nav.cargo,
      titlePl: translations.pl.nav.cargo,
      subtitleEn: "Car luggage, boxes and courier parcels",
      subtitlePl: "Bagaż w aucie, pudła i przesyłki kurierskie",
      keywords: ["cargo", "box", "freight", "courier", "trunk", "bagaz", "paczki", "kartony", "kurier"],
      routeTab: "cargo",
      shortcut: "6",
      badge: "Workspace [6]",
    },
    {
      id: "ws_pet_transit",
      category: "workspaces",
      titleEn: translations.en.nav.petTransit,
      titlePl: translations.pl.nav.petTransit,
      subtitleEn: "Pet documents, vaccinations and travel",
      subtitlePl: "Dokumenty zwierząt, szczepienia i podróż",
      keywords: ["pet", "cats", "vet", "passport", "rabies", "koty", "zwierzeta", "weterynarz", "paszport"],
      routeTab: "pet-transit",
      shortcut: "7",
      badge: "Workspace [7]",
    },
    {
      id: "ws_road_trip",
      category: "workspaces",
      titleEn: translations.en.nav.roadTrip,
      titlePl: translations.pl.nav.roadTrip,
      subtitleEn: "Route, driving days, stops and hotels",
      subtitlePl: "Trasa, dni jazdy, postoje i hotele",
      keywords: ["road", "driving", "transit", "route", "fuel", "tolls", "samochod", "trasa", "autostrady", "paliwo"],
      routeTab: "road-trip",
      shortcut: "8",
      badge: "Workspace [8]",
    },
    {
      id: "ws_valencia_landing",
      category: "workspaces",
      titleEn: translations.en.nav.valenciaLanding,
      titlePl: translations.pl.nav.valenciaLanding,
      subtitleEn: "Local registration, healthcare and banking",
      subtitlePl: "Meldunek, opieka zdrowotna i bank",
      keywords: ["landing", "nie", "padron", "sip", "rivia", "sepa", "urzedy", "meldunek", "zdrowie", "bank"],
      routeTab: "valencia-landing",
      shortcut: "9",
      badge: "Workspace [9]",
    },
  ];
}

/**
 * Builds quick action items for language, partner, settings, and exports.
 */
function getActionItems(): SearchItem[] {
  return [
    {
      id: "action_lang_pl",
      category: "actions",
      titleEn: "Switch to Polish (Polski)",
      titlePl: "Zmień język na polski",
      subtitleEn: "Show the app in Polish",
      subtitlePl: "Ustaw język interfejsu na polski",
      keywords: ["polish", "polski", "pl", "jezyk", "tlumaczenie", "language"],
      actionId: "switch_lang_pl",
      badge: "🇵🇱 PL",
    },
    {
      id: "action_lang_en",
      category: "actions",
      titleEn: "Switch to English",
      titlePl: "Zmień język na angielski",
      subtitleEn: "Show the app in English",
      subtitlePl: "Ustaw język interfejsu na angielski",
      keywords: ["english", "angielski", "en", "jezyk", "translation", "language"],
      actionId: "switch_lang_en",
      badge: "🇬🇧 EN",
    },
    {
      id: "action_partner_all",
      category: "actions",
      titleEn: "Show everyone’s items",
      titlePl: "Pokaż sprawy wszystkich",
      subtitleEn: "Show all tasks, cargo and listings for Patryk & Marlena",
      subtitlePl: "Pokaż wszystkie zadania, bagaże i mieszkania dla całej rodziny",
      keywords: ["all", "family", "rodzina", "wszyscy", "filtr", "partner"],
      actionId: "filter_partner_all",
      badge: "Family",
    },
    {
      id: "action_partner_patryk",
      category: "actions",
      titleEn: "Show Patryk’s items",
      titlePl: "Pokaż sprawy Patryka",
      subtitleEn: "Tasks, boxes and homes assigned to Patryk",
      subtitlePl: "Pokaż wyłącznie zadania i bagaże przypisane do Patryka",
      keywords: ["patryk", "tasks", "zadania", "filtr"],
      actionId: "filter_partner_patryk",
      badge: "Patryk",
    },
    {
      id: "action_partner_marlena",
      category: "actions",
      titleEn: "Show Marlena’s items",
      titlePl: "Pokaż sprawy Marleny",
      subtitleEn: "Tasks, boxes and homes assigned to Marlena",
      subtitlePl: "Pokaż wyłącznie zadania, koty i rzeczy Marleny",
      keywords: ["marlena", "tasks", "zadania", "filtr", "koty"],
      actionId: "filter_partner_marlena",
      badge: "Marlena",
    },
    {
      id: "action_open_settings",
      category: "actions",
      titleEn: "Move settings and target arrival",
      titlePl: "Ustawienia przeprowadzki i docelowy przyjazd",
      subtitleEn: "Edit target arrival, household income, car load and savings",
      subtitlePl: "Zmień docelowy przyjazd, dochody, obciążenie auta i oszczędności",
      keywords: ["settings", "profile", "ustawienia", "profil", "data", "przychody", "konfiguracja"],
      actionId: "open_settings",
      badge: "Settings",
    },
    {
      id: "action_open_diagnostics",
      category: "actions",
      titleEn: "App status and backups",
      titlePl: "Stan aplikacji i kopie zapasowe",
      subtitleEn: "Check the connection and download a backup copy",
      subtitlePl: "Sprawdź połączenie i pobierz kopię zapasową",
      keywords: ["diagnostics", "sync", "backup", "kopia", "baza", "turso", "sqlite", "health"],
      actionId: "open_diagnostics",
      badge: "Sync HUD",
    },
    {
      id: "action_open_master_dossier",
      category: "actions",
      titleEn: "Documents for the move",
      titlePl: "Dokumenty do przeprowadzki",
      subtitleEn: "Preview and print your documents",
      subtitlePl: "Przejrzyj i wydrukuj dokumenty",
      keywords: ["dossier", "print", "binder", "segregator", "drukuj", "dokumenty", "pdf", "a4"],
      actionId: "open_master_dossier",
      badge: "A4 Binder",
    },
  ];
}

/**
 * Builds statutory dossier search items.
 */
function getDossierItems(): SearchItem[] {
  const catalog = getMasterDossierCatalog();
  return catalog.map((d) => ({
    id: `dossier_${d.id}`,
    category: "dossiers" as const,
    titleEn: d.titleEn,
    titlePl: d.titlePl,
    subtitleEn: `${d.subtitleEn} • ${d.jurisdiction}`,
    subtitlePl: `${d.subtitlePl} • ${d.jurisdiction}`,
    keywords: [
      d.refPrefix,
      d.jurisdiction,
      "dossier",
      "print",
      "a4",
      "wniosek",
      "urzad",
      "legal",
      ...d.titleEn.split(" "),
      ...d.titlePl.split(" "),
    ],
    routeTab: "valencia-landing",
    actionId: `open_dossier_${d.id}`,
    badge: d.refPrefix,
    metadata: { dossierId: d.id, pagesEstimate: d.pagesEstimate },
  }));
}

/**
 * Builds property search items.
 */
function getPropertyItems(properties: Property[]): SearchItem[] {
  const rentDecimals = (price: number) => Number.isInteger(price) ? 0 : RENT_CENT_DECIMALS;
  return properties.map((p) => ({
    id: `property_${p.id}`,
    category: "properties" as const,
    titleEn: `${p.title} (€${formatNumber(p.price, rentDecimals(p.price), "en")}/month)`,
    titlePl: `${p.title} (€${formatNumber(p.price, rentDecimals(p.price), "pl")}/mies.)`,
    subtitleEn: `${p.neighborhood || ""}${p.district ? `, ${p.district}` : ""} • Status: ${searchLabel(p.status || "interested", "en")}`,
    subtitlePl: `${p.neighborhood || ""}${p.district ? `, ${p.district}` : ""} • Status: ${searchLabel(p.status || "interested", "pl")}`,
    keywords: [
      p.neighborhood || "",
      p.district || "",
      p.address || "",
      p.propertyType || "",
      p.status || "",
      `€${p.price}`,
      `${p.price}`,
      "rent",
      "wynajem",
      "mieszkanie",
    ].filter((k): k is string => Boolean(k)),
    assignedTo: (p.assignedTo as SearchItem["assignedTo"]) || "Both",
    routeTab: "housing",
    badge: `€${p.price}/m`,
    metadata: { propertyId: p.id, price: p.price, status: p.status },
  }));
}

/**
 * Builds cargo box search items.
 */
function getCargoItems(cargoBoxes: CargoBox[]): SearchItem[] {
  return cargoBoxes.map((b) => ({
    id: `cargo_${b.id}`,
    category: "cargo" as const,
    titleEn: `${b.boxNumber}: ${b.title}`,
    titlePl: `${b.boxNumber}: ${b.title}`,
    subtitleEn: `${searchLabel(b.channel, "en")} • Room: ${b.destinationRoom || "Living Room"} • Carrier: ${b.carrierName || "N/A"}`,
    subtitlePl: `${searchLabel(b.channel, "pl")} • Pokój: ${b.destinationRoom || "Salon"} • Przewoźnik: ${b.carrierName || "Brak"}`,
    keywords: [
      b.boxNumber,
      b.title,
      b.channel,
      b.trackingCode || "",
      b.carrierName || "",
      b.destinationRoom || "",
      b.status || "",
      "cargo",
      "box",
      "karton",
      "paczka",
    ].filter((k): k is string => Boolean(k)),
    assignedTo: (b.assignedTo as SearchItem["assignedTo"]) || "Both",
    routeTab: "cargo",
    badge: b.channel,
    metadata: { boxId: b.id, boxNumber: b.boxNumber, trackingCode: b.trackingCode },
  }));
}

/**
 * Builds timeline milestone search items.
 */
function getMilestoneItems(milestones: Milestone[]): SearchItem[] {
  return milestones.map((m) => ({
    id: `milestone_${m.id}`,
    category: "timeline" as const,
    titleEn: m.title,
    titlePl: m.title,
    subtitleEn: `${searchLabel(m.phase, "en")} • Due: ${formatRelocationDate(m.targetDate, "en")} • ${searchLabel(m.status, "en")}`,
    subtitlePl: `${searchLabel(m.phase, "pl")} • Termin: ${formatRelocationDate(m.targetDate, "pl")} • ${searchLabel(m.status, "pl")}`,
    keywords: [
      m.phase,
      m.track,
      m.status,
      m.priority || "",
      m.targetDate,
      "task",
      "milestone",
      "zadanie",
      "termin",
    ].filter((k): k is string => Boolean(k)),
    assignedTo: (m.assignedTo as SearchItem["assignedTo"]) || "Both",
    routeTab: "timeline",
    badge: m.targetDate ? `Due ${m.targetDate.slice(5)}` : "Task",
    metadata: { milestoneId: m.id, phaseId: m.phaseId, status: m.status },
  }));
}

/**
 * Builds Warsaw handover item search items.
 */
function getWarsawItems(warsawItems: WarsawApartmentItem[]): SearchItem[] {
  return warsawItems.map((w) => ({
    id: `warsaw_${w.id}`,
    category: "handover" as const,
    titleEn: `Warsaw: ${w.itemName}`,
    titlePl: `Warszawa: ${w.itemName}`,
    subtitleEn: `Room: ${w.room} • Category: ${searchLabel(w.category || "Furniture", "en")} • Condition: ${searchLabel(w.condition || "good", "en")}`,
    subtitlePl: `Pokój: ${w.room} • Kategoria: ${searchLabel(w.category || "Furniture", "pl")} • Stan: ${searchLabel(w.condition || "good", "pl")}`,
    keywords: [w.itemName, w.room, w.category || "", w.condition || "", "warszawa", "meble", "wyposazenie"].filter((k): k is string => Boolean(k)),
    routeTab: "warsaw-handover",
    badge: w.room,
    metadata: { itemId: w.id, room: w.room },
  }));
}

/**
 * Builds pet transit step search items.
 */
function getPetStepItems(petSteps: PetTransitStep[]): SearchItem[] {
  return petSteps.map((p) => ({
    id: `pet_${p.id}`,
    category: "pet" as const,
    titleEn: `Pet Care: ${p.title}`,
    titlePl: `Koty: ${p.title}`,
    subtitleEn: `${p.complianceRule || "EU Travel Rule"} • Status: ${searchLabel(p.status, "en")}`,
    subtitlePl: `${p.complianceRule || "Wymóg podróży UE"} • Status: ${searchLabel(p.status, "pl")}`,
    keywords: [p.title, p.stepCode, p.complianceRule || "", p.status || "", "koty", "pet", "weterynarz", "paszport"].filter((k): k is string => Boolean(k)),
    assignedTo: (p.assignedTo as SearchItem["assignedTo"]) || "Marlena",
    routeTab: "pet-transit",
    badge: "EU Vet",
    metadata: { stepId: p.id, stepCode: p.stepCode },
  }));
}

/**
 * Builds the comprehensive search index across all data sources.
 */
export function buildSearchIndex(data: SearchIndexData): SearchItem[] {
  const items: SearchItem[] = [
    ...getWorkspaceItems(),
    ...getActionItems(),
    ...getDossierItems(),
  ];

  if (data.properties?.length) {
    items.push(...getPropertyItems(data.properties));
  }
  if (data.cargoBoxes?.length) {
    items.push(...getCargoItems(data.cargoBoxes));
  }
  if (data.milestones?.length) {
    items.push(...getMilestoneItems(data.milestones));
  }
  if (data.warsawItems?.length) {
    items.push(...getWarsawItems(data.warsawItems));
  }
  if (data.petSteps?.length) {
    items.push(...getPetStepItems(data.petSteps));
  }

  return items;
}

/**
 * Executes a search query across the search index.
 */
export function searchIndex(
  index: SearchItem[],
  query: string,
  options?: SearchOptions
): SearchResult[] {
  const normalizedQuery = normalizeSearchText(query);
  const queryTokens = normalizedQuery
    .split(/\s+/)
    .filter((token) => token.length > 0);

  const selectedPartner = options?.partner;
  const targetCategory = options?.category;
  const limit = options?.limit || 40;

  const results: SearchResult[] = [];

  for (const item of index) {
    // Partner filtering
    if (!matchesPartnerFilter(item.assignedTo, selectedPartner)) {
      continue;
    }

    // Category filtering
    if (targetCategory && item.category !== targetCategory) {
      continue;
    }

    const { score, matchedTokens } = calculateScore(item, queryTokens, normalizedQuery);

    if (score > 0) {
      results.push({ item, score, matchedTokens });
    }
  }

  // Sort descending by relevance score
  results.sort((a, b) => b.score - a.score);

  return results.slice(0, limit);
}

/**
 * Groups search results by category in a predefined logical display order.
 */
export function groupSearchResults(
  results: SearchResult[]
): Record<SearchResultCategory, SearchResult[]> {
  const initial: Record<SearchResultCategory, SearchResult[]> = {
    workspaces: [],
    actions: [],
    properties: [],
    cargo: [],
    timeline: [],
    handover: [],
    pet: [],
    dossiers: [],
  };

  for (const result of results) {
    const cat = result.item.category;
    if (initial[cat]) {
      initial[cat].push(result);
    }
  }

  return initial;
}


