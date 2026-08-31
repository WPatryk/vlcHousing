export const WARSAW_ROOMS = [
  "Kitchen",
  "Living Room",
  "Bedroom",
  "Bathroom",
  "Hallway",
  "Balcony",
] as const;

export type WarsawRoom = (typeof WARSAW_ROOMS)[number];

export const WARSAW_ITEM_CATEGORIES = [
  "Furniture",
  "Appliances",
  "Kitchenware",
  "Electronics",
  "Fixtures",
  "Other",
] as const;

export type WarsawItemCategory = (typeof WARSAW_ITEM_CATEGORIES)[number];

export const WARSAW_ITEM_CONDITIONS = [
  "brand_new",
  "good",
  "fair",
  "needs_repair",
] as const;

export type WarsawItemCondition = (typeof WARSAW_ITEM_CONDITIONS)[number];

export interface WarsawApartmentItemInput {
  id?: number;
  itemName: string;
  room: string;
  category?: string | null;
  quantity?: number | null;
  condition?: string | null;
  estimatedValuePln?: number | null;
  isEssential?: boolean | null;
  notes?: string | null;
  createdAt?: string | null;
}

export interface WarsawInventorySummary {
  totalItems: number;
  totalValuePln: number;
  totalValueEur: number;
  essentialCount: number;
  nonEssentialCount: number;
  conditions: {
    brand_new: number;
    good: number;
    fair: number;
    needs_repair: number;
  };
}

export interface RoomInventoryGroup {
  room: WarsawRoom;
  items: WarsawApartmentItemInput[];
  totalItems: number;
  totalValuePln: number;
  essentialCount: number;
}

export interface ConditionBadgeConfig {
  label: string;
  badgeColor: string;
  textColor: string;
  borderColor: string;
}

export interface UtilityMeterItem {
  id: string;
  namePl: string;
  meterNumber: string;
  location: string;
  unit: "kWh" | "m³" | "GJ" | "jedn.";
  initialReading: string;
  finalReading?: string;
  tariffOrNotes?: string;
}

export interface HandoverKeyItem {
  id: string;
  namePl: string;
  quantity: number;
  description?: string;
}

export interface HandoverProtocolDetails {
  protocolType?: "handover_to_tenant" | "return_from_tenant";
  propertyAddress: string;
  handoverDate: string;
  landlordName: string;
  landlordId?: string;
  landlordPhone?: string;
  tenantName: string;
  tenantId?: string;
  tenantPhone?: string;
  meters?: UtilityMeterItem[];
  keys?: HandoverKeyItem[];
  electricityMeterReading?: string;
  coldWaterMeterReading?: string;
  hotWaterMeterReading?: string;
  heatingMeterReading?: string;
  keysHandedOver?: string[];
  generalNotes?: string;
  legalClauses?: string[];
}

export function getDefaultHandoverMeters(): UtilityMeterItem[] {
  return [
    {
      id: "electricity",
      namePl: "Energia elektryczna (Prąd)",
      meterNumber: "E-748219/2021",
      location: "Klatka schodowa / Szacht",
      unit: "kWh",
      initialReading: "14820.5",
      tariffOrNotes: "Taryfa G11",
    },
    {
      id: "cold_water",
      namePl: "Woda zimna (ZW)",
      meterNumber: "ZW-094182",
      location: "Łazienka / Szacht",
      unit: "m³",
      initialReading: "312.45",
      tariffOrNotes: "Licznik z nakładką radiową",
    },
    {
      id: "hot_water",
      namePl: "Woda ciepła (CW)",
      meterNumber: "CW-082194",
      location: "Łazienka / Szacht",
      unit: "m³",
      initialReading: "189.12",
      tariffOrNotes: "Licznik z nakładką radiową",
    },
    {
      id: "heating",
      namePl: "Centralne Ogrzewanie (C.O.)",
      meterNumber: "CO-551029",
      location: "Szacht korytarz",
      unit: "GJ",
      initialReading: "42.18",
      tariffOrNotes: "Ciepłomierz mieszkaniowy",
    },
  ];
}

export function getDefaultHandoverKeys(): HandoverKeyItem[] {
  return [
    {
      id: "door_keys",
      namePl: "Klucze do drzwi wejściowych (Gerda/atest)",
      quantity: 2,
      description: "2 komplety kluczy (po 2 sztuki w komplecie)",
    },
    {
      id: "intercom_fobs",
      namePl: "Chipy / Pastylki do domofonu",
      quantity: 2,
      description: "Chipy RFID zbliżeniowe do klatki schodowej",
    },
    {
      id: "mailbox",
      namePl: "Klucz do skrzynki pocztowej",
      quantity: 1,
      description: "Klucz standardowy skrzynkowy",
    },
    {
      id: "garage_remote",
      namePl: "Pilot do bramy garażowej / szlabanu",
      quantity: 1,
      description: "Pilot dwukanałowy",
    },
    {
      id: "trash_key",
      namePl: "Klucz / Dostęp do altany śmietnikowej",
      quantity: 1,
      description: "Klucz uniwersalny / kod dostępu",
    },
  ];
}

export function getStandardPolishHandoverClauses(
  protocolType: "handover_to_tenant" | "return_from_tenant" = "handover_to_tenant"
): string[] {
  if (protocolType === "return_from_tenant") {
    return [
      "Wynajmujący potwierdza odbiór Lokalu mieszkalnego wraz z elementami wyposażenia określonymi w niniejszym protokole.",
      "Strony wspólnie ustaliły stan zużycia lokalu i wyposażenia wynikający z prawidłowej eksploatacji (art. 675 § 1 Kodeksu Cywilnego).",
      "Stany liczników wskazane w pkt 2 stanowią podstawę do ostatecznego rozliczenia kaucji i opłat eksploatacyjnych.",
      "Najemca zwrócił wszystkie pobrane komplety kluczy, chipów i pilotów określone w pkt 3.",
      "Protokół sporządzono w dwóch jednobrzmiących egzemplarzach, po jednym dla każdej ze Stron.",
    ];
  }

  return [
    "Najemca oświadcza, że dokonał szczegółowych oględzin Lokalu mieszkalnego, zapoznał się z jego stanem technicznym, wyposażeniem i instalacjami oraz potwierdza, że Lokal znajduje się w stanie zdatnym do umówionego użytku.",
    "Wskazane w pkt 2 stany liczników mediów stanowią podstawę do bieżącego rozliczania kosztów zużycia mediów w okresie trwania Umowy Najmu.",
    "Najemca kwituje odbiór wyszczególnionych w pkt 3 kluczy, chipów i pilotów dostępu oraz zobowiązuje się do ich zwrotu w stanie kompletnym po wygaśnięciu umowy.",
    "Najemca zobowiązuje się do używania Lokalu i jego wyposażenia zgodnie z przeznaczeniem oraz dbania o jego należyty stan techniczny (art. 681 Kodeksu Cywilnego).",
    "Protokół sporządzono w dwóch jednobrzmiących egzemplarzach, po jednym dla każdej ze Stron.",
  ];
}

/**
 * Calculates aggregated metrics across the Warsaw apartment retained inventory.
 */
export function calculateInventorySummary(
  items: WarsawApartmentItemInput[],
  exchangeRate: number = 4.30
): WarsawInventorySummary {
  let totalItems = 0;
  let totalValuePln = 0;
  let essentialCount = 0;
  let nonEssentialCount = 0;

  const conditions = {
    brand_new: 0,
    good: 0,
    fair: 0,
    needs_repair: 0,
  };

  items.forEach((item) => {
    const qty = Math.max(1, item.quantity || 1);
    totalItems += qty;

    const val = Number(item.estimatedValuePln) || 0;
    totalValuePln += val * qty;

    if (item.isEssential) {
      essentialCount += qty;
    } else {
      nonEssentialCount += qty;
    }

    const cond = (item.condition || "good") as WarsawItemCondition;
    if (cond in conditions) {
      conditions[cond] += qty;
    } else {
      conditions.good += qty;
    }
  });

  const rate = exchangeRate > 0 ? exchangeRate : 4.30;
  const totalValueEur = Math.round((totalValuePln / rate) * 100) / 100;

  return {
    totalItems,
    totalValuePln,
    totalValueEur,
    essentialCount,
    nonEssentialCount,
    conditions,
  };
}

/**
 * Groups items by apartment room.
 */
export function groupItemsByRoom(
  items: WarsawApartmentItemInput[]
): RoomInventoryGroup[] {
  return WARSAW_ROOMS.map((room) => {
    const roomItems = items.filter(
      (item) => (item.room || "").toLowerCase() === room.toLowerCase()
    );

    const totalItems = roomItems.reduce(
      (sum, item) => sum + Math.max(1, item.quantity || 1),
      0
    );

    const totalValuePln = roomItems.reduce(
      (sum, item) => sum + (Number(item.estimatedValuePln) || 0) * Math.max(1, item.quantity || 1),
      0
    );

    const essentialCount = roomItems.filter((i) => i.isEssential).length;

    return {
      room,
      items: roomItems,
      totalItems,
      totalValuePln,
      essentialCount,
    };
  });
}

/**
 * Returns visual configuration badges for condition tags.
 */
export function getConditionBadgeConfig(
  condition: string | null | undefined
): ConditionBadgeConfig {
  switch (condition) {
    case "brand_new":
      return {
        label: "Nowy (Brand New)",
        badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
        textColor: "text-emerald-700",
        borderColor: "border-emerald-300",
      };
    case "fair":
      return {
        label: "Ślady użytkowania (Fair)",
        badgeColor: "bg-amber-100 text-amber-800 border-amber-300",
        textColor: "text-amber-700",
        borderColor: "border-amber-300",
      };
    case "needs_repair":
      return {
        label: "Wymaga naprawy (Needs Repair)",
        badgeColor: "bg-rose-100 text-rose-800 border-rose-300",
        textColor: "text-rose-700",
        borderColor: "border-rose-300",
      };
    case "good":
    default:
      return {
        label: "Dobry (Good)",
        badgeColor: "bg-sky-100 text-sky-800 border-sky-300",
        textColor: "text-sky-700",
        borderColor: "border-sky-300",
      };
  }
}

/**
 * Generates formatted text/markdown for a Polish Tenant Handover Protocol (Protokół zdawczo-odbiorczy).
 */
export function generateHandoverProtocolText(
  details: HandoverProtocolDetails,
  items: WarsawApartmentItemInput[]
): string {
  const grouped = groupItemsByRoom(items);

  let inventorySections = "";
  for (const group of grouped) {
    if (group.items.length === 0) continue;
    inventorySections += `\n### ${group.room.toUpperCase()} (Pozycji: ${group.items.length}, Wartość szac.: ${group.totalValuePln.toLocaleString()} PLN)\n`;
    inventorySections += `| Lp. | Przedmiot / Wyposażenie | Kategoria | Ilość | Stan techniczny | Uwagi / Numery seryjne |\n`;
    inventorySections += `| --- | --- | --- | --- | --- | --- |\n`;

    group.items.forEach((item, index) => {
      const condLabel = getConditionBadgeConfig(item.condition).label;
      const notes = item.notes ? item.notes.replace(/\|/g, "/") : "-";
      inventorySections += `| ${index + 1} | ${item.itemName} | ${item.category || "Inne"} | ${item.quantity || 1} | ${condLabel} | ${notes} |\n`;
    });
  }

  // Handle structured meters or fallback
  let metersText = "";
  if (details.meters && details.meters.length > 0) {
    metersText = details.meters
      .map(
        (m) =>
          `- **${m.namePl}** (Nr: ${m.meterNumber || "---"} | ${m.location}): **${m.initialReading || "---"} ${m.unit}** ${m.tariffOrNotes ? `(${m.tariffOrNotes})` : ""}`
      )
      .join("\n");
  } else {
    metersText = `- **Energia elektryczna**: ${details.electricityMeterReading || "--- kWh"}\n- **Woda zimna**: ${details.coldWaterMeterReading || "--- m³"}\n- **Woda ciepła**: ${details.hotWaterMeterReading || "--- m³"}\n- **Centralne ogrzewanie (C.O.)**: ${details.heatingMeterReading || "--- GJ"}`;
  }

  // Handle structured keys or fallback
  let keysText = "";
  if (details.keys && details.keys.length > 0) {
    keysText = details.keys
      .map((k) => `- ${k.quantity}x **${k.namePl}** ${k.description ? `(${k.description})` : ""}`)
      .join("\n");
  } else if (details.keysHandedOver && details.keysHandedOver.length > 0) {
    keysText = details.keysHandedOver.map((k) => `- ${k}`).join("\n");
  } else {
    keysText = "- 2x Komplety kluczy do lokalu\n- 1x Klucz do skrzynki pocztowej\n- 2x Chip do klatki";
  }

  const clauses = details.legalClauses || getStandardPolishHandoverClauses(details.protocolType);
  const clausesText = clauses.map((c, i) => `${i + 1}. ${c}`).join("\n");

  return `
# PROTOKÓŁ ZDAWCZO-ODBIORCZY LOKALU MIESZKALNEGO

Sporządzony w dniu **${details.handoverDate}** w Warszawie, do Umowy Najmu Lokalu Mieszkalnego.

## 1. DANE STRON I PRZEDMIOTU NAJMU
- **Adres lokalu**: ${details.propertyAddress}
- **Wynajmujący (Zdający)**: ${details.landlordName} ${details.landlordId ? `(Dowód/PESEL: ${details.landlordId})` : ""} ${details.landlordPhone ? `tel: ${details.landlordPhone}` : ""}
- **Najemca (Odbierający)**: ${details.tenantName} ${details.tenantId ? `(Dowód/PESEL: ${details.tenantId})` : ""} ${details.tenantPhone ? `tel: ${details.tenantPhone}` : ""}

## 2. STANY LICZNIKÓW MEDIÓW NA DZIEŃ PRZEKAZANIA
${metersText}

## 3. PRZEKAZANE KLUCZE I DOSTĘPY
${keysText}

## 4. SPIS WYPOSAŻENIA, MEBLI I SPRZĘTU AGD/RTV
${inventorySections || "Brak pozycji w spisie inwentarza."}

## 5. OŚWIADCZENIA STRON I UWAGI
${clausesText}

${details.generalNotes ? `\n**Dodatkowe uwagi i ustalenia stron**:\n${details.generalNotes}\n` : ""}

---

**WYNAJMUJĄCY (Zdający):**                             **NAJEMCA (Odbierający):**

___________________________                           ___________________________
podpis Wynajmującego                                  podpis Najemcy
`.trim();
}
