import { fillTemplate, formatMoney, formatShortDate } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import type { NbpRate } from "./nbp_rate";

const QUICK_CHIP_COUNT = 6;
export const QUICK_CHIP_WINDOW_DAYS = 60;
const MS_PER_DAY = 86_400_000;
export const MAX_EXPENSE_CENTS = 10_000_000;
export const NOTE_MAX_LENGTH = 500;
export const CATEGORY_NAME_MAX_LENGTH = 40;
export const CATEGORY_NAME_TAKEN = "category-name-taken";
export const EXPENSE_CHANGED = "expense-changed";
export const IMPORTED_MONTH = "imported-month";
export const EXPENSE_ALREADY_SAVED = "expense-already-saved";
export const CENTS_PER_EURO = 100;
export const PAYERS = ["joint", "Patryk", "Marlena"] as const;

export const EXPENSE_FIELDS = ["amountCents", "categoryId", "spentOn", "note", "paidBy"] as const;
export type ExpenseField = (typeof EXPENSE_FIELDS)[number];

/** Euro text as typed on a Polish or English keyboard ("12,50", "12.50", "1 724") to whole cents; undefined when not a number. */
export function parsePlanCents(text: string): number | undefined {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.replace(/\s/g, ""));
  if (!match) return undefined;
  return Number(match[1]) * CENTS_PER_EURO + Number((match[2] ?? "").padEnd(2, "0"));
}

/** Whether a keystroke or paste leaves the amount field on its way to a valid amount; anything else is refused, never rewritten. */
export const isAmountDraft = (text: string) => /^[\d\s]*(?:[.,]\d{0,2})?\s*$/.test(text);

export function parseAmountCents(text: string): number | undefined {
  const cents = parsePlanCents(text);
  return cents ? cents : undefined;
}

/** The six visible subcategories used most in the 60 days up to today, then the first unused ones of the tree. */
export function quickCategoryIds(
  expenses: { categoryId: number; spentOn: string; isDeleted: boolean }[],
  visibleSubcategoryIds: number[],
  today: string,
): number[] {
  const cutoff = daysBefore(today, QUICK_CHIP_WINDOW_DAYS);
  const uses = new Map<number, number>();
  for (const expense of expenses) {
    if (!expense.isDeleted && expense.spentOn >= cutoff && expense.spentOn <= today) uses.set(expense.categoryId, (uses.get(expense.categoryId) ?? 0) + 1);
  }
  const used = visibleSubcategoryIds.filter((id) => uses.has(id)).sort((a, b) => uses.get(b)! - uses.get(a)!);
  return [...used, ...visibleSubcategoryIds.filter((id) => !uses.has(id))].slice(0, QUICK_CHIP_COUNT);
}

export function changedFields<Field extends string>(before: Record<Field, unknown>, after: Record<Field, unknown>, fields: readonly Field[]) {
  const changed = fields.filter((field) => before[field] !== after[field]);
  if (!changed.length) return undefined;
  const pick = (values: Record<Field, unknown>) => Object.fromEntries(changed.map((field) => [field, values[field]]));
  return { oldValues: pick(before), newValues: pick(after) };
}

export function madridDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date(iso));
}

export function daysBefore(date: string, days: number): string {
  return new Date(Date.parse(date) - days * MS_PER_DAY).toISOString().slice(0, 10);
}

export const formatCents = (cents: number, language: Language) =>
  formatMoney(cents / CENTS_PER_EURO, language, { fractionDigits: 2, isAlwaysGrouped: true });

export const formatPln = (cents: number, language: Language) =>
  formatMoney(cents / CENTS_PER_EURO, language, { currency: "PLN", fractionDigits: 2, isAlwaysGrouped: true });

export const rateText = (rate: number, language: Language) => String(rate).replace(".", language === "pl" ? "," : ".");

export const nbpRateText = (rate: NbpRate | undefined, language: Language) => {
  const { money } = translations[language];
  return rate ? fillTemplate(money.nbpRate, { rate: rateText(rate.rate, language), date: formatShortDate(rate.date, language) }) : money.nbpUnavailable;
};

/** "Inne", "Inne subskrypcje": the catch-all subcategories the monthly review goes through. */
export const isOtherCategory = (name: string) => name.toLocaleLowerCase("pl").startsWith("inne");
