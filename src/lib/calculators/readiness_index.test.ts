import { describe, it, expect } from "vitest";
import {
  calculateReadinessIndex,
  getTier,
  DEFAULT_PILLAR_WEIGHT,
  PILLAR_WEIGHTS,
  READINESS_TIER_THRESHOLDS,
  ReadinessIndexInput,
} from "./readiness_index";
import { Milestone, CargoBox, Property, PetTransitStep, WarsawApartmentItem } from "@/db/schema";

describe("Readiness Scoring Engine (readiness_index.ts)", () => {
  it("verifies equal 25% weighting across all 4 pillars", () => {
    expect(DEFAULT_PILLAR_WEIGHT).toBe(0.25);
    expect(PILLAR_WEIGHTS.warsaw_exit).toBe(0.25);
    expect(PILLAR_WEIGHTS.cargo_logistics).toBe(0.25);
    expect(PILLAR_WEIGHTS.housing_solvency).toBe(0.25);
    expect(PILLAR_WEIGHTS.valencia_landing).toBe(0.25);

    const sum =
      PILLAR_WEIGHTS.warsaw_exit +
      PILLAR_WEIGHTS.cargo_logistics +
      PILLAR_WEIGHTS.housing_solvency +
      PILLAR_WEIGHTS.valencia_landing;
    expect(sum).toBe(1.0);
  });

  it("calculates low readiness baseline when everything is empty or unstarted", () => {
    const emptyInput: ReadinessIndexInput = {
      milestones: [
        {
          id: 1,
          phase: "Phase 1: Warsaw Exit",
          phaseId: 1,
          track: "housing",
          title: "Payslips gather",
          targetDate: "2026-10-25",
          status: "pending",
          assignedTo: "Patryk",
        } as Milestone,
      ],
      cargoBoxes: [
        {
          id: 1,
          boxNumber: "Box #1",
          channel: "Car Trunk",
          title: "Electronics",
          weightKg: 20,
          status: "planning",
        } as CargoBox,
      ],
      petSteps: [
        {
          id: 1,
          stepCode: "microchip",
          title: "Microchip",
          status: "pending",
        } as PetTransitStep,
      ],
      properties: [],
      warsawItems: [],
      profile: {
        liquidReservesEur: 2000,
        trunkCapacityKg: 180,
      } as any,
    };

    const result = calculateReadinessIndex(emptyInput);
    expect(result.compositeScore).toBeLessThan(40);
    expect(result.tier).toBe("attention_needed");
    expect(result.pillars.warsaw_exit.rawScore).toBeDefined();
    expect(result.pillars.cargo_logistics.rawScore).toBeDefined();
    expect(result.pillars.housing_solvency.rawScore).toBeDefined();
    expect(result.pillars.valencia_landing.rawScore).toBeDefined();
  });

  it("calculates 100% readiness when all 4 pillars are fully completed", () => {
    const perfectInput: ReadinessIndexInput = {
      milestones: [
        {
          id: 1,
          phase: "Phase 1: Warsaw Exit",
          phaseId: 1,
          track: "housing",
          title: "Payslips gather",
          targetDate: "2026-10-25",
          status: "completed",
          assignedTo: "Patryk",
        } as Milestone,
        {
          id: 2,
          phase: "Phase 1: Warsaw Exit",
          phaseId: 1,
          track: "admin_legal",
          title: "Lease termination notice",
          targetDate: "2026-10-15",
          status: "completed",
          assignedTo: "Both",
        } as Milestone,
        {
          id: 3,
          phase: "Phase 4: Valencia Landing",
          phaseId: 4,
          track: "admin_legal",
          title: "Empadronamiento appointment booked",
          targetDate: "2026-11-20",
          status: "completed",
          assignedTo: "Both",
        } as Milestone,
        {
          id: 4,
          phase: "Phase 4: Valencia Landing",
          phaseId: 4,
          track: "admin_legal",
          title: "NIE Verde EX-18 appointment booked",
          targetDate: "2026-11-22",
          status: "completed",
          assignedTo: "Patryk",
        } as Milestone,
      ],
      petSteps: [
        { id: 1, stepCode: "microchip", title: "Microchip", status: "completed" } as PetTransitStep,
        { id: 2, stepCode: "rabies_vaccine", title: "Rabies", status: "completed" } as PetTransitStep,
        { id: 3, stepCode: "eu_passport", title: "EU Passport", status: "completed" } as PetTransitStep,
        { id: 4, stepCode: "vet_clinical_check", title: "Clinical Check", status: "completed" } as PetTransitStep,
        { id: 5, stepCode: "rivia_register", title: "RIVIA Registration", status: "completed" } as PetTransitStep,
      ],
      warsawItems: [
        { id: 1, itemName: "Sofa", room: "Living Room", condition: "good" } as WarsawApartmentItem,
        { id: 2, itemName: "Bed", room: "Bedroom", condition: "good" } as WarsawApartmentItem,
        { id: 3, itemName: "Fridge", room: "Kitchen", condition: "good" } as WarsawApartmentItem,
        { id: 4, itemName: "Desk", room: "Living Room", condition: "good" } as WarsawApartmentItem,
        { id: 5, itemName: "Washing Machine", room: "Bathroom", condition: "good" } as WarsawApartmentItem,
      ],
      cargoBoxes: [
        { id: 1, boxNumber: "Box #1", channel: "Car Trunk", title: "Docs", weightKg: 15, status: "packed" } as CargoBox,
        { id: 2, boxNumber: "Box #2", channel: "Car Trunk", title: "Tech", weightKg: 20, status: "packed" } as CargoBox,
        { id: 3, boxNumber: "Box #3", channel: "Courier Freight", title: "Clothes", weightKg: 25, status: "delivered", trackingCode: "DPD123" } as CargoBox,
      ],
      properties: [
        {
          id: 1,
          title: "Ruzafa Flat",
          price: 1200,
          status: "visited",
          depositMonths: 1,
          additionalGuaranteeMonths: 2,
          agencyFee: 0,
        } as Property,
      ],
      profile: {
        liquidReservesEur: 18000,
        trunkCapacityKg: 180,
        patrykMonthlyIncomePln: 26000,
        marlenaMonthlyIncomePln: 12000,
      } as any,
    };

    const result = calculateReadinessIndex(perfectInput);
    expect(result.compositeScore).toBeGreaterThanOrEqual(95);
    expect(result.tier).toBe("departure_ready");
    expect(result.pillars.warsaw_exit.rawScore).toBeGreaterThanOrEqual(90);
    expect(result.pillars.cargo_logistics.rawScore).toBeGreaterThanOrEqual(95);
    expect(result.pillars.housing_solvency.rawScore).toBeGreaterThanOrEqual(95);
    expect(result.pillars.valencia_landing.rawScore).toBeGreaterThanOrEqual(90);
  });

  it("penalizes cargo score when car trunk is severely overloaded", () => {
    const safeInput: ReadinessIndexInput = {
      cargoBoxes: [
        { id: 1, boxNumber: "B1", channel: "Car Trunk", title: "Safe Load", weightKg: 100, status: "packed" } as CargoBox,
      ],
      profile: { trunkCapacityKg: 180 } as any,
    };

    const overloadedInput: ReadinessIndexInput = {
      cargoBoxes: [
        { id: 1, boxNumber: "B1", channel: "Car Trunk", title: "Heavy Load 1", weightKg: 150, status: "packed" } as CargoBox,
        { id: 2, boxNumber: "B2", channel: "Car Trunk", title: "Heavy Load 2", weightKg: 120, status: "packed" } as CargoBox,
      ], // Total 270 kg vs 180 kg capacity (+50% overload)
      profile: { trunkCapacityKg: 180 } as any,
    };

    const safeResult = calculateReadinessIndex(safeInput);
    const overloadedResult = calculateReadinessIndex(overloadedInput);

    expect(safeResult.pillars.cargo_logistics.rawScore).toBeGreaterThan(
      overloadedResult.pillars.cargo_logistics.rawScore
    );
    expect(overloadedResult.summary.isTrunkOverloaded).toBe(true);
    expect(overloadedResult.summary.trunkWeightKg).toBe(270);
  });

  it("correctly identifies readiness tiers at boundary thresholds", () => {
    expect(READINESS_TIER_THRESHOLDS.ATTENTION_NEEDED_MAX).toBe(50);
    expect(READINESS_TIER_THRESHOLDS.ON_TRACK_MAX).toBe(80);

    expect(getTier(49)).toBe("attention_needed");
    expect(getTier(50)).toBe("on_track");
    expect(getTier(79)).toBe("on_track");
    expect(getTier(80)).toBe("departure_ready");
    expect(getTier(100)).toBe("departure_ready");

    const midInput: ReadinessIndexInput = {
      milestones: [
        { id: 1, phase: "Phase 1: Warsaw Exit", phaseId: 1, status: "completed" } as Milestone,
        { id: 2, phase: "Phase 1: Warsaw Exit", phaseId: 1, status: "pending" } as Milestone,
      ],
      petSteps: [
        { id: 1, stepCode: "microchip", status: "completed" } as PetTransitStep,
        { id: 2, stepCode: "rabies_vaccine", status: "completed" } as PetTransitStep,
      ],
      cargoBoxes: [
        { id: 1, boxNumber: "B1", channel: "Car Trunk", weightKg: 50, status: "packed" } as CargoBox,
        { id: 2, boxNumber: "B2", channel: "Car Trunk", weightKg: 50, status: "planning" } as CargoBox,
      ],
      properties: [{ id: 1, title: "Property 1", status: "contacted", depositMonths: 1, agencyFee: 0 } as Property],
      profile: { liquidReservesEur: 12000, trunkCapacityKg: 180 } as any,
    };

    const midResult = calculateReadinessIndex(midInput);
    expect(midResult.tier).toBe("on_track");
    expect(midResult.compositeScore).toBeGreaterThanOrEqual(50);
    expect(midResult.compositeScore).toBeLessThan(80);
  });

  it("generates ranked action items with partner assignment and workspace routing", () => {
    const inputWithPendingTasks: ReadinessIndexInput = {
      milestones: [
        {
          id: 10,
          phase: "Phase 1: Warsaw Exit",
          phaseId: 1,
          track: "housing",
          title: "Gather 3 last payslips & sworn translation",
          priority: "high",
          status: "pending",
          assignedTo: "Patryk",
          targetDate: "2026-10-25",
        } as Milestone,
        {
          id: 11,
          phase: "Phase 2: Cargo & Rentals",
          phaseId: 2,
          track: "cargo",
          title: "Book DPD Courier pickup",
          priority: "medium",
          status: "pending",
          assignedTo: "Marlena",
          targetDate: "2026-11-08",
        } as Milestone,
      ],
      petSteps: [
        {
          id: 5,
          stepCode: "vet_clinical_check",
          title: "Pre-departure clinical vet check",
          status: "pending",
          assignedTo: "Marlena",
          targetDate: "2026-11-10",
        } as PetTransitStep,
      ],
      cargoBoxes: [
        { id: 1, boxNumber: "B1", channel: "Car Trunk", title: "Unpacked Trunk", priority: "high", status: "planning" } as CargoBox,
      ],
      properties: [],
    };

    const result = calculateReadinessIndex(inputWithPendingTasks);
    expect(result.actionItems.length).toBeGreaterThan(0);

    const highPriorityItem = result.actionItems.find((item) => item.priority === "high");
    expect(highPriorityItem).toBeDefined();
    expect(highPriorityItem?.actionTab).toBeDefined();
  });

  it("handles null/undefined inputs gracefully without crashing", () => {
    const result = calculateReadinessIndex({});
    expect(result).toBeDefined();
    expect(result.compositeScore).toBeGreaterThanOrEqual(0);
    expect(result.compositeScore).toBeLessThanOrEqual(100);
    expect(result.tier).toBeDefined();
    expect(Object.keys(result.pillars)).toHaveLength(4);
    expect(result.pillars.warsaw_exit.actionTab).toBe("warsaw-handover");
    expect(result.pillars.cargo_logistics.actionTab).toBe("cargo");
    expect(result.pillars.housing_solvency.actionTab).toBe("housing");
    expect(result.pillars.valencia_landing.actionTab).toBe("valencia-landing");
  });

  it("correctly routes action tabs based on milestone phase and track", () => {
    const input: ReadinessIndexInput = {
      milestones: [
        { id: 1, phaseId: 1, track: "housing", title: "T1", status: "pending" } as Milestone,
        { id: 2, phaseId: 2, track: "housing", title: "T2", status: "pending" } as Milestone,
        { id: 3, phaseId: 2, track: "cargo", title: "T3", status: "pending" } as Milestone,
        { id: 4, phaseId: 3, track: "road_trip", title: "T4", status: "pending" } as Milestone,
        { id: 5, phaseId: 4, track: "admin_legal", title: "T5", status: "pending" } as Milestone,
      ],
    };

    const result = calculateReadinessIndex(input);
    const tabs = result.actionItems.map((a) => a.actionTab);
    expect(tabs).toContain("warsaw-handover");
    expect(tabs).toContain("housing");
    expect(tabs).toContain("cargo");
    expect(tabs).toContain("road-trip");
    expect(tabs).toContain("valencia-landing");
  });
});