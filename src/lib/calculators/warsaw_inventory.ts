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

export interface HandoverProtocolDetails {
  propertyAddress: string;
  handoverDate: string;
  landlordName: string;
  landlordId?: string;
  tenantName: string;
  tenantId?: string;
  electricityMeterReading?: string;
  coldWaterMeterReading?: string;
  hotWaterMeterReading?: string;
  heatingMeterReading?: string;
  keysHandedOver?: string[];
  generalNotes?: string;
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

  for (const item of items) {
    const qty = item.quantity ?? 1;
    totalItems += qty;
    totalValuePln += (item.estimatedValuePln ?? 0) * qty;

    if (item.isEssential ?? true) {
      essentialCount += qty;
    } else {
      nonEssentialCount += qty;
    }

    const cond = (item.condition as WarsawItemCondition) || "good";
    if (cond in conditions) {
      conditions[cond] += qty;
    } else {
      conditions.good += qty;
    }
  }

  const rate = exchangeRate > 0 ? exchangeRate : 4.30;
  const totalValueEur = totalValuePln / rate;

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
 * Groups inventory items into canonical rooms and calculates room-level metrics.
 */
export function groupItemsByRoom(
  items: WarsawApartmentItemInput[]
): RoomInventoryGroup[] {
  const roomMap: Record<WarsawRoom, WarsawApartmentItemInput[]> = {
    Kitchen: [],
    "Living Room": [],
    Bedroom: [],
    Bathroom: [],
    Hallway: [],
    Balcony: [],
  };

  for (const item of items) {
    const roomKey = item.room as WarsawRoom;
    if (roomKey in roomMap) {
      roomMap[roomKey].push(item);
    } else {
      // Fallback to Living Room if unrecognized
      roomMap["Living Room"].push(item);
    }
  }

  return WARSAW_ROOMS.map((room) => {
    const roomItems = roomMap[room];
    const totalItems = roomItems.reduce((acc, i) => acc + (i.quantity ?? 1), 0);
    const totalValuePln = roomItems.reduce(
      (acc, i) => acc + (i.estimatedValuePln ?? 0) * (i.quantity ?? 1),
      0
    );
    const essentialCount = roomItems.reduce(
      (acc, i) => acc + ((i.isEssential ?? true) ? (i.quantity ?? 1) : 0),
      0
    );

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
        label: "Brand New",
        badgeColor: "bg-emerald-950/80 text-emerald-300 border-emerald-800/60",
        textColor: "text-emerald-400",
        borderColor: "border-emerald-800",
      };
    case "fair":
      return {
        label: "Fair",
        badgeColor: "bg-amber-950/80 text-amber-300 border-amber-800/60",
        textColor: "text-amber-400",
        borderColor: "border-amber-800",
      };
    case "needs_repair":
      return {
        label: "Needs Repair",
        badgeColor: "bg-rose-950/80 text-rose-300 border-rose-800/60",
        textColor: "text-rose-400",
        borderColor: "border-rose-800",
      };
    case "good":
    default:
      return {
        label: "Good",
        badgeColor: "bg-sky-950/80 text-sky-300 border-sky-800/60",
        textColor: "text-sky-400",
        borderColor: "border-sky-800",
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

  const keyList =
    details.keysHandedOver && details.keysHandedOver.length > 0
      ? details.keysHandedOver.map((k) => `- ${k}`).join("\n")
      : "- 2x Komplety kluczy do lokalu\n- 1x Klucz do skrzynki pocztowej\n- 1x Chip do klatki";

  return `
# PROTOKÓŁ ZDAWCZO-ODBIORCZY LOKALU MIESZKALNEGO

Sporządzony w dniu **${details.handoverDate}** w Warszawie, do Umowy Najmu Lokalu Mieszkalnego.

## 1. DANE STRON I PRZEDMIOTU NAJMU
- **Adres lokalu**: ${details.propertyAddress}
- **Wynajmujący (Zdający)**: ${details.landlordName} ${details.landlordId ? `(${details.landlordId})` : ""}
- **Najemca (Odbierający)**: ${details.tenantName} ${details.tenantId ? `(${details.tenantId})` : ""}

## 2. STANY LICZNIKÓW MEDIÓW NA DZIEŃ PRZEKAZANIA
- **Energia elektryczna**: ${details.electricityMeterReading || "--- kWh"}
- **Woda zimna**: ${details.coldWaterMeterReading || "--- m³"}
- **Woda ciepła**: ${details.hotWaterMeterReading || "--- m³"}
- **Centralne ogrzewanie (C.O.)**: ${details.heatingMeterReading || "--- GJ"}

## 3. PRZEKAZANE KLUCZE I DOSTĘPY
${keyList}

## 4. SPIS WYPOSAŻENIA, MEBLI I SPRZĘTU AGD/RTV
${inventorySections || "Brak pozycji w spisie inwentarza."}

## 5. UWAGI I OŚWIADCZENIA STRON
${details.generalNotes || "Najemca oświadcza, że zapoznał się ze stanem technicznym lokalu oraz znajdujących się w nim mebli i urządzeń i nie wnosi zastrzeżeń."}

---

**WYNAJMUJĄCY (Zdający):**                             **NAJEMCA (Odbierający):**

___________________________                           ___________________________
podpis Wynajmującego                                  podpis Najemcy
`.trim();
}
