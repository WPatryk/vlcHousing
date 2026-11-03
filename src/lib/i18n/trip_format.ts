import type { Language } from "./translations";

const MINUTES_PER_HOUR = 60;
const CLOCK_START = 11;
const CLOCK_END = 16;
const MINUTE_PRECISION_END = 16;
const LOCALES: Record<Language, string> = { en: "en-GB", pl: "pl-PL" };

export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);
}

export function formatDuration(minutes: number, copy: { durationHoursMinutes: string; durationMinutes: string }): string {
  const whole = Math.round(minutes);
  if (whole < MINUTES_PER_HOUR) return fillTemplate(copy.durationMinutes, { minutes: whole });
  return fillTemplate(copy.durationHoursMinutes, { hours: Math.floor(whole / MINUTES_PER_HOUR), minutes: whole % MINUTES_PER_HOUR });
}

/** Planner instants carry the local offset of the place they describe, so the clock is read from the text. */
export function formatClock(instant: string): string {
  return instant.slice(CLOCK_START, CLOCK_END);
}

export function formatWallClock(instant: string, language: Language): string {
  const wall = new Date(`${instant.slice(0, MINUTE_PRECISION_END)}:00Z`);
  const date = new Intl.DateTimeFormat(LOCALES[language], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(wall);
  return `${date}, ${formatClock(instant)}`;
}

/** A trip calendar date (YYYY-MM-DD) shown in the selected language without moving it to another day. */
export function formatTripDate(date: string, language: Language, { isWithYear = false }: { isWithYear?: boolean } = {}): string {
  const parts: Intl.DateTimeFormatOptions = isWithYear ? { day: "numeric", month: "short", year: "numeric" } : { weekday: "short", day: "numeric", month: "short" };
  return new Intl.DateTimeFormat(LOCALES[language], { ...parts, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

export function formatMoney(amount: number, language: Language, { currency = "EUR", isSigned = false, fractionDigits }: { currency?: "EUR" | "PLN"; isSigned?: boolean; fractionDigits?: number } = {}): string {
  return new Intl.NumberFormat(LOCALES[language], { style: "currency", currency, signDisplay: isSigned ? "exceptZero" : "auto", minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(amount);
}

export function formatKg(kg: number, language: Language): string {
  return `${new Intl.NumberFormat(LOCALES[language], { maximumFractionDigits: 1 }).format(kg)} kg`;
}
