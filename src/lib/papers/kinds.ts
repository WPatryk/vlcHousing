export const PAPER_KINDS = ["padron", "nie", "sip", "bank", "dgt"] as const;
export type PaperKind = (typeof PAPER_KINDS)[number];
