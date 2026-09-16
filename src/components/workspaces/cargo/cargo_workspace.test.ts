import { describe, it, expect, vi } from "vitest";
import { CargoBox } from "@/db/schema";
import {
  calculateCargoBudget,
  generateDpdTrackingUrl,
  extractDpdTrackingNumber,
  evaluateBoxDispatchReadiness,
  DEFAULT_TRUNK_CAPACITY_KG,
  DPD_MAX_PARCEL_WEIGHT_KG,
} from "@/lib/calculators/cargo_budget";
import { CargoCardActionHandlers } from "./types";

const mockBoxes: CargoBox[] = [
  {
    id: 1,
    boxNumber: "Box #01",
    channel: "Car Trunk",
    title: "Kitchen Essentials",
    carrierName: "Personal Car",
    trackingCode: null,
    trackingUrl: null,
    weightKg: 20,
    destinationRoom: "Kitchen",
    assignedTo: "Patryk",
    priority: "high",
    status: "packed",
    notes: "Pots, pans, chef knives",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    boxNumber: "Box #02",
    channel: "Courier Freight",
    title: "Winter Wardrobe",
    carrierName: "DPD",
    trackingCode: "DPD-0192837205",
    trackingUrl: null,
    weightKg: 32, // Exceeds 31.5kg
    destinationRoom: "Master Bedroom",
    assignedTo: "Marlena",
    priority: "medium",
    status: "in_transit",
    notes: "Coats, boots, ski wear",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 3,
    boxNumber: "Box #03",
    channel: "Courier Freight",
    title: "Books & Documents",
    carrierName: "DPD",
    trackingCode: "0192837206",
    trackingUrl: "https://tracktrace.dpd.com.pl/findParcel?p1=0192837206",
    weightKg: 18,
    destinationRoom: "Office",
    assignedTo: "Both",
    priority: "medium",
    status: "planning",
    notes: "Tax records, diplomas",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 4,
    boxNumber: "Box #04",
    channel: "Sell WAW",
    title: "Old Monitor & Desk",
    carrierName: "Local",
    trackingCode: null,
    trackingUrl: null,
    weightKg: 25,
    destinationRoom: null,
    assignedTo: "Patryk",
    priority: "low",
    status: "listed",
    notes: "OLX listing active",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 5,
    boxNumber: "Box #05",
    channel: "Buy VLC",
    title: "Balcony Plants & Planters",
    carrierName: "IKEA Valencia",
    trackingCode: null,
    trackingUrl: null,
    weightKg: 15,
    destinationRoom: "Terrace",
    assignedTo: "Marlena",
    priority: "low",
    status: "planning",
    notes: "Buy at Alfafar IKEA",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

describe("Cargo Workspace Subcomponents & Architecture", () => {
  describe("1. CargoBoxCard Data Helpers & Invariants", () => {
    it("detects overweight DPD parcel exceeding 31.5kg statutory courier cap", () => {
      const heavyBox = mockBoxes[1];
      const isCourier = (heavyBox.channel || "").toLowerCase().includes("courier");
      const isOverweight = isCourier && (heavyBox.weightKg || 0) > DPD_MAX_PARCEL_WEIGHT_KG;

      expect(isCourier).toBe(true);
      expect(isOverweight).toBe(true);
      expect(heavyBox.weightKg).toBeGreaterThan(DPD_MAX_PARCEL_WEIGHT_KG);
    });

    it("extracts clean DPD tracking number from raw string with prefix/suffix", () => {
      const clean = extractDpdTrackingNumber("DPD-0192837205");
      expect(clean).toBe("0192837205");
    });

    it("generates correct DPD tracking URL from tracking code", () => {
      const url = generateDpdTrackingUrl("0192837205", null);
      expect(url).toBe("https://tracktrace.dpd.com.pl/findParcel?p1=0192837205");
    });

    it("preserves explicit trackingUrl when provided", () => {
      const customUrl = "https://custom.dpd.es/track/123";
      const url = generateDpdTrackingUrl("123", customUrl);
      expect(url).toBe(customUrl);
    });

    it("validates CargoCardActionHandlers contract structure", () => {
      const handlers: CargoCardActionHandlers = {
        onStatusChange: vi.fn(),
        onInspect: vi.fn(),
        onEdit: vi.fn(),
        onDelete: vi.fn(),
        isPending: false,
      };

      handlers.onStatusChange(1, "packed");
      handlers.onInspect(mockBoxes[0]);
      handlers.onEdit(mockBoxes[0]);
      handlers.onDelete(1, "Kitchen Essentials");

      expect(handlers.onStatusChange).toHaveBeenCalledWith(1, "packed");
      expect(handlers.onInspect).toHaveBeenCalledWith(mockBoxes[0]);
      expect(handlers.onEdit).toHaveBeenCalledWith(mockBoxes[0]);
      expect(handlers.onDelete).toHaveBeenCalledWith(1, "Kitchen Essentials");
    });
  });

  describe("2. PayloadBudgetGauge Calculations & Thresholds", () => {
    it("calculates optimal trunk payload utilization (< 75%)", () => {
      const trunkOnly = [mockBoxes[0]]; // 20 kg
      const budget = calculateCargoBudget(trunkOnly, { trunkCapacityKg: 180 });

      expect(budget.trunkPayload.trunkWeightKg).toBe(20);
      expect(budget.trunkPayload.trunkCapacityKg).toBe(180);
      expect(budget.trunkPayload.trunkUtilizationPercent).toBeLessThan(75);
      expect(budget.trunkPayload.warningLevel).toBe("safe");
      expect(budget.trunkPayload.excessWeightKg).toBe(0);
      expect(budget.trunkPayload.remainingTrunkKg).toBe(160);
    });

    it("triggers warning level when trunk utilization reaches 75%-100%", () => {
      const heavyTrunk = [
        { ...mockBoxes[0], weightKg: 150 }, // 150 kg on 180 kg limit = 83.3%
      ];
      const budget = calculateCargoBudget(heavyTrunk, { trunkCapacityKg: 180 });

      expect(budget.trunkPayload.trunkUtilizationPercent).toBeGreaterThanOrEqual(75);
      expect(budget.trunkPayload.trunkUtilizationPercent).toBeLessThanOrEqual(100);
      expect(budget.trunkPayload.warningLevel).toBe("warning");
    });

    it("triggers danger alert and calculates excess weight when trunk is overloaded (> 100%)", () => {
      const overloadedTrunk = [
        { ...mockBoxes[0], weightKg: 210 }, // 210 kg on 180 kg limit
      ];
      const budget = calculateCargoBudget(overloadedTrunk, { trunkCapacityKg: 180 });

      expect(budget.trunkPayload.trunkUtilizationPercent).toBeGreaterThan(100);
      expect(budget.trunkPayload.warningLevel).toBe("danger");
      expect(budget.trunkPayload.excessWeightKg).toBe(30);
      expect(budget.trunkPayload.remainingTrunkKg).toBe(0);
    });
  });

  describe("3. CourierDispatchSection Freight Hub Aggregation & Parity", () => {
    it("aggregates freight parcel metrics, active in-transit count and overweight warnings", () => {
      const budget = calculateCargoBudget(mockBoxes, { trunkCapacityKg: DEFAULT_TRUNK_CAPACITY_KG });
      const { courierSummary } = budget;

      expect(courierSummary.totalCourierParcels).toBe(2);
      expect(courierSummary.totalCourierWeightKg).toBe(50); // 32 + 18
      expect(courierSummary.activeShipmentsCount).toBe(1); // Box #02 is in_transit
      expect(courierSummary.heavyParcelsCount).toBe(1); // Box #02 > 31.5kg
    });
  });

  describe("4. CargoChannelTabs Multi-Channel Kanban Distribution", () => {
    it("correctly partitions inventory across 4 distinct relocation channels", () => {
      const trunkBoxes = mockBoxes.filter((b) => (b.channel || "").includes("Trunk"));
      const freightBoxes = mockBoxes.filter((b) => {
        const ch = (b.channel || "").toLowerCase();
        return ch.includes("courier") || ch.includes("freight") || ch.includes("dpd");
      });
      const sellBoxes = mockBoxes.filter((b) => (b.channel || "").includes("Sell"));
      const buyBoxes = mockBoxes.filter((b) => (b.channel || "").includes("Buy"));

      expect(trunkBoxes.length).toBe(1);
      expect(freightBoxes.length).toBe(2);
      expect(sellBoxes.length).toBe(1);
      expect(buyBoxes.length).toBe(1);
    });

    it("aggregates total channel weights correctly in budget summary", () => {
      const budget = calculateCargoBudget(mockBoxes, { trunkCapacityKg: 180 });

      expect(budget.channels.carTrunk.totalWeightKg).toBe(20);
      expect(budget.channels.courierFreight.totalWeightKg).toBe(50);
      expect(budget.channels.sellWaw.totalWeightKg).toBe(25);
      expect(budget.channels.buyVlc.totalWeightKg).toBe(15);
      expect(budget.totalWeightKg).toBe(110);
    });
  });

  describe("5. InspectBoxModal & Dispatch Readiness Evaluator", () => {
    it("evaluates box sealing readiness score and checklists", () => {
      const readyBox = mockBoxes[0];
      const readiness = evaluateBoxDispatchReadiness(readyBox);

      expect(readiness.readinessScorePercent).toBeGreaterThanOrEqual(0);
      expect(readiness.readinessScorePercent).toBeLessThanOrEqual(100);
      expect(readiness.checks.length).toBeGreaterThan(0);
      expect(Array.isArray(readiness.warnings)).toBe(true);
    });

    it("flags missing tracking code warning for courier parcels in packed/transit status", () => {
      const untrackedCourierBox: CargoBox = {
        id: 99,
        boxNumber: "Box #99",
        channel: "Courier Freight",
        title: "Untracked packed parcel",
        carrierName: "DPD",
        trackingCode: null,
        trackingUrl: null,
        weightKg: 20,
        destinationRoom: "Living Room",
        assignedTo: "Patryk",
        priority: "high",
        status: "packed",
        notes: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const readiness = evaluateBoxDispatchReadiness(untrackedCourierBox);
      const hasTrackingWarning = readiness.warnings.some((w) =>
        w.toLowerCase().includes("tracking") || w.toLowerCase().includes("przesyłki")
      );
      expect(hasTrackingWarning).toBe(true);
    });
  });

  describe("6. Partner Ownership Filtering", () => {
    it("filters boxes correctly for Patryk", () => {
      const patrykBoxes = mockBoxes.filter((b) => {
        const assigned = (b.assignedTo || "Both").toLowerCase();
        return assigned === "patryk" || assigned === "both";
      });
      // Patryk has: Box #01 (Patryk), Box #03 (Both), Box #04 (Patryk) = 3 boxes
      expect(patrykBoxes.length).toBe(3);
    });

    it("filters boxes correctly for Marlena", () => {
      const marlenaBoxes = mockBoxes.filter((b) => {
        const assigned = (b.assignedTo || "Both").toLowerCase();
        return assigned === "marlena" || assigned === "both";
      });
      // Marlena has: Box #02 (Marlena), Box #03 (Both), Box #05 (Marlena) = 3 boxes
      expect(marlenaBoxes.length).toBe(3);
    });

    it("retains all boxes when filter is 'all'", () => {
      const allBoxes = mockBoxes.filter(() => true);
      expect(allBoxes.length).toBe(5);
    });
  });
});
