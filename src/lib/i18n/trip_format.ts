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
