import type { Language } from "@/lib/i18n/translations";

const QUICK_CHIP_COUNT = 6;
export const QUICK_CHIP_WINDOW_DAYS = 60;
const MS_PER_DAY = 86_400_000;
export const MAX_EXPENSE_CENTS = 10_000_000;
export const NOTE_MAX_LENGTH = 500;
export const CATEGORY_NAME_MAX_LENGTH = 40;
export const CATEGORY_NAME_TAKEN = "category-name-taken";
export const PAYERS = ["joint", "Patryk", "Marlena"] as const;

export const EXPENSE_FIELDS = ["amountCents", "categoryId", "spentOn", "note", "paidBy"] as const;
export type ExpenseField = (typeof EXPENSE_FIELDS)[number];
export type ExpenseValues = Record<ExpenseField, string | number | null>;

/** Euro text as typed on a Polish or English keyboard ("12,50", "12.50", "1 724") to whole cents; undefined unless above zero. */
export function parseAmountCents(text: string): number | undefined {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.replace(/\s/g, ""));
  if (!match) return undefined;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents > 0 ? cents : undefined;
}

/** The six visible subcategories used most since 60 days before today, then the first unused ones of the tree. */
export function quickCategoryIds(
  expenses: { categoryId: number; spentOn: string; isDeleted: boolean }[],
  visibleSubcategoryIds: number[],
  today: string,
): number[] {
  const cutoff = daysBefore(today, QUICK_CHIP_WINDOW_DAYS);
  const uses = new Map<number, number>();
  for (const expense of expenses) {
    if (!expense.isDeleted && expense.spentOn >= cutoff) uses.set(expense.categoryId, (uses.get(expense.categoryId) ?? 0) + 1);
  }
  const used = visibleSubcategoryIds.filter((id) => uses.has(id)).sort((a, b) => uses.get(b)! - uses.get(a)!);
  return [...used, ...visibleSubcategoryIds.filter((id) => !uses.has(id))].slice(0, QUICK_CHIP_COUNT);
}

export function changedFields(before: ExpenseValues, after: ExpenseValues) {
  const changed = EXPENSE_FIELDS.filter((field) => before[field] !== after[field]);
  if (!changed.length) return undefined;
  const pick = (values: ExpenseValues) => Object.fromEntries(changed.map((field) => [field, values[field]]));
  return { oldValues: pick(before), newValues: pick(after) };
}

export function madridDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date(iso));
}

export function daysBefore(date: string, days: number): string {
  return new Date(Date.parse(date) - days * MS_PER_DAY).toISOString().slice(0, 10);
}

const LOCALES: Record<Language, string> = { en: "en-GB", pl: "pl-PL" };

/** "1 724,00 €": pl-PL leaves four-digit amounts ungrouped unless told "always". */
export const formatCents = (cents: number, language: Language) =>
  new Intl.NumberFormat(LOCALES[language], { style: "currency", currency: "EUR", minimumFractionDigits: 2, useGrouping: "always" }).format(cents / 100);

/** "Inne", "Inne subskrypcje": the catch-all subcategories the monthly review goes through. */
export const isOtherCategory = (name: string) => name.toLocaleLowerCase("pl").startsWith("inne");
