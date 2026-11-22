import type { Language } from "./translations";

const LOCALES: Record<Language, string> = { en: "en-GB", pl: "pl-PL" };

export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);
}

/** A trip calendar date (YYYY-MM-DD) shown in the selected language without moving it to another day. */
export function formatTripDate(date: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

export function formatMoney(amount: number, language: Language, { currency = "EUR", isSigned = false, fractionDigits }: { currency?: "EUR" | "PLN"; isSigned?: boolean; fractionDigits?: number } = {}): string {
  return new Intl.NumberFormat(LOCALES[language], { style: "currency", currency, signDisplay: isSigned ? "exceptZero" : "auto", minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(amount);
}

export function formatKg(kg: number, language: Language): string {
  return `${new Intl.NumberFormat(LOCALES[language], { maximumFractionDigits: 1 }).format(kg)} kg`;
}
