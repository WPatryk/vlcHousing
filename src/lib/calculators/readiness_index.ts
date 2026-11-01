import { Language, translations } from "@/lib/i18n/translations";
import { fillTemplate, formatMoney } from "@/lib/i18n/trip_format";
﻿/**
 * Relocation Readiness Index & Macro Progress HUD Engine
 * Pure domain calculations for composite readiness score across the 4 flight plan pillars:
 * 1. Warsaw Exit (25%)
 * 2. Cargo & Logistics (25%)
 * 3. Housing & Solvency (25%)
 * 4. Valencia Landing (25%)
 */

import {
  Milestone,
  CargoBox,
  Property,
  PetTransitStep,
  WarsawApartmentItem,
  RelocationProfile,
  RelocationExpense,
} from "@/db/schema";
import { RelocationProfileData } from "./relocation_profile";

export const DEFAULT_PILLAR_WEIGHT = 0.25;

export const PILLAR_WEIGHTS = {
  warsaw_exit: 0.25,
  cargo_logistics: 0.25,
  housing_solvency: 0.25,
  valencia_landing: 0.25,
} as const;

export const READINESS_TIER_THRESHOLDS = {
  ATTENTION_NEEDED_MAX: 50,
  ON_TRACK_MAX: 80,
} as const;

export type ReadinessPillarKey =
  | "warsaw_exit"
  | "cargo_logistics"
  | "housing_solvency"
  | "valencia_landing";

export type ReadinessTier = "attention_needed" | "on_track" | "departure_ready";

export interface ReadinessActionItem {
  id: string;
  pillarKey: ReadinessPillarKey;
  title: string;
  owner: "Patryk" | "Marlena" | "Both";
  targetDate?: string;
  priority: "high" | "medium" | "low";
  actionTab: string;
}

export interface PillarBreakdown {
  key: ReadinessPillarKey;
  name: string;
  weight: number;
  rawScore: number;
  weightedScore: number;
  status: ReadinessTier;
  completedCount: number;
  totalCount: number;
  actionTab: string;
  highlights: string[];
}

export interface ReadinessIndexInput {
  milestones?: Milestone[];
  petSteps?: PetTransitStep[];
  warsawItems?: WarsawApartmentItem[];
  cargoBoxes?: CargoBox[];
  properties?: Property[];
  profile?: RelocationProfile | RelocationProfileData | null;
  expenses?: RelocationExpense[];
}

export interface ReadinessIndexResult {
  compositeScore: number;
  tier: ReadinessTier;
  pillars: Record<ReadinessPillarKey, PillarBreakdown>;
  actionItems: ReadinessActionItem[];
  summary: {
    totalMilestones: number;
    completedMilestones: number;
    packedBoxes: number;
    totalBoxes: number;
    trunkWeightKg: number;
    trunkCapacityKg: number;
    isTrunkOverloaded: boolean;
    propertiesInPipeline: number;
    liquidReservesEur: number;
    citaPreviaReady: boolean;
  };
}

export function getTier(score: number): ReadinessTier {
  if (score >= READINESS_TIER_THRESHOLDS.ON_TRACK_MAX) return "departure_ready";
  if (score >= READINESS_TIER_THRESHOLDS.ATTENTION_NEEDED_MAX) return "on_track";
  return "attention_needed";
}

function calculateWarsawExit(input: ReadinessIndexInput, language: Language) {
  const t = translations[language];
  const n = (value: number) => value.toLocaleString(language);
  const milestones = input.milestones || [];
  const p1Milestones = milestones.filter(
    (m) => m.phaseId === 1 || (m.phase && m.phase.includes("Phase 1"))
  );
  const p1Completed = p1Milestones.filter((m) => m.status === "completed").length;
  const p1Score = p1Milestones.length > 0 ? (p1Completed / p1Milestones.length) * 100 : 30;

  const petSteps = input.petSteps || [];
  const essentialPetCodes = ["microchip", "rabies_vaccine", "eu_passport"];
  const essentialSteps = petSteps.filter((s) => essentialPetCodes.includes(s.stepCode));
  const petCompleted = essentialSteps.filter((s) => s.status === "completed").length;
  const petScore =
    essentialSteps.length > 0
      ? (petCompleted / essentialSteps.length) * 100
      : petSteps.length === 0
      ? 100
      : 0;

  const items = input.warsawItems || [];
  const invScore =
    items.length >= 5
      ? 100
      : items.length > 0
      ? (items.length / 5) * 100
      : p1Completed > 0
      ? 70
      : 0;

  const rawScore = Math.min(100, Math.round(0.4 * p1Score + 0.3 * petScore + 0.3 * invScore));
  const completedCount = p1Completed + petCompleted + (items.length >= 5 ? 1 : 0);
  const totalCount = p1Milestones.length + essentialSteps.length + 1;

  const highlights = [
    fillTemplate(t.overviewUI.warsawTasks, { done: n(p1Completed), total: n(p1Milestones.length || 3) }),
    fillTemplate(t.overviewUI.petDocs, { done: n(petCompleted) }),
    fillTemplate(t.overviewUI.warsawItems, { count: n(items.length) }),
  ];

  return { rawScore, completedCount, totalCount, highlights };
}

function calculateCargoLogistics(input: ReadinessIndexInput, language: Language) {
  const t = translations[language];
  const n = (value: number) => value.toLocaleString(language);
  const boxes = input.cargoBoxes || [];
  const packedBoxes = boxes.filter((b) =>
    ["packed", "loaded", "in_transit", "delivered"].includes(b.status || "")
  ).length;
  const totalBoxes = boxes.length;
  const packingScore = totalBoxes > 0 ? (packedBoxes / totalBoxes) * 100 : 40;

  const trunkBoxes = boxes.filter((b) => b.channel === "Car Trunk");
  const trunkWeightKg = trunkBoxes.reduce((sum, b) => sum + (b.weightKg || 0), 0);
  const trunkCapacityKg = input.profile?.trunkCapacityKg ?? 180;
  const isTrunkOverloaded = trunkWeightKg > trunkCapacityKg;

  let trunkScore = 100;
  if (isTrunkOverloaded) {
    const overloadRatio = (trunkWeightKg - trunkCapacityKg) / trunkCapacityKg;
    trunkScore = Math.max(0, Math.round(100 - overloadRatio * 200));
  }

  const freightBoxes = boxes.filter((b) => b.channel === "Courier Freight");
  const freightDispatched = freightBoxes.filter(
    (b) => !!b.trackingCode || ["packed", "in_transit", "delivered"].includes(b.status || "")
  ).length;
  const freightScore =
    freightBoxes.length > 0 ? (freightDispatched / freightBoxes.length) * 100 : 100;

  const rawScore = Math.min(100, Math.round(0.4 * packingScore + 0.4 * trunkScore + 0.2 * freightScore));
  const completedCount = packedBoxes + (isTrunkOverloaded ? 0 : 1);
  const totalCount = totalBoxes + 1;

  const highlights = [
    fillTemplate(t.overviewUI.packed, { done: n(packedBoxes), total: n(totalBoxes) }),
    fillTemplate(t.overviewUI.load, { weight: n(Math.round(trunkWeightKg)), capacity: n(trunkCapacityKg), state: isTrunkOverloaded ? t.overviewUI.over : t.overviewUI.within }),
    fillTemplate(t.overviewUI.courier, { done: n(freightDispatched), total: n(freightBoxes.length) }),
  ];

  return {
    rawScore,
    completedCount,
    totalCount,
    packedBoxes,
    totalBoxes,
    trunkWeightKg,
    trunkCapacityKg,
    isTrunkOverloaded,
    highlights,
  };
}

function calculateHousingSolvency(input: ReadinessIndexInput, language: Language) {
  const t = translations[language];
  const props = input.properties || [];
  const visitedOrApplied = props.filter((p) =>
    ["visited", "applied", "accepted", "purchased", "rented"].includes(p.status || "")
  );
  const contacted = props.filter((p) => ["contacted", "interested"].includes(p.status || ""));

  let pipelineScore = 0;
  if (visitedOrApplied.length > 0) {
    pipelineScore = 100;
  } else if (contacted.length > 0) {
    pipelineScore = 60;
  } else if (props.length > 0) {
    pipelineScore = 40;
  }

  const reserves = input.profile?.liquidReservesEur ?? 15000;
  const payslipsDone = (input.milestones || []).some(
    (m) =>
      m.track === "housing" &&
      (m.title || "").toLowerCase().includes("payslip") &&
      m.status === "completed"
  );
  const reservePoints = reserves >= 12000 ? 50 : reserves >= 6000 ? 35 : 20;
  const solvencyScore = reservePoints + (payslipsDone ? 50 : 20);

  const compliantProps = props.filter(
    (p) =>
      (p.agencyFee || 0) === 0 &&
      (p.depositMonths || 1) <= 1 &&
      (p.additionalGuaranteeMonths || 0) <= 2
  );
  const lauScore = props.length === 0 ? 80 : (compliantProps.length / props.length) * 100;

  const rawScore = Math.min(100, Math.round(0.35 * pipelineScore + 0.35 * solvencyScore + 0.3 * lauScore));
  const completedCount = (visitedOrApplied.length > 0 ? 1 : 0) + (payslipsDone ? 1 : 0) + (reserves >= 9000 ? 1 : 0);
  const totalCount = 3;

  const highlights = [
    fillTemplate(t.overviewUI.properties, { count: props.length.toLocaleString(language), active: visitedOrApplied.length.toLocaleString(language) }),
    fillTemplate(t.overviewUI.reserves, { amount: formatMoney(Math.round(reserves), language) }),
    t.overviewUI.lau,
  ];

  return {
    rawScore,
    completedCount,
    totalCount,
    liquidReservesEur: reserves,
    propertiesInPipeline: props.length,
    highlights,
  };
}

function calculateValenciaLanding(input: ReadinessIndexInput, language: Language) {
  const t = translations[language];
  const milestones = input.milestones || [];
  const padronDone = milestones.some(
    (m) => (m.title || "").toLowerCase().includes("empadronamiento") && m.status === "completed"
  );
  const nieDone = milestones.some(
    (m) =>
      ((m.title || "").toLowerCase().includes("ex-18") ||
        (m.title || "").toLowerCase().includes("nie")) &&
      m.status === "completed"
  );
  const padronPending = milestones.some((m) =>
    (m.title || "").toLowerCase().includes("empadronamiento")
  );
  const niePending = milestones.some(
    (m) =>
      (m.title || "").toLowerCase().includes("ex-18") ||
      (m.title || "").toLowerCase().includes("nie")
  );

  let citaScore = 30;
  if (padronDone && nieDone) {
    citaScore = 100;
  } else if (padronDone || nieDone) {
    citaScore = 70;
  } else if (padronPending || niePending) {
    citaScore = 50;
  }

  const petSteps = input.petSteps || [];
  const riviaStep = petSteps.find((s) => s.stepCode === "rivia_register");
  const riviaScore =
    riviaStep?.status === "completed" ? 100 : riviaStep?.status === "in_progress" ? 60 : 35;

  const hasSipMilestone = milestones.some((m) => (m.title || "").toLowerCase().includes("sip"));
  const sipDone = milestones.some(
    (m) => (m.title || "").toLowerCase().includes("sip") && m.status === "completed"
  );
  const sipScore = sipDone ? 100 : hasSipMilestone ? 50 : padronDone ? 100 : 60;

  const hasSepaMilestone = milestones.some((m) => (m.title || "").toLowerCase().includes("sepa"));
  const sepaDone = milestones.some(
    (m) => (m.title || "").toLowerCase().includes("sepa") && m.status === "completed"
  );
  const sepaScore = sepaDone ? 100 : hasSepaMilestone ? 50 : padronDone ? 100 : 60;

  const rawScore = Math.min(
    100,
    Math.round(0.4 * citaScore + 0.2 * riviaScore + 0.2 * sipScore + 0.2 * sepaScore)
  );
  const citaPreviaReady = padronDone || padronPending;
  const completedCount =
    (padronDone ? 1 : 0) + (nieDone ? 1 : 0) + (riviaStep?.status === "completed" ? 1 : 0);
  const totalCount = 4;

  const highlights = [
    fillTemplate(t.overviewUI.appointments, { padron: padronDone ? t.common.completed : t.common.pending, nie: nieDone ? t.common.completed : t.common.pending }),
    fillTemplate(t.overviewUI.rivia, { state: riviaStep?.status === "completed" ? t.common.completed : t.common.pending }),
    t.overviewUI.sipSepa,
  ];

  return {
    rawScore,
    completedCount,
    totalCount,
    citaPreviaReady,
    highlights,
  };
}

function deriveActionItems(input: ReadinessIndexInput, language: Language): ReadinessActionItem[] {
  const t = translations[language];
  const items: ReadinessActionItem[] = [];
  const milestones = input.milestones || [];
  const petSteps = input.petSteps || [];
  const boxes = input.cargoBoxes || [];

  // High priority pending milestones
  for (const m of milestones) {
    if (m.status !== "completed") {
      let actionTab = "timeline";
      let pillarKey: ReadinessPillarKey = "warsaw_exit";

      if (m.phaseId === 1) {
        actionTab = "warsaw-handover";
        pillarKey = "warsaw_exit";
      } else if (m.track === "cargo" || m.phaseId === 2) {
        actionTab = m.track === "housing" ? "housing" : "cargo";
        pillarKey = m.track === "housing" ? "housing_solvency" : "cargo_logistics";
      } else if (m.phaseId === 3 || m.track === "road_trip") {
        actionTab = "road-trip";
        pillarKey = "cargo_logistics";
      } else if (m.phaseId === 4 || m.track === "admin_legal") {
        actionTab = "valencia-landing";
        pillarKey = "valencia_landing";
      }

      items.push({
        id: `milestone-${m.id}`,
        pillarKey,
        title: m.title || t.overviewUI.pendingTask,
        owner: (m.assignedTo as any) || "Both",
        targetDate: m.targetDate || undefined,
        priority: (m.priority as any) || "medium",
        actionTab,
      });
    }
  }

  // Pending pet transit steps
  for (const step of petSteps) {
    if (step.status !== "completed") {
      items.push({
        id: `pet-${step.id || step.stepCode}`,
        pillarKey: step.stepCode === "rivia_register" ? "valencia_landing" : "warsaw_exit",
        title: `${step.title || t.overviewUI.petRequirement}: ${step.complianceRule || t.overviewUI.petRequirement}`,
        owner: (step.assignedTo as any) || "Marlena",
        targetDate: step.targetDate || undefined,
        priority: "high",
        actionTab: step.stepCode === "rivia_register" ? "valencia-landing" : "pet-transit",
      });
    }
  }

  // Unpacked urgent boxes
  const unpackedHighPriority = boxes.filter(
    (b) => b.priority === "high" && b.status !== "packed" && b.status !== "delivered"
  );
  if (unpackedHighPriority.length > 0) {
    items.push({
      id: "cargo-unpacked-high",
      pillarKey: "cargo_logistics",
      title: fillTemplate(t.overviewUI.packPriority, { count: unpackedHighPriority.length.toLocaleString(language) }),
      owner: "Both",
      priority: "high",
      actionTab: "cargo",
    });
  }

  // Priority sorting: high first, then by targetDate
  return items.sort((a, b) => {
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    const diff = (priorityWeight[b.priority] || 1) - (priorityWeight[a.priority] || 1);
    if (diff !== 0) return diff;
    if (a.targetDate && b.targetDate) return a.targetDate.localeCompare(b.targetDate);
    return 0;
  });
}

export function calculateReadinessIndex(input: ReadinessIndexInput, language: Language = "en"): ReadinessIndexResult {
  const warsaw = calculateWarsawExit(input, language);
  const cargo = calculateCargoLogistics(input, language);
  const housing = calculateHousingSolvency(input, language);
  const valencia = calculateValenciaLanding(input, language);

  const compositeScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        PILLAR_WEIGHTS.warsaw_exit * warsaw.rawScore +
          PILLAR_WEIGHTS.cargo_logistics * cargo.rawScore +
          PILLAR_WEIGHTS.housing_solvency * housing.rawScore +
          PILLAR_WEIGHTS.valencia_landing * valencia.rawScore
      )
    )
  );

  const tier = getTier(compositeScore);

  const pillars: Record<ReadinessPillarKey, PillarBreakdown> = {
    warsaw_exit: {
      key: "warsaw_exit",
      name: "Warsaw Exit",
      weight: PILLAR_WEIGHTS.warsaw_exit,
      rawScore: warsaw.rawScore,
      weightedScore: Math.round(warsaw.rawScore * PILLAR_WEIGHTS.warsaw_exit * 10) / 10,
      status: getTier(warsaw.rawScore),
      completedCount: warsaw.completedCount,
      totalCount: warsaw.totalCount,
      actionTab: "warsaw-handover",
      highlights: warsaw.highlights,
    },
    cargo_logistics: {
      key: "cargo_logistics",
      name: "Cargo & Logistics",
      weight: PILLAR_WEIGHTS.cargo_logistics,
      rawScore: cargo.rawScore,
      weightedScore: Math.round(cargo.rawScore * PILLAR_WEIGHTS.cargo_logistics * 10) / 10,
      status: getTier(cargo.rawScore),
      completedCount: cargo.completedCount,
      totalCount: cargo.totalCount,
      actionTab: "cargo",
      highlights: cargo.highlights,
    },
    housing_solvency: {
      key: "housing_solvency",
      name: "Housing & Solvency",
      weight: PILLAR_WEIGHTS.housing_solvency,
      rawScore: housing.rawScore,
      weightedScore: Math.round(housing.rawScore * PILLAR_WEIGHTS.housing_solvency * 10) / 10,
      status: getTier(housing.rawScore),
      completedCount: housing.completedCount,
      totalCount: housing.totalCount,
      actionTab: "housing",
      highlights: housing.highlights,
    },
    valencia_landing: {
      key: "valencia_landing",
      name: "Valencia Landing",
      weight: PILLAR_WEIGHTS.valencia_landing,
      rawScore: valencia.rawScore,
      weightedScore: Math.round(valencia.rawScore * PILLAR_WEIGHTS.valencia_landing * 10) / 10,
      status: getTier(valencia.rawScore),
      completedCount: valencia.completedCount,
      totalCount: valencia.totalCount,
      actionTab: "valencia-landing",
      highlights: valencia.highlights,
    },
  };

  const milestones = input.milestones || [];
  const completedMilestones = milestones.filter((m) => m.status === "completed").length;

  return {
    compositeScore,
    tier,
    pillars,
    actionItems: deriveActionItems(input, language),
    summary: {
      totalMilestones: milestones.length,
      completedMilestones,
      packedBoxes: cargo.packedBoxes,
      totalBoxes: cargo.totalBoxes,
      trunkWeightKg: cargo.trunkWeightKg,
      trunkCapacityKg: cargo.trunkCapacityKg,
      isTrunkOverloaded: cargo.isTrunkOverloaded,
      propertiesInPipeline: housing.propertiesInPipeline,
      liquidReservesEur: housing.liquidReservesEur,
      citaPreviaReady: valencia.citaPreviaReady,
    },
  };
}