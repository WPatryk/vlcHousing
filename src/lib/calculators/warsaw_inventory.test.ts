import { describe, it, expect } from "vitest";
import {
  calculateInventorySummary,
  groupItemsByRoom,
  getConditionBadgeConfig,
  generateHandoverProtocolText,
  getDefaultHandoverMeters,
  getDefaultHandoverKeys,
  getStandardPolishHandoverClauses,
  WARSAW_ROOMS,
  WarsawApartmentItemInput,
  HandoverProtocolDetails,
} from "./warsaw_inventory";

describe("Warsaw Apartment Handover & Retained Inventory Calculators", () => {
  const sampleItems: WarsawApartmentItemInput[] = [
    {
      id: 1,
      itemName: "BOSCH Dishwasher SilencePlus 60cm",
      room: "Kitchen",
      category: "Appliances",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 1800,
      isEssential: true,
      notes: "SN: BOSCH-2023-8812, working perfectly",
    },
    {
      id: 2,
      itemName: "Samsung NoFrost Refrigerator Inverter",
      room: "Kitchen",
      category: "Appliances",
      quantity: 1,
      condition: "brand_new",
      estimatedValuePln: 3200,
      isEssential: true,
      notes: "Installed 2026, warranty active",
    },
    {
      id: 3,
      itemName: "Oak Dining Table + 4 Chairs",
      room: "Living Room",
      category: "Furniture",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 2400,
      isEssential: true,
      notes: "Solid wood, minor surface patina",
    },
    {
      id: 4,
      itemName: "Sony 55-inch 4K OLED TV + Wall Mount",
      room: "Living Room",
      category: "Electronics",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 3500,
      isEssential: false,
      notes: "Remote control included",
    },
    {
      id: 5,
      itemName: "King Bed Frame 180x200 + Mattress",
      room: "Bedroom",
      category: "Furniture",
      quantity: 1,
      condition: "good",
      estimatedValuePln: 2800,
      isEssential: true,
    },
    {
      id: 6,
      itemName: "Electrolux Washer-Dryer DualCare",
      room: "Bathroom",
      category: "Appliances",
      quantity: 1,
      condition: "fair",
      estimatedValuePln: 1400,
      isEssential: true,
      notes: "Slight scratch on bottom filter cover",
    },
    {
      id: 7,
      itemName: "Rattan Balcony Table & 2 Chairs",
      room: "Balcony",
      category: "Furniture",
      quantity: 1,
      condition: "needs_repair",
      estimatedValuePln: 400,
      isEssential: false,
      notes: "One chair leg needs tightening",
    },
  ];

  describe("calculateInventorySummary", () => {
    it("computes accurate inventory metrics across all rooms and conditions", () => {
      const summary = calculateInventorySummary(sampleItems, 4.30);

      expect(summary.totalItems).toBe(7);
      expect(summary.totalValuePln).toBe(15500); // 1800+3200+2400+3500+2800+1400+400
      expect(summary.totalValueEur).toBeCloseTo(15500 / 4.30, 2);
      expect(summary.essentialCount).toBe(5);
      expect(summary.nonEssentialCount).toBe(2);

      // Condition counts
      expect(summary.conditions.brand_new).toBe(1);
      expect(summary.conditions.good).toBe(4);
      expect(summary.conditions.fair).toBe(1);
      expect(summary.conditions.needs_repair).toBe(1);
    });

    it("handles empty inventory gracefully", () => {
      const summary = calculateInventorySummary([], 4.30);
      expect(summary.totalItems).toBe(0);
      expect(summary.totalValuePln).toBe(0);
      expect(summary.totalValueEur).toBe(0);
      expect(summary.essentialCount).toBe(0);
      expect(summary.conditions.good).toBe(0);
    });
  });

  describe("groupItemsByRoom", () => {
    it("groups items into canonical rooms with subtotal metrics", () => {
      const grouped = groupItemsByRoom(sampleItems);

      expect(grouped.length).toBe(WARSAW_ROOMS.length);

      const kitchen = grouped.find((g) => g.room === "Kitchen");
      expect(kitchen).toBeDefined();
      expect(kitchen?.items.length).toBe(2);
      expect(kitchen?.totalValuePln).toBe(5000); // 1800 + 3200
      expect(kitchen?.essentialCount).toBe(2);

      const livingRoom = grouped.find((g) => g.room === "Living Room");
      expect(livingRoom?.items.length).toBe(2);
      expect(livingRoom?.totalValuePln).toBe(5900); // 2400 + 3500

      const hallway = grouped.find((g) => g.room === "Hallway");
      expect(hallway?.items.length).toBe(0);
      expect(hallway?.totalValuePln).toBe(0);
    });
  });

  describe("getConditionBadgeConfig", () => {
    it("returns correct color mappings and human labels for all conditions", () => {
      const brandNew = getConditionBadgeConfig("brand_new");
      expect(brandNew.label).toContain("Nowy");
      expect(brandNew.badgeColor).toContain("emerald");

      const good = getConditionBadgeConfig("good");
      expect(good.label).toContain("Dobry");
      expect(good.badgeColor).toContain("sky");

      const fair = getConditionBadgeConfig("fair");
      expect(fair.label).toContain("Ślady");
      expect(fair.badgeColor).toContain("amber");

      const needsRepair = getConditionBadgeConfig("needs_repair");
      expect(needsRepair.label).toContain("Wymaga");
      expect(needsRepair.badgeColor).toContain("rose");
    });
  });

  describe("Utility meters, keys and legal clauses helpers", () => {
    it("returns default meter structure with 4 standard Polish meters", () => {
      const meters = getDefaultHandoverMeters();
      expect(meters.length).toBe(4);
      expect(meters.some((m) => m.id === "electricity")).toBe(true);
      expect(meters.some((m) => m.id === "cold_water")).toBe(true);
      expect(meters.some((m) => m.id === "hot_water")).toBe(true);
      expect(meters.some((m) => m.id === "heating")).toBe(true);
    });

    it("returns default key inventory structure", () => {
      const keys = getDefaultHandoverKeys();
      expect(keys.length).toBeGreaterThanOrEqual(4);
      expect(keys.some((k) => k.id === "door_keys")).toBe(true);
      expect(keys.some((k) => k.id === "intercom_fobs")).toBe(true);
    });

    it("returns Polish legal clauses with civil code references", () => {
      const clauses = getStandardPolishHandoverClauses("handover_to_tenant");
      expect(clauses.length).toBeGreaterThanOrEqual(4);
      expect(clauses.some((c) => c.includes("art. 681"))).toBe(true);

      const returnClauses = getStandardPolishHandoverClauses("return_from_tenant");
      expect(returnClauses.some((c) => c.includes("art. 675"))).toBe(true);
    });
  });

  describe("generateHandoverProtocolText", () => {
    it("generates a comprehensive Polish tenant handover protocol with structured meter readings, keys and item checklist", () => {
      const protocolDetails: HandoverProtocolDetails = {
        propertyAddress: "ul. Mokotowska 45 m. 12, 00-542 Warszawa",
        handoverDate: "2026-11-10",
        landlordName: "Patryk Wieczorek / Marlena",
        landlordId: "PL9001019999",
        tenantName: "Jan Kowalski",
        tenantId: "PESEL: 92050512345, DO: ABC 123456",
        meters: getDefaultHandoverMeters(),
        keys: getDefaultHandoverKeys(),
        generalNotes: "Mieszkanie posprzątane, wszystkie sprzęty AGD sprawdzone i sprawne.",
      };

      const protocol = generateHandoverProtocolText(protocolDetails, sampleItems);

      expect(protocol).toContain("PROTOKÓŁ ZDAWCZO-ODBIORCZY LOKALU MIESZKALNEGO");
      expect(protocol).toContain("ul. Mokotowska 45 m. 12, 00-542 Warszawa");
      expect(protocol).toContain("Patryk Wieczorek");
      expect(protocol).toContain("Jan Kowalski");
      expect(protocol).toContain("Energia elektryczna");
      expect(protocol).toContain("14820.5 kWh");
      expect(protocol).toContain("Klucze do drzwi wejściowych");
      expect(protocol).toContain("BOSCH Dishwasher");
      expect(protocol).toContain("Samsung NoFrost Refrigerator");
      expect(protocol).toContain("WYNAJMUJĄCY (Zdający)");
      expect(protocol).toContain("NAJEMCA (Odbierający)");
    });
  });
});
