export interface MilestoneItem {
  id: number;
  phase: string;
  phaseId: number;
  track: string;
  title: string;
  description?: string | null;
  targetDate: string;
  completedDate?: string | null;
  priority?: string | null;
  status?: string | null;
  assignedTo?: string | null;
  isPriorityT30?: boolean | null;
  icsUid?: string | null;
  location?: string | null;
  createdAt?: string | null;
}

export const PHASE_CONFIG: Record<number, { name: string; tag: string; time: string }> = {
  1: { name: "Warsaw Exit", tag: "Phase 1", time: "T-90d" },
  2: { name: "Cargo & Housing", tag: "Phase 2", time: "T-30d" },
  3: { name: "Road & Pet Transit", tag: "Phase 3", time: "T-0d" },
  4: { name: "Valencia Landing", tag: "Phase 4", time: "Day 1-30" },
};

export const PHASE_NAMES: Record<number, string> = {
  1: "Phase 1: Warsaw Exit",
  2: "Phase 2: Cargo & Rentals",
  3: "Phase 3: Road & Pet Transit",
  4: "Phase 4: Valencia Landing",
};

export function getPhaseConfig(phaseId: number) {
  return PHASE_CONFIG[phaseId] || { name: `Phase ${phaseId}`, tag: `Phase ${phaseId}`, time: "Active" };
}

export function filterMilestones<T extends { phaseId: number; track: string; status?: string | null; assignedTo?: string | null }>(
  milestones: T[],
  filters: {
    phaseId?: number | "all";
    track?: string;
    partner?: string;
    onlyPending?: boolean;
  }
): T[] {
  return milestones.filter((m) => {
    if (filters.phaseId !== undefined && filters.phaseId !== "all" && m.phaseId !== filters.phaseId) {
      return false;
    }
    if (filters.track && filters.track !== "all" && m.track !== filters.track) {
      return false;
    }
    if (filters.onlyPending && m.status === "completed") {
      return false;
    }
    if (filters.partner && filters.partner !== "all") {
      const target = filters.partner.toLowerCase();
      const assigned = (m.assignedTo || "Both").toLowerCase();
      if (assigned !== target && assigned !== "both") {
        return false;
      }
    }
    return true;
  });
}

export function calculateSprintProgress(milestones: MilestoneItem[], phaseId?: number) {
  const targetMilestones = phaseId !== undefined
    ? milestones.filter((m) => m.phaseId === phaseId)
    : milestones;

  if (targetMilestones.length === 0) {
    return { total: 0, completed: 0, percent: 0, pending: 0 };
  }

  const completed = targetMilestones.filter((m) => m.status === "completed").length;
  const total = targetMilestones.length;
  const pending = total - completed;
  const percent = Math.round((completed / total) * 100);

  return { total, completed, pending, percent };
}
