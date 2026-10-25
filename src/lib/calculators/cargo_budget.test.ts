import { describe, it, expect } from "vitest";
import {
  calculateTrunkPayload,
  calculateCargoBudget,
  extractCarrierTrackingCode,
  extractDpdTrackingNumber,
  generateCarrierTrackingUrl,
  generateDpdTrackingUrl,
  resolveCarrier,
  evaluateBoxDispatchReadiness,
  CARRIER_REGISTRY,
  DEFAULT_TRUNK_CAPACITY_KG,
  DPD_MAX_PARCEL_WEIGHT_KG,
  CargoBoxInput,
  resolveCargoPlacement,
  validateCargoPlacement,
} from "./cargo_budget";

describe("Cargo Weight Budgeting & Multi-Carrier Tracking Engine", () => {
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
      carrierName: "InPost (Kurier)",
      trackingCode: "520000000000000000001234",
      status: "in_transit",
      assignedTo: "Marlena",
      destinationRoom: "Master Bedroom",
    },
    {
      id: 4,
      boxNumber: "BOX-04",
      channel: "Courier Freight",
      title: "Cookware & Sage Espresso Machine",
      weightKg: 32.0, // Overweight for InPost Kurier (>30kg) and DPD (>31.5kg)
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

  describe("1. Multi-Carrier Registry & Resolution", () => {
    it("defines correct statutory weight caps per carrier", () => {
      expect(CARRIER_REGISTRY.inpost_kurier.maxWeightKg).toBe(30.0);
      expect(CARRIER_REGISTRY.inpost_paczkomat.maxWeightKg).toBe(25.0);
      expect(CARRIER_REGISTRY.dpd.maxWeightKg).toBe(31.5);
      expect(CARRIER_REGISTRY.dhl.maxWeightKg).toBe(31.5);
      expect(CARRIER_REGISTRY.gls.maxWeightKg).toBe(31.5);
      expect(CARRIER_REGISTRY.other.maxWeightKg).toBe(31.5);
    });

    it("resolves carrier by name", () => {
      expect(resolveCarrier("InPost (Paczkomat)").id).toBe("inpost_paczkomat");
      expect(resolveCarrier("inpost paczkomat").id).toBe("inpost_paczkomat");
      expect(resolveCarrier("InPost (Kurier)").id).toBe("inpost_kurier");
      expect(resolveCarrier("DPD").id).toBe("dpd");
      expect(resolveCarrier("DHL Express").id).toBe("dhl");
      expect(resolveCarrier("GLS Poland").id).toBe("gls");
      expect(resolveCarrier("Inny").id).toBe("other");
    });

    it("auto-detects 24-digit InPost barcode when carrier is not specified", () => {
      const carrier = resolveCarrier(null, "520000000000000000001234");
      expect(carrier.id).toBe("inpost_kurier");
      expect(carrier.maxWeightKg).toBe(30.0);
    });
  });

  describe("2. Multi-Carrier Tracking Code Extraction & URL Generation", () => {
    it("extracts clean tracking codes from various prefixes", () => {
      expect(extractCarrierTrackingCode("InPost: 520000000000000000001234")).toBe("520000000000000000001234");
      expect(extractCarrierTrackingCode("DPD #9988776655")).toBe("9988776655");
      expect(extractCarrierTrackingCode("dhl: 123456789")).toBe("123456789");
      expect(extractCarrierTrackingCode("GLS-987654321")).toBe("987654321");
      expect(extractCarrierTrackingCode(null)).toBeNull();
    });

    it("generates 1-click InPost tracking URL", () => {
      const url = generateCarrierTrackingUrl("InPost", "520000000000000000001234");
      expect(url).toBe("https://inpost.pl/sledzenie-przesylek?number=520000000000000000001234");
    });

    it("generates 1-click DPD, DHL and GLS tracking URLs", () => {
      expect(generateCarrierTrackingUrl("DPD", "019283719283")).toBe(
        "https://tracktrace.dpd.com.pl/findParcel?p1=019283719283"
      );
      expect(generateCarrierTrackingUrl("DHL", "019283719283")).toBe(
        "https://sprawdz.dhl.com.pl/szukaj.aspx?m=0&sn=019283719283"
      );
      expect(generateCarrierTrackingUrl("GLS", "019283719283")).toBe(
        "https://gls-group.eu/PL/pl/sledzenie-paczek?match=019283719283"
      );
    });

    it("supports backward compatibility DPD aliases", () => {
      expect(extractDpdTrackingNumber("DPD-123456")).toBe("123456");
      expect(generateDpdTrackingUrl("123456")).toBe("https://tracktrace.dpd.com.pl/findParcel?p1=123456");
      expect(DPD_MAX_PARCEL_WEIGHT_KG).toBe(31.5);
    });
  });

  describe("3. Dynamic Carrier-Specific Weight Limit Validation", () => {
    it("flags InPost Paczkomat parcel exceeding 25kg cap", () => {
      const box: CargoBoxInput = {
        boxNumber: "BOX-P",
        channel: "Courier Freight",
        title: "Heavy Books",
        carrierName: "InPost (Paczkomat)",
        weightKg: 26.0,
      };

      const readiness = evaluateBoxDispatchReadiness(box);
      expect(readiness.isOverweightForCourier).toBe(true);
      expect(readiness.warnings.some((w) => w.includes("exceeds InPost (Paczkomat) limit (25 kg)"))).toBe(true);
    });

    it("allows 26kg parcel under InPost Kurier (<= 30kg)", () => {
      const box: CargoBoxInput = {
        boxNumber: "BOX-K",
        channel: "Courier Freight",
        title: "Heavy Books",
        carrierName: "InPost (Kurier)",
        weightKg: 26.0,
      };

      const readiness = evaluateBoxDispatchReadiness(box);
      expect(readiness.isOverweightForCourier).toBe(false);
    });

    it("flags InPost Kurier parcel exceeding 30kg cap", () => {
      const box: CargoBoxInput = {
        boxNumber: "BOX-K2",
        channel: "Courier Freight",
        title: "Very Heavy Books",
        carrierName: "InPost (Kurier)",
        weightKg: 30.5,
      };

      const readiness = evaluateBoxDispatchReadiness(box);
      expect(readiness.isOverweightForCourier).toBe(true);
      expect(readiness.warnings.some((w) => w.includes("exceeds InPost (Kurier) limit (30 kg)"))).toBe(true);
    });
  });

  describe("4. calculateTrunkPayload & calculateCargoBudget", () => {
    it("aggregates car trunk boxes correctly under optimal threshold", () => {
      const result = calculateTrunkPayload(sampleBoxes, { trunkCapacityKg: 180 });

      expect(result.trunkWeightKg).toBe(36.5);
      expect(result.trunkCapacityKg).toBe(180);
      expect(result.remainingTrunkKg).toBe(143.5);
      expect(result.excessWeightKg).toBe(0);
      expect(result.warningLevel).toBe("safe");
      expect(result.totalVehicleWeightKg).toBe(160 + 36.5);
      expect(result.isVehicleOverloaded).toBe(false);
    });

    it("splits multi-channel cargo budget and calculates courier summary", () => {
      const budget = calculateCargoBudget(sampleBoxes);

      expect(budget.totalBoxes).toBe(6);
      expect(budget.channels.carTrunk.boxCount).toBe(2);
      expect(budget.channels.courierFreight.boxCount).toBe(2);
      expect(budget.channels.sellWaw.boxCount).toBe(1);
      expect(budget.channels.buyVlc.boxCount).toBe(1);

      expect(budget.courierSummary.totalCourierParcels).toBe(2);
      expect(budget.courierSummary.heavyParcelsCount).toBe(1); // BOX-04 (32kg) > 31.5kg
      expect(budget.courierSummary.activeShipmentsCount).toBe(1); // BOX-03 is in_transit
    });
  });

  describe("5. Roof box placement and roof-load cap", () => {
    const FITTED = { isFitted: true, loadLimitKg: 75, barsKg: 5, boxEmptyKg: 15 };
    const box = (placement: string, weightKg: number, title = "Item"): CargoBoxInput => ({
      boxNumber: title, channel: "Car Trunk", title, weightKg, placement,
    });

    it("computes roof capacity as the load limit minus bars minus the empty box", () => {
      const result = calculateTrunkPayload([box("roof_box", 20)], { roofBox: FITTED });
      expect(result.roof.capacityKg).toBe(55);
      expect(result.roof.contentsWeightKg).toBe(20);
      expect(result.roof.remainingKg).toBe(35);
      expect(result.roof.utilizationPercent).toBe(36.4);
      expect(result.roof.warningLevel).toBe("safe");
    });

    it("uses the 75 / 5 / 15 kg Octavia defaults when only fitted is given", () => {
      expect(calculateTrunkPayload([], { roofBox: { isFitted: true } }).roof.capacityKg).toBe(55);
    });

    it("never reports negative capacity when bars and box outweigh the roof limit", () => {
      const result = calculateTrunkPayload([box("roof_box", 3)], { roofBox: { ...FITTED, loadLimitKg: 18 } });
      expect(result.roof.capacityKg).toBe(0);
      expect(result.roof.excessKg).toBe(3);
    });

    it("shows a full red bar when capacity is zero and the roof has contents", () => {
      const result = calculateTrunkPayload([box("roof_box", 3)], { roofBox: { ...FITTED, loadLimitKg: 18 } });
      expect(result.roof.utilizationPercent).toBe(100);
      expect(result.roof.warningLevel).toBe("danger");
    });

    it("shows an empty bar when capacity is zero and the roof is empty", () => {
      const result = calculateTrunkPayload([], { roofBox: { ...FITTED, loadLimitKg: 18 } });
      expect(result.roof.utilizationPercent).toBe(0);
      expect(result.roof.warningLevel).toBe("safe");
    });

    it("warns when roof contents exceed capacity", () => {
      const result = calculateTrunkPayload([box("roof_box", 30, "Skis"), box("roof_box", 30, "Bags")], { roofBox: FITTED });
      expect(result.roof.excessKg).toBe(5);
      expect(result.roof.warningLevel).toBe("danger");
      expect(result.warnings.map((w) => w.code)).toContain("roof_over_capacity");
    });

    it("does not flag a roof load exactly at capacity", () => {
      const result = calculateTrunkPayload([box("roof_box", 55)], { roofBox: FITTED });
      expect(result.roof.excessKg).toBe(0);
      expect(result.warnings.map((w) => w.code)).not.toContain("roof_over_capacity");
    });

    it("warns about each roof item heavier than 10 kg and names it", () => {
      const result = calculateTrunkPayload([box("roof_box", 10.5, "Anvil"), box("roof_box", 10, "Pillows"), box("trunk", 40, "Tools")], { roofBox: FITTED });
      const heavy = result.warnings.filter((w) => w.code === "roof_heavy_item");
      expect(heavy).toHaveLength(1);
      expect(heavy[0].titles).toEqual(["Anvil"]);
      expect(result.roof.heavyBoxTitles).toEqual(["Anvil"]);
    });

    it("keeps trunk usage separate from roof and cabin cargo", () => {
      const result = calculateTrunkPayload([box("trunk", 40), box("roof_box", 20), box("cabin", 7)], { roofBox: FITTED, trunkCapacityKg: 180 });
      expect(result.trunkWeightKg).toBe(40);
      expect(result.roof.contentsWeightKg).toBe(20);
      expect(result.cabinWeightKg).toBe(7);
      expect(result.remainingTrunkKg).toBe(140);
    });

    it("keeps overall vehicle payload additive over trunk, cabin, roof and passengers", () => {
      const result = calculateTrunkPayload([box("trunk", 40), box("roof_box", 20), box("cabin", 7)], { roofBox: FITTED, passengerWeightKg: 160, vehicleMaxPayloadKg: 450 });
      expect(result.totalVehicleWeightKg).toBe(227);
      expect(result.isVehicleOverloaded).toBe(false);
      const heavy = calculateTrunkPayload([box("trunk", 150), box("roof_box", 55), box("cabin", 90)], { roofBox: FITTED, passengerWeightKg: 160, vehicleMaxPayloadKg: 450 });
      expect(heavy.totalVehicleWeightKg).toBe(455);
      expect(heavy.isVehicleOverloaded).toBe(true);
      expect(heavy.warnings.map((w) => w.code)).toContain("vehicle_overloaded");
    });

    it("treats missing or unknown placement as trunk and ignores placement on non-car channels", () => {
      const legacy: CargoBoxInput = { boxNumber: "L", channel: "Car Trunk", title: "Legacy", weightKg: 12 };
      const courier: CargoBoxInput = { boxNumber: "C", channel: "Courier Freight", title: "Parcel", weightKg: 25, placement: "roof_box" };
      const result = calculateTrunkPayload([legacy, box("sideways", 8), courier], { roofBox: FITTED });
      expect(result.trunkWeightKg).toBe(20);
      expect(result.roof.contentsWeightKg).toBe(0);
      expect(resolveCargoPlacement(undefined)).toBe("trunk");
      expect(resolveCargoPlacement("roof_box")).toBe("roof_box");
    });

    it("keeps roof items counted and warns when the roof box is no longer fitted", () => {
      const result = calculateTrunkPayload([box("roof_box", 20)], { roofBox: { ...FITTED, isFitted: false }, passengerWeightKg: 160 });
      expect(result.roof.isFitted).toBe(false);
      expect(result.roof.contentsWeightKg).toBe(20);
      expect(result.totalVehicleWeightKg).toBe(180);
      expect(result.warnings.map((w) => w.code)).toContain("roof_box_not_fitted");
      expect(result.warnings.map((w) => w.code)).not.toContain("roof_over_capacity");
    });

    it("reports no roof warnings when nothing is placed on a missing roof box", () => {
      expect(calculateTrunkPayload([box("trunk", 10)], { roofBox: { ...FITTED, isFitted: false } }).warnings).toEqual([]);
    });

    it("surfaces the roof summary through calculateCargoBudget", () => {
      const budget = calculateCargoBudget([box("roof_box", 60)], { roofBox: FITTED });
      expect(budget.trunkPayload.roof.excessKg).toBe(5);
      expect(budget.channels.carTrunk.totalWeightKg).toBe(60);
    });

    it("rejects roof_box placement without a fitted roof box but allows existing roof items to be edited", () => {
      expect(validateCargoPlacement({ placement: "roof_box", isRoofBoxFitted: false })).toMatch(/roof box/i);
      expect(validateCargoPlacement({ placement: "roof_box", isRoofBoxFitted: false, currentPlacement: "roof_box" })).toBeNull();
      expect(validateCargoPlacement({ placement: "roof_box", isRoofBoxFitted: true })).toBeNull();
      expect(validateCargoPlacement({ placement: "cabin", isRoofBoxFitted: false })).toBeNull();
      expect(validateCargoPlacement({ placement: "boot", isRoofBoxFitted: true })).toMatch(/placement/i);
    });
  });
});
