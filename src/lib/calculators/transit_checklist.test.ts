import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";

import { describe, it, expect } from "vitest";
import {
  calculatePetComfortIntervals,
  getDefaultTransitGearList,
  calculateTransitGearReadiness,
  TransitGearItem,
} from "./transit_checklist";

describe("transit_checklist calculator", () => {
  describe("calculatePetComfortIntervals", () => {
    it("computes comfort stops accurately for default catalog route", () => {
      const intervals = calculatePetComfortIntervals({
        totalDistanceKm: DEFAULT_ROUTE_TOTAL_KM,
        avgSpeedKmh: 95,
        maxDriveIntervalHours: 3.5,
        dogWeightKg: 20,
      });

      expect(intervals.totalDriveHours).toBeCloseTo(28.69, 1);
      expect(intervals.recommendedStops).toBe(9);
      expect(intervals.stopDurationMinutes).toBe(25);
      expect(intervals.totalRestHours).toBeCloseTo(3.75, 1);
      expect(intervals.recommendedWaterLiters).toBeGreaterThanOrEqual(1.5);
      expect(intervals.intervalDistanceKm).toBeLessThanOrEqual(350);
    });

    it("handles shorter sub-legs gracefully", () => {
      const intervals = calculatePetComfortIntervals({
        totalDistanceKm: 450,
        avgSpeedKmh: 100,
        maxDriveIntervalHours: 3.0,
        dogWeightKg: 15,
      });

      expect(intervals.recommendedStops).toBe(2);
      expect(intervals.totalDriveHours).toBe(4.5);
      expect(intervals.recommendedWaterLiters).toBeGreaterThan(0.5);
    });

    it("clamps edge cases with zero or negative inputs", () => {
      const intervals = calculatePetComfortIntervals({
        totalDistanceKm: 0,
        avgSpeedKmh: 0,
        maxDriveIntervalHours: 0,
        dogWeightKg: 0,
      });

      expect(intervals.recommendedStops).toBe(0);
      expect(intervals.totalDriveHours).toBe(0);
      expect(intervals.recommendedWaterLiters).toBe(1.0);
    });
  });

  describe("getDefaultTransitGearList & calculateTransitGearReadiness", () => {
    it("returns all mandatory European cross-border items", () => {
      const gearList = getDefaultTransitGearList();
      expect(gearList.length).toBeGreaterThanOrEqual(8);

      const mandatoryItems = gearList.filter((item) => item.isMandatory);
      expect(mandatoryItems.length).toBeGreaterThanOrEqual(6);

      const warningTriangles = gearList.find((i) => i.id === "warning_triangles");
      expect(warningTriangles).toBeDefined();
      expect(warningTriangles?.isMandatory).toBe(true);
      expect(warningTriangles?.jurisdiction).toContain("ES");

      const petRestraint = gearList.find((i) => i.id === "pet_restraint");
      expect(petRestraint).toBeDefined();
      expect(petRestraint?.jurisdiction).toContain("DGT");
    });

    it("evaluates readiness percentage and departure readiness status", () => {
      const gearList: TransitGearItem[] = [
        { id: "1", labelEn: "A", labelPl: "A", category: "safety", isMandatory: true, isChecked: true },
        { id: "2", labelEn: "B", labelPl: "B", category: "safety", isMandatory: true, isChecked: false },
        { id: "3", labelEn: "C", labelPl: "C", category: "comfort", isMandatory: false, isChecked: true },
      ];

      const readiness = calculateTransitGearReadiness(gearList);
      expect(readiness.totalCount).toBe(3);
      expect(readiness.checkedCount).toBe(2);
      expect(readiness.readinessPercent).toBe(67);
      expect(readiness.isReadyForDeparture).toBe(false);
      expect(readiness.missingMandatoryCount).toBe(1);
    });

    it("reports ready for departure when all mandatory items are checked", () => {
      const gearList: TransitGearItem[] = [
        { id: "1", labelEn: "A", labelPl: "A", category: "safety", isMandatory: true, isChecked: true },
        { id: "2", labelEn: "B", labelPl: "B", category: "safety", isMandatory: true, isChecked: true },
        { id: "3", labelEn: "C", labelPl: "C", category: "comfort", isMandatory: false, isChecked: false },
      ];

      const readiness = calculateTransitGearReadiness(gearList);
      expect(readiness.isReadyForDeparture).toBe(true);
      expect(readiness.missingMandatoryCount).toBe(0);
    });
  });
});
