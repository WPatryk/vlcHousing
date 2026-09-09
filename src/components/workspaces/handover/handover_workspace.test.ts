import { describe, it, expect } from "vitest";
import {
  computeMeterDiff,
  HandoverSummaryHUD,
  HandoverMeterSection,
  HandoverKeySection,
  HandoverRoomInventory,
  HandoverItemModal,
  HandoverProtocolModal,
} from "./index";
import {
  getDefaultHandoverMeters,
  getDefaultHandoverKeys,
  calculateInventorySummary,
  groupItemsByRoom,
  getConditionBadgeConfig,
  generateHandoverProtocolText,
  WarsawApartmentItemInput,
} from "@/lib/calculators/warsaw_inventory";
import { WarsawHandoverWorkspace } from "../WarsawHandoverWorkspace";

describe("Warsaw Handover Workspace Decomposition Subcomponents", () => {
  describe("HandoverMeterSection - computeMeterDiff", () => {
    it("computes positive consumption difference correctly", () => {
      const result = computeMeterDiff("14820.5", "15000.0");
      expect(result).not.toBeNull();
      expect(result?.diff).toBe(179.5);
      expect(result?.formatted).toBe("+179.5");
      expect(result?.isPositive).toBe(true);
    });

    it("handles zero consumption change gracefully", () => {
      const result = computeMeterDiff("312.45", "312.45");
      expect(result).not.toBeNull();
      expect(result?.diff).toBe(0);
      expect(result?.formatted).toBe("+0");
    });

    it("handles comma formatted decimal numbers", () => {
      const result = computeMeterDiff("189,12", "195,50");
      expect(result).not.toBeNull();
      expect(result?.diff).toBe(6.38);
      expect(result?.formatted).toBe("+6.38");
    });

    it("returns null when final reading is empty or invalid", () => {
      expect(computeMeterDiff("100", "")).toBeNull();
      expect(computeMeterDiff("100", "   ")).toBeNull();
      expect(computeMeterDiff("abc", "100")).toBeNull();
      expect(computeMeterDiff("100", "xyz")).toBeNull();
    });
  });

  describe("Utility Meters & Keys Defaults Integrity", () => {
    it("contains all 4 statutory Polish utility meters (Electricity, Cold Water, Hot Water, Heating)", () => {
      const meters = getDefaultHandoverMeters();
      expect(meters).toHaveLength(4);
      const meterIds = meters.map((m) => m.id);
      expect(meterIds).toContain("electricity");
      expect(meterIds).toContain("cold_water");
      expect(meterIds).toContain("hot_water");
      expect(meterIds).toContain("heating");

      const electricity = meters.find((m) => m.id === "electricity");
      expect(electricity?.unit).toBe("kWh");
      const coldWater = meters.find((m) => m.id === "cold_water");
      expect(coldWater?.unit).toBe("m³");
      const heating = meters.find((m) => m.id === "heating");
      expect(heating?.unit).toBe("GJ");
    });

    it("contains standard handover keys and transmitters", () => {
      const keys = getDefaultHandoverKeys();
      expect(keys.length).toBeGreaterThanOrEqual(5);
      const keyIds = keys.map((k) => k.id);
      expect(keyIds).toContain("door_keys");
      expect(keyIds).toContain("intercom_fobs");
      expect(keyIds).toContain("mailbox");
      expect(keyIds).toContain("garage_remote");
      expect(keyIds).toContain("trash_key");

      const totalKeysCount = keys.reduce((sum, k) => sum + k.quantity, 0);
      expect(totalKeysCount).toBeGreaterThanOrEqual(7);
    });
  });

  describe("Inventory Summary & Valuation Metrics", () => {
    const sampleItems: WarsawApartmentItemInput[] = [
      {
        id: 1,
        itemName: "BOSCH Dishwasher SilencePlus",
        room: "Kitchen",
        category: "Appliances",
        quantity: 1,
        condition: "brand_new",
        estimatedValuePln: 2500,
        isEssential: true,
      },
      {
        id: 2,
        itemName: "IKEA Dining Table + 4 Chairs",
        room: "Living Room",
        category: "Furniture",
        quantity: 1,
        condition: "good",
        estimatedValuePln: 1800,
        isEssential: false,
      },
      {
        id: 3,
        itemName: "Samsung Smart TV 55 inch",
        room: "Living Room",
        category: "Electronics",
        quantity: 1,
        condition: "fair",
        estimatedValuePln: 2000,
        isEssential: false,
      },
      {
        id: 4,
        itemName: "Washing Machine Electrolux",
        room: "Bathroom",
        category: "Appliances",
        quantity: 1,
        condition: "needs_repair",
        estimatedValuePln: 1200,
        isEssential: true,
      },
    ];

    it("aggregates item counts and valuation in PLN and EUR correctly", () => {
      const summary = calculateInventorySummary(sampleItems, 4.30);
      expect(summary.totalItems).toBe(4);
      expect(summary.totalValuePln).toBe(7500);
      expect(summary.totalValueEur).toBeCloseTo(7500 / 4.30, 2);
      expect(summary.essentialCount).toBe(2);
      expect(summary.nonEssentialCount).toBe(2);
      expect(summary.conditions.brand_new).toBe(1);
      expect(summary.conditions.good).toBe(1);
      expect(summary.conditions.fair).toBe(1);
      expect(summary.conditions.needs_repair).toBe(1);
    });

    it("groups items by room correctly", () => {
      const grouped = groupItemsByRoom(sampleItems);
      expect(grouped.length).toBeGreaterThanOrEqual(6);

      const kitchenGroup = grouped.find((g) => g.room === "Kitchen");
      expect(kitchenGroup?.items).toHaveLength(1);
      expect(kitchenGroup?.essentialCount).toBe(1);
      expect(kitchenGroup?.totalValuePln).toBe(2500);

      const livingGroup = grouped.find((g) => g.room === "Living Room");
      expect(livingGroup?.items).toHaveLength(2);
      expect(livingGroup?.totalValuePln).toBe(3800);
    });

    it("resolves condition badges with proper color tokens", () => {
      const brandNewBadge = getConditionBadgeConfig("brand_new");
      expect(brandNewBadge.badgeColor).toContain("emerald");

      const goodBadge = getConditionBadgeConfig("good");
      expect(goodBadge.badgeColor).toContain("sky");

      const fairBadge = getConditionBadgeConfig("fair");
      expect(fairBadge.badgeColor).toContain("amber");

      const repairBadge = getConditionBadgeConfig("needs_repair");
      expect(repairBadge.badgeColor).toContain("rose");
    });
  });

  describe("Protokół Zdawczo-Odbiorczy Protocol Generation", () => {
    it("generates markdown text containing parties, meters, keys, and room inventory", () => {
      const meters = getDefaultHandoverMeters();
      const keys = getDefaultHandoverKeys();
      const items: WarsawApartmentItemInput[] = [
        {
          id: 1,
          itemName: "BOSCH Dishwasher",
          room: "Kitchen",
          category: "Appliances",
          quantity: 1,
          condition: "brand_new",
          notes: "SN: 881923",
          estimatedValuePln: 2500,
        },
      ];

      const protocolText = generateHandoverProtocolText(
        {
          protocolType: "handover_to_tenant",
          propertyAddress: "ul. Mokotowska 45 m. 12, Warszawa",
          handoverDate: "2026-09-09",
          landlordName: "Patryk Wieczorek",
          tenantName: "Marek Nowicki",
          meters,
          keys,
        },
        items
      );

      expect(protocolText).toContain("PROTOKÓŁ ZDAWCZO-ODBIORCZY");
      expect(protocolText).toContain("Patryk Wieczorek");
      expect(protocolText).toContain("Marek Nowicki");
      expect(protocolText).toContain("ul. Mokotowska 45 m. 12");
      expect(protocolText).toContain("Energia elektryczna");
      expect(protocolText).toContain("BOSCH Dishwasher");
      expect(protocolText).toContain("Klucze do drzwi wejściowych");
    });
  });

  describe("Module Exports & Architecture Invariants", () => {
    it("exports all decomposed subcomponents from barrel index.ts", () => {
      expect(HandoverSummaryHUD).toBeDefined();
      expect(HandoverMeterSection).toBeDefined();
      expect(HandoverKeySection).toBeDefined();
      expect(HandoverRoomInventory).toBeDefined();
      expect(HandoverItemModal).toBeDefined();
      expect(HandoverProtocolModal).toBeDefined();
      expect(WarsawHandoverWorkspace).toBeDefined();
    });
  });
});
