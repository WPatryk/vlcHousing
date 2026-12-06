import { z } from "zod";
import type { Language } from "@/lib/i18n/translations";
import { MAX_EXPENSE_CENTS, NOTE_MAX_LENGTH, parseAmountCents, type PAYERS } from "./expense_rules";
import type { Person } from "./income";

export const RECEIPT_UNREADABLE = "receipt-unreadable";
export const RECEIPT_NOT_EUR = "receipt-not-eur";
export const RECEIPT_NOTHING_TO_SAVE = "receipt-nothing-to-save";

export const GEMINI_MODEL = "gemini-3.8-flash";
export const GEMINI_API_REVISION = "2026-05-20";
export const GEMINI_DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com";
export const GEMINI_TIMEOUT_MS = 45_000;
/** Base64 of the shrunk JPEG; with the JSON around it this stays under Next's 1 MB server-action body limit. */
export const MAX_RECEIPT_IMAGE_CHARS = 900_000;

const RECEIPT_TEXT_MAX_LENGTH = 200;
const LANGUAGE_NAMES = { pl: "Polish", en: "English" } as const satisfies Record<Language, string>;

interface Category { id: number; name: string; parentId: number | null; isHidden: boolean }

export interface ReceiptLine { text: string; translation: string; amountCents: number; categoryId: number | null }
export interface ScannedReceipt { shop: string; date: string | null; totalCents: number; lines: ReceiptLine[] }

const visibleSubcategories = (categories: Category[]) => categories.filter((category) => category.parentId && !category.isHidden);

/** Gemini's JSON-schema subset: nullable through a type array, no string length limits. */
const RECEIPT_JSON_SCHEMA = {
  type: "object",
  properties: {
    shop: { type: "string", description: "Shop name as printed." },
    date: { type: ["string", "null"], format: "date", description: "Purchase date, or null when not printed." },
    currency: { type: "string", description: "ISO 4217 code of the amounts, EUR for €." },
    totalCents: { type: "integer", description: "Receipt total in cents." },
    lines: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string", description: "Item text exactly as printed." },
          translation: { type: "string" },
          amountCents: { type: "integer", description: "Item price in cents after its discounts." },
          categoryId: { type: ["integer", "null"] },
        },
        required: ["text", "translation", "amountCents", "categoryId"],
      },
    },
  },
  required: ["shop", "date", "currency", "totalCents", "lines"],
};

/** The Interactions API body: the instruction with the visible subcategories, the photo inline, a JSON answer. */
export function receiptRequest(imageBase64: string, categories: Category[], language: Language) {
  const groupName = (id: number | null) => categories.find((category) => category.id === id)?.name;
  const categoryList = visibleSubcategories(categories).map((sub) => `${sub.id}: ${groupName(sub.parentId)} › ${sub.name}`).join("\n");
  const instruction = [
    "Read this shop receipt.",
    "Give one line per bought item, in receipt order.",
    `translation: a short ${LANGUAGE_NAMES[language]} name of the item.`,
    "Take each discount off the item it belongs to; never give a discount as its own line.",
    "categoryId: the best id from this list, or null when unsure:",
    categoryList,
    "If the photo is not a readable receipt, give an empty lines list.",
  ].join("\n");
  return {
    model: GEMINI_MODEL,
    input: [{ type: "text", text: instruction }, { type: "image", data: imageBase64, mime_type: "image/jpeg" }],
    response_format: { type: "text", mime_type: "application/json", schema: RECEIPT_JSON_SCHEMA },
  };
}

const interactionSchema = z.object({
  steps: z.array(z.object({ type: z.string(), content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional() })),
});

const answerSchema = z.object({
  shop: z.string().trim().max(NOTE_MAX_LENGTH),
  date: z.iso.date().nullable().catch(null),
  currency: z.string(),
  totalCents: z.number().int().nonnegative(),
  lines: z.array(z.object({
    text: z.string().trim().min(1).max(RECEIPT_TEXT_MAX_LENGTH),
    translation: z.string().trim().max(RECEIPT_TEXT_MAX_LENGTH),
    amountCents: z.number().int().max(MAX_EXPENSE_CENTS),
    categoryId: z.number().int().nullable(),
  })),
});

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(RECEIPT_UNREADABLE);
  }
}

/**
 * The prompt asks for discounts inside their item; one still given as a minus line comes off the line before it.
 * A discount with no line before it, or bigger than that line, would be partly lost, so the receipt counts as unreadable.
 */
function foldDiscountLines<Line extends { amountCents: number }>(lines: Line[]) {
  return lines.reduce<Line[]>((kept, line) => {
    if (line.amountCents >= 0) return [...kept, line];
    const previous = kept.at(-1);
    const amountCents = (previous?.amountCents ?? 0) + line.amountCents;
    if (!previous || amountCents < 0) throw new Error(RECEIPT_UNREADABLE);
    return [...kept.slice(0, -1), { ...previous, amountCents }];
  }, []);
}

/** Checks an Interactions API answer and turns it into a receipt; a subcategory not visible goes to "Inne". Throws a refusal code. */
export function receiptFromInteraction(body: unknown, categories: Category[]): ScannedReceipt {
  const steps = interactionSchema.safeParse(body).data?.steps ?? [];
  const text = steps.find((step) => step.type === "model_output")?.content?.find((part) => part.type === "text")?.text;
  const answer = answerSchema.safeParse(parseJson(text ?? ""));
  if (!answer.success) throw new Error(RECEIPT_UNREADABLE);
  const { currency, lines, ...receipt } = answer.data;
  if (!["EUR", "€"].includes(currency.trim().toUpperCase())) throw new Error(RECEIPT_NOT_EUR);
  const visible = visibleSubcategories(categories);
  const otherId = visible.find((sub) => sub.name.trim().toLocaleLowerCase("pl") === "inne")?.id ?? null;
  const pricedLines = foldDiscountLines(lines.filter((line) => line.amountCents !== 0)).filter((line) => line.amountCents > 0)
    .map((line) => ({ ...line, categoryId: visible.some((sub) => sub.id === line.categoryId) ? line.categoryId : otherId }));
  if (!pricedLines.length) throw new Error(RECEIPT_UNREADABLE);
  return { ...receipt, lines: pricedLines };
}

export interface ReceiptSaveLine { label: string; amountCents: number; categoryId: number; personal?: Person }

/**
 * What saving a reviewed receipt writes: one expense per subcategory from the shared lines (note = shop) and, when the joint
 * account paid, one joint-account purchase per person from their personal lines (note "Shop: item, item"). Personal lines
 * paid by a partner are left out: personal spending is not logged.
 */
export function receiptRows({ shop, paidBy, lines }: { shop: string; paidBy: (typeof PAYERS)[number]; lines: ReceiptSaveLine[] }) {
  const shopName = shop.trim();
  const expenses = new Map<number, number>();
  const personal = new Map<Person, { amountCents: number; labels: string[] }>();
  for (const line of lines) {
    if (!line.personal) {
      expenses.set(line.categoryId, (expenses.get(line.categoryId) ?? 0) + line.amountCents);
    } else if (paidBy === "joint") {
      const debt = personal.get(line.personal) ?? { amountCents: 0, labels: [] };
      personal.set(line.personal, { amountCents: debt.amountCents + line.amountCents, labels: [...debt.labels, line.label] });
    }
  }
  return {
    expenses: [...expenses].map(([categoryId, amountCents]) => ({ categoryId, amountCents, note: shopName.slice(0, NOTE_MAX_LENGTH) || null })),
    debts: [...personal].map(([person, { amountCents, labels }]) => ({
      person, amountCents, note: [shopName, labels.join(", ")].filter(Boolean).join(": ").slice(0, NOTE_MAX_LENGTH),
    })),
  };
}

/** The sum of the review screen's typed prices; a price that is not an amount counts as nothing. */
export const receiptSumCents = (amounts: string[]) => amounts.reduce((sum, amount) => sum + (parseAmountCents(amount) ?? 0), 0);
