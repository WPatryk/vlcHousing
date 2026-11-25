import type { Language } from "@/lib/i18n/translations";
import { LANDING_STREAM_TEXT } from "@/lib/calculators/valencia_landing";
import { getDefaultMatriculationSteps, localizeMatriculationStep } from "@/lib/calculators/dgt_matriculation";
import { PAPER_KINDS, type PaperKind } from "./kinds";

export { PAPER_KINDS, type PaperKind };
/** Kinds whose row offers "Wydruk A4"; the bank has no printout. */
export const PRINTOUT_KINDS: readonly PaperKind[] = ["padron", "nie", "sip", "dgt"];

// The padrón rental-contract line is 143 characters in Polish, longer than a task title.
export const PAPER_ITEM_MAX_LENGTH = 200;
export const ADDRESS_MAX_LENGTH = 300;
export const LINK_MAX_LENGTH = 2000;

const STREAM_IDS: Record<Exclude<PaperKind, "dgt">, string> = { padron: "stream-padron", nie: "stream-nie-verde", sip: "stream-sip-health", bank: "stream-bank" };
const DGT_APPLICATION_STEP_INDEX = 4;

/** The documents to bring, copied into a new row's checklist in the language on screen. */
export function templateChecklist(kind: PaperKind, language: Language): string[] {
  if (kind === "dgt") return localizeMatriculationStep(getDefaultMatriculationSteps()[DGT_APPLICATION_STEP_INDEX], language).requiredDocuments;
  return [...LANDING_STREAM_TEXT[language][STREAM_IDS[kind]].requiredDocuments];
}

type Partner = "Patryk" | "Marlena";
interface PaperAppointment {
  id: number;
  kind: string | null;
  assignedTo: Partner | "Both";
  doneAt: string | null;
  appointmentOn: string | null;
  appointmentTime: string | null;
}

/** The other partner's coming padrón appointment a person without their own could ask to join. */
export function padronJoinAppointment(paper: PaperAppointment, papers: readonly PaperAppointment[], today: string) {
  if (paper.kind !== "padron" || paper.doneAt || paper.appointmentOn || paper.assignedTo === "Both") return undefined;
  const partner: Partner = paper.assignedTo === "Patryk" ? "Marlena" : "Patryk";
  const other = papers.find((candidate) => candidate.kind === "padron" && candidate.assignedTo === partner && !candidate.doneAt
    && candidate.appointmentOn !== null && candidate.appointmentOn >= today);
  return other && { partner, on: other.appointmentOn!, time: other.appointmentTime };
}
