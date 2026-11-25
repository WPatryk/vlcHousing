import { petStepDueOn } from "./calculators/pet_transit_compliance";
import { byPaperDate } from "./papers/templates";

export const TODAY_BLOCKS = ["week", "budget", "settle", "shopping", "next"] as const;
export type TodayBlock = (typeof TODAY_BLOCKS)[number];

/** A saved order is kept only when it names every block exactly once; anything else gets the default. */
export function repairOrder(saved: unknown): TodayBlock[] {
  const isComplete = Array.isArray(saved) && saved.length === TODAY_BLOCKS.length && TODAY_BLOCKS.every((block) => saved.includes(block));
  return isComplete ? saved : [...TODAY_BLOCKS];
}

type PetStep = { id: number; status: string | null; daysFromFlight: number | null; targetDate: string | null };

export function nextPetStep<Step extends PetStep>(steps: Step[], flightOn: string): Step | undefined {
  const dueOn = (step: Step) => petStepDueOn(step, flightOn);
  return steps.filter((step) => step.status !== "completed")
    .sort((a, b) => Number(!dueOn(a)) - Number(!dueOn(b)) || (dueOn(a) ?? "").localeCompare(dueOn(b) ?? "") || a.id - b.id)[0];
}

export function nextPaper<Paper extends Parameters<typeof byPaperDate>[0] & { doneAt: string | null }>(papers: Paper[]): Paper | undefined {
  return papers.filter((paper) => !paper.doneAt).sort(byPaperDate)[0];
}
