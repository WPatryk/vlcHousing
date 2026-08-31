import { describe, it, expect } from "vitest";
import {
  calculateTrunkPayload,
  calculateCargoBudget,
  extractDpdTrackingNumber,
  generateDpdTrackingUrl,
  evaluateBoxDispatchReadiness,
  DEFAULT_TRUNK_CAPACITY_KG,
  DPD_MAX_PARCEL_WEIGHT_KG,
  CargoBoxInput,
} from "./cargo_budget";

describe("Cargo Weight Budgeting & DPD Courier Tracking", () => {
  const sampleBoxes: CargoBoxInput[] = [
    {
      id: 1,
      boxNumber: "BOX-01",
      channel: "Car Trunk",
      title: "MacBook Pros & 4K Displays",
      weightKg: 28.5,
      volumeM3: 0.15,
      priority: "high",
      status: "packed",
      assignedTo: "Patryk",
      destinationRoom: "Office / Study",
      notes: "Essential work tools - first night",
    },
    {
      id: 2,
      boxNumber: "BOX-02",
      channel: "Car Trunk",
      title: "Spanish Lease Dossier & NIE Docs",
      weightKg: 8.0,
      volumeM3: 0.04,
      priority: "high",
      status: "packed",
      assignedTo: "Both",
      destinationRoom: "Master Bedroom",
      notes: "Original notary copies and pet passport",
    },
    {
      id: 3,
      boxNumber: "BOX-03",
      channel: "Courier Freight",
      title: "Winter Wardrobe & Outerwear",
      weightKg: 24.0,
      volumeM3: 0.22,
      carrierName: "DPD",
      trackingCode: "019283719283",
      status: "in_transit",
      assignedTo: "Marlena",
      destinationRoom: "Master Bedroom",
    },
    {
      id: 4,
      boxNumber: "BOX-04",
      channel: "Courier Freight",
      title: "Cookware & Sage Espresso Machine",
      weightKg: 34.5, // Overweight for DPD (>31.5kg)
      volumeM3: 0.18,
      carrierName: "DPD",
      trackingCode: "DPD #9988776655",
      status: "planning",
      assignedTo: "Patryk",
      destinationRoom: "Kitchen",
    },
    {
      id: 5,
      boxNumber: "BOX-05",
      channel: "Sell WAW",
      title: "IKEA Dining Table & Chairs",
      weightKg: 55.0,
      volumeM3: 0.65,
      status: "planning",
      assignedTo: "Both",
    },
    {
      id: 6,
      boxNumber: "BOX-06",
      channel: "Buy VLC",
      title: "Ergonomic Office Chair & Standing Desk",
      weightKg: 40.0,
      volumeM3: 0.45,
      status: "planning",
      assignedTo: "Patryk",
    },
  ];

  describe("calculateTrunkPayload", () => {
    it("aggregates car trunk boxes correctly under optimal threshold", () => {
      const result = calculateTrunkPayload(sampleBoxes, { trunkCapacityKg: 180 });

      // Trunk boxes: BOX-01 (28.5kg) + BOX-02 (8.0kg) = 36.5 kg
      expect(result.trunkWeightKg).toBe(36.5);
      expect(result.trunkCapacityKg).toBe(180);
      expect(result.remainingTrunkKg).toBe(143.5);
      expect(result.excessWeightKg).toBe(0);
      expect(result.warningLevel).toBe("safe");
      expect(result.warningMessage).toContain("optimal");
      expect(result.totalVehicleWeightKg).toBe(160 + 36.5); // passenger (160) + trunk (36.5)
      expect(result.isVehicleOverloaded).toBe(false);
    });

    it("triggers amber warning when trunk capacity is between 75% and 100%", () => {
      const heavyTrunkBoxes: CargoBoxInput[] = [
        {
          boxNumber: "BOX-01",
          channel: "Car Trunk",
          title: "Heavy Cargo 1",
          weightKg: 90,
        },
        {
          boxNumber: "BOX-02",
          channel: "Car Trunk",
          title: "Heavy Cargo 2",
          weightKg: 60,
        },
      ];

      // Total 150 kg out of 180 kg = 83.3%
      const result = calculateTrunkPayload(heavyTrunkBoxes, { trunkCapacityKg: 180 });
      expect(result.trunkWeightKg).toBe(150);
      expect(result.warningLevel).toBe("warning");
      expect(result.remainingTrunkKg).toBe(30);
      expect(result.excessWeightKg).toBe(0);
    });

    it("triggers danger alert and calculates excess weight when trunk is overweight", () => {
      const overloadedBoxes: CargoBoxInput[] = [
        {
          boxNumber: "BOX-01",
          channel: "Car Trunk",
          title: "Massive Cargo 1",
          weightKg: 120,
        },
        {
          boxNumber: "BOX-02",
          channel: "Car Trunk",
          title: "Massive Cargo 2",
          weightKg: 90,
        },
      ];

      // Total 210 kg out of 180 kg = 30 kg excess
      const result = calculateTrunkPayload(overloadedBoxes, { trunkCapacityKg: 180 });
      expect(result.trunkWeightKg).toBe(210);
      expect(result.warningLevel).toBe("danger");
      expect(result.remainingTrunkKg).toBe(0);
      expect(result.excessWeightKg).toBe(30);
      expect(result.warningMessage).toContain("OVERWEIGHT ALERT");
    });
  });

  describe("calculateCargoBudget", () => {
    it("splits weight and volume across all 4 logistics channels", () => {
      const budget = calculateCargoBudget(sampleBoxes);

      expect(budget.totalBoxes).toBe(6);
      expect(budget.channels.carTrunk.boxCount).toBe(2);
      expect(budget.channels.carTrunk.totalWeightKg).toBe(36.5);

      expect(budget.channels.courierFreight.boxCount).toBe(2);
      expect(budget.channels.courierFreight.totalWeightKg).toBe(58.5);

      expect(budget.channels.sellWaw.boxCount).toBe(1);
      expect(budget.channels.sellWaw.totalWeightKg).toBe(55.0);

      expect(budget.channels.buyVlc.boxCount).toBe(1);
      expect(budget.channels.buyVlc.totalWeightKg).toBe(40.0);

      // Courier freight summary
      expect(budget.courierSummary.totalCourierParcels).toBe(2);
      expect(budget.courierSummary.heavyParcelsCount).toBe(1); // BOX-04 > 31.5kg
      expect(budget.courierSummary.activeShipmentsCount).toBe(1); // BOX-03 in_transit

      // First night essentials
      expect(budget.firstNightBoxes.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("extractDpdTrackingNumber & generateDpdTrackingUrl", () => {
    it("normalizes clean and prefixed DPD tracking codes", () => {
      expect(extractDpdTrackingNumber("019283719283")).toBe("019283719283");
      expect(extractDpdTrackingNumber("DPD #9988776655")).toBe("9988776655");
      expect(extractDpdTrackingNumber("dpd: 12345678")).toBe("12345678");
      expect(extractDpdTrackingNumber("  DPD-001122  ")).toBe("001122");
      expect(extractDpdTrackingNumber(null)).toBeNull();
      expect(extractDpdTrackingNumber("   ")).toBeNull();
    });

    it("generates official 1-click Polish DPD tracking URL", () => {
      expect(generateDpdTrackingUrl("019283719283")).toBe(
        "https://tracktrace.dpd.com.pl/findParcel?p1=019283719283"
      );
      expect(generateDpdTrackingUrl("DPD #9988776655")).toBe(
        "https://tracktrace.dpd.com.pl/findParcel?p1=9988776655"
      );
      expect(generateDpdTrackingUrl(null, "https://custom-tracking.com/123")).toBe(
        "https://custom-tracking.com/123"
      );
      expect(generateDpdTrackingUrl(null)).toBeNull();
    });
  });

  describe("evaluateBoxDispatchReadiness", () => {
    it("flags courier box overweight (>31.5kg) with warnings", () => {
      const overweightBox = sampleBoxes[3]; // BOX-04 (34.5kg)
      const readiness = evaluateBoxDispatchReadiness(overweightBox);

      expect(readiness.isOverweightForCourier).toBe(true);
      expect(readiness.warnings.some((w) => w.includes("exceeds DPD standard limit"))).toBe(true);
      const weightCheck = readiness.checks.find((c) => c.id === "weight-verified");
      expect(weightCheck?.isCompleted).toBe(false);
    });

    it("identifies high readiness for properly labeled and packed box", () => {
      const goodBox = sampleBoxes[2]; // BOX-03 (24kg, tracking, packed)
      const readiness = evaluateBoxDispatchReadiness(goodBox);

      expect(readiness.isOverweightForCourier).toBe(false);
      expect(readiness.hasTrackingCode).toBe(true);
      expect(readiness.readinessScorePercent).toBe(100);
      expect(readiness.warnings.length).toBe(0);
    });

    it("detects first night essential boxes", () => {
      const essentialBox = sampleBoxes[0];
      const readiness = evaluateBoxDispatchReadiness(essentialBox);
      expect(readiness.isFirstNightEssential).toBe(true);
    });
  });
});
