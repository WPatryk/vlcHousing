import { describe, it, expect } from "vitest";
import {
  filterMilestones,
  calculateSprintProgress,
  getPhaseConfig,
  MilestoneItem,
} from "./milestone_filters";

describe("Milestone Domain Logic & Filtering", () => {
  const sampleMilestones: MilestoneItem[] = [
    {
      id: 1,
      phase: "Phase 1: Warsaw Exit",
      phaseId: 1,
      track: "admin_legal",
      title: "Sworn translation of nóminas",
      targetDate: "2026-10-15",
      status: "completed",
      assignedTo: "Patryk",
    },
    {
      id: 2,
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "housing",
      title: "Schedule Valencia viewings",
      targetDate: "2026-11-01",
      status: "pending",
      assignedTo: "Both",
    },
    {
      id: 3,
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "cargo",
      title: "Pack fragile electronics",
      targetDate: "2026-11-05",
      status: "pending",
      assignedTo: "Patryk",
    },
    {
      id: 4,
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "pet_transit",
      title: "Vet clinical check & stamp",
      targetDate: "2026-11-10",
      status: "pending",
      assignedTo: "Marlena",
    },
    {
      id: 5,
      phase: "Phase 3: Road & Pet Transit",
      phaseId: 3,
      track: "road_trip",
      title: "Route A transit to Valence",
      targetDate: "2026-11-16",
      status: "pending",
      assignedTo: "Both",
    },
  ];

  it("filters milestones strictly by phaseId", () => {
    const phase2Only = filterMilestones(sampleMilestones, { phaseId: 2 });
    expect(phase2Only).toHaveLength(3);
    expect(phase2Only.map((m) => m.id)).toEqual([2, 3, 4]);

    const phase1Only = filterMilestones(sampleMilestones, { phaseId: 1 });
    expect(phase1Only).toHaveLength(1);
    expect(phase1Only[0].title).toBe("Sworn translation of nóminas");
  });

  it("filters by partner including joint (Both) tasks", () => {
    const patrykPhase2 = filterMilestones(sampleMilestones, { phaseId: 2, partner: "Patryk" });
    // Patryk should see his specific tasks (3) + joint tasks (2)
    expect(patrykPhase2).toHaveLength(2);
    expect(patrykPhase2.map((m) => m.id)).toEqual([2, 3]);

    const marlenaPhase2 = filterMilestones(sampleMilestones, { phaseId: 2, partner: "Marlena" });
    // Marlena should see her specific tasks (4) + joint tasks (2)
    expect(marlenaPhase2).toHaveLength(2);
    expect(marlenaPhase2.map((m) => m.id)).toEqual([2, 4]);
  });

  it("filters by domain track", () => {
    const housingTasks = filterMilestones(sampleMilestones, { track: "housing" });
    expect(housingTasks).toHaveLength(1);
    expect(housingTasks[0].id).toBe(2);
  });

  it("computes accurate sprint progress metrics", () => {
    const phase2Progress = calculateSprintProgress(sampleMilestones, 2);
    expect(phase2Progress.total).toBe(3);
    expect(phase2Progress.completed).toBe(0);
    expect(phase2Progress.pending).toBe(3);
    expect(phase2Progress.percent).toBe(0);

    const phase1Progress = calculateSprintProgress(sampleMilestones, 1);
    expect(phase1Progress.total).toBe(1);
    expect(phase1Progress.completed).toBe(1);
    expect(phase1Progress.percent).toBe(100);
  });

  it("returns human-readable phase configurations", () => {
    const p1 = getPhaseConfig(1);
    expect(p1.name).toBe("Warsaw Exit");
    expect(p1.time).toBe("T-90d");

    const p4 = getPhaseConfig(4);
    expect(p4.name).toBe("Valencia Landing");
    expect(p4.time).toBe("Day 1-30");
  });
});
