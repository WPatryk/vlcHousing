import type { Language } from "@/lib/i18n/translations";
import { getDefaultMatriculationSteps, localizeMatriculationStep } from "@/lib/calculators/dgt_matriculation";
import { PAPER_KINDS, type PaperKind } from "./kinds";

export { PAPER_KINDS, type PaperKind };
/** Kinds whose row offers "Wydruk A4"; the bank has no printout. */
export const PRINTOUT_KINDS: readonly PaperKind[] = ["padron", "nie", "sip", "dgt"];

// The padrón rental-contract line is 143 characters in Polish, longer than a task title.
export const PAPER_ITEM_MAX_LENGTH = 200;
export const ADDRESS_MAX_LENGTH = 300;
export const LINK_MAX_LENGTH = 2000;

const TEMPLATE_DOCUMENTS: Record<Language, Record<Exclude<PaperKind, "dgt">, readonly string[]>> = {
  en: {
    padron: [
      "Original passports (Patryk and Marlena)",
      "Rental contract for your main home (Contrato de Arrendamiento de Vivienda Habitual), at least 6 months, signed by all tenants",
      "Copy of the landlord's DNI/NIE",
      "Registration form (Hoja de Empadronamiento), filled in and signed",
    ],
    nie: [
      "Form EX-18 (Modelo EX-18), filled in, two copies",
      "Original EU passport and a photocopy",
      "Padrón certificate (Certificado de Empadronamiento) in Valencia",
      "Bank certificate with a stamp showing enough funds",
      "Proof of payment of fee Tasa 790 código 012 (€12.00, paid at a bank)",
    ],
    sip: [
      "Passport and NIE Verde",
      "Padrón certificate (Certificado de Empadronamiento), less than 3 months old",
      "Form S1 from the Polish NFZ OR Spanish Social Security registration (Alta Autónomo / employment contract)",
      "SIP card application form (Solicitud de Tarjeta SIP)",
    ],
    bank: [
      "Original EU passport",
      "Proof of income or B2B invoice history (translated into English or Spanish)",
      "Polish tax certificate (CFR-1) or Polish tax number (NIP)",
      "Proof of a Spanish address or the rental contract",
    ],
  },
  pl: {
    padron: [
      "Oryginały paszportów (Patryk i Marlena)",
      "Umowa najmu głównego mieszkania (Contrato de Arrendamiento de Vivienda Habitual) na co najmniej 6 miesięcy, podpisana przez wszystkich najemców",
      "Kopia DNI/NIE wynajmującego",
      "Formularz zameldowania (Hoja de Empadronamiento), wypełniony i podpisany",
    ],
    nie: [
      "Formularz EX-18 (Modelo EX-18), wypełniony, w dwóch egzemplarzach",
      "Oryginał paszportu UE i jego kopia",
      "Zaświadczenie o zameldowaniu (Certificado de Empadronamiento) w Walencji",
      "Zaświadczenie z banku z pieczątką, które pokazuje wystarczające środki",
      "Potwierdzenie zapłaty opłaty Tasa 790 código 012 (12,00 €, płatne w banku)",
    ],
    sip: [
      "Paszport i NIE Verde",
      "Zaświadczenie o zameldowaniu (Certificado de Empadronamiento), nie starsze niż 3 miesiące",
      "Formularz S1 z polskiego NFZ ALBO rejestracja w hiszpańskim ubezpieczeniu społecznym (Alta Autónomo / umowa o pracę)",
      "Wniosek o kartę SIP (Solicitud de Tarjeta SIP)",
    ],
    bank: [
      "Oryginał paszportu UE",
      "Dowód dochodu albo historia faktur B2B (przetłumaczone na angielski lub hiszpański)",
      "Polski certyfikat rezydencji podatkowej (CFR-1) albo polski NIP",
      "Potwierdzenie hiszpańskiego adresu albo umowa najmu",
    ],
  },
};
const DGT_APPLICATION_STEP_INDEX = 4;

/** The documents to bring, copied into a new row's checklist in the language on screen. */
export function templateChecklist(kind: PaperKind, language: Language): string[] {
  if (kind === "dgt") return localizeMatriculationStep(getDefaultMatriculationSteps()[DGT_APPLICATION_STEP_INDEX], language).requiredDocuments;
  return [...TEMPLATE_DOCUMENTS[language][kind]];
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

type DatedPaper = { id: number; appointmentOn: string | null; deadlineOn: string | null };
const firstDate = (paper: DatedPaper) => [paper.appointmentOn, paper.deadlineOn].filter((date) => date !== null).sort()[0];
/** Dokumenty's order: earliest of appointment and deadline first, undated last, then by id. */
export const byPaperDate = (a: DatedPaper, b: DatedPaper) =>
  Number(!firstDate(a)) - Number(!firstDate(b)) || (firstDate(a) ?? "").localeCompare(firstDate(b) ?? "") || a.id - b.id;

/** The other partner's coming padrón appointment a person without their own could ask to join. */
export function padronJoinAppointment(paper: PaperAppointment, papers: readonly PaperAppointment[], today: string) {
  if (paper.kind !== "padron" || paper.doneAt || paper.appointmentOn || paper.assignedTo === "Both") return undefined;
  const partner: Partner = paper.assignedTo === "Patryk" ? "Marlena" : "Patryk";
  const other = papers.find((candidate) => candidate.kind === "padron" && candidate.assignedTo === partner && !candidate.doneAt
    && candidate.appointmentOn !== null && candidate.appointmentOn >= today);
  return other && { partner, on: other.appointmentOn!, time: other.appointmentTime };
}
