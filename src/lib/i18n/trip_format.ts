import type { Language } from "./translations";

const LOCALES: Record<Language, string> = { en: "en-GB", pl: "pl-PL" };

export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, () => String(value)), template);
}

/** A trip calendar date (YYYY-MM-DD) shown in the selected language without moving it to another day. */
export function formatTripDate(date: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/** "1 724,00 €" needs isAlwaysGrouped: pl-PL leaves four-digit amounts ungrouped by default. */
export function formatMoney(amount: number, language: Language, { currency = "EUR", isSigned = false, fractionDigits, isAlwaysGrouped = false }: { currency?: "EUR" | "PLN"; isSigned?: boolean; fractionDigits?: number; isAlwaysGrouped?: boolean } = {}): string {
  return new Intl.NumberFormat(LOCALES[language], {
    style: "currency", currency, signDisplay: isSigned ? "exceptZero" : "auto", minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits,
    useGrouping: isAlwaysGrouped ? "always" : "auto",
  }).format(amount);
}

export function formatAmountInput(amount: number, language: Language): string {
  return new Intl.NumberFormat(LOCALES[language], { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }).format(amount);
}

export function formatShortDate(date: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

export function formatWeekday(date: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { weekday: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/** "środa, 25 listopada" / "Wednesday 25 November". */
export function formatLongDate(date: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

export function formatShortDateTime(iso: string, language: Language): string {
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALES[language], { ...options, timeZone: "Europe/Madrid" }).format(new Date(iso));
  return `${part({ day: "2-digit", month: "2-digit" })} ${part({ hour: "2-digit", minute: "2-digit" })}`;
}

export function formatMonthName(month: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}

export function formatKg(kg: number, language: Language): string {
  return `${new Intl.NumberFormat(LOCALES[language], { maximumFractionDigits: 1 }).format(kg)} kg`;
}
