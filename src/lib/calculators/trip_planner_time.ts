/**
 * Pure time-zone helpers for the Trip Planner (#41.2). Instants are epoch milliseconds; local dates are "YYYY-MM-DD".
 * Zones come from Intl, so DST edges (CEST ended 2026-10-25) stay correct without a clock read.
 */
import type { CountryCode } from "../routes/route_types";

export const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const MS_PER_DAY = 86_400_000;

const ZONE_BY_COUNTRY: Record<CountryCode, string> = {
  PL: "Europe/Warsaw", DE: "Europe/Berlin", CH: "Europe/Zurich", FR: "Europe/Paris", ES: "Europe/Madrid",
};

export function zoneOf(country: CountryCode): string {
  return ZONE_BY_COUNTRY[country];
}

function localParts(ms: number, zone: string): Record<string, number> {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit",
    day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms));
  return Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, Number(part.value)]));
}

/** Minutes the zone is ahead of UTC at this instant. */
function offsetMinutes(ms: number, zone: string): number {
  const p = localParts(ms, zone);
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / MS_PER_MINUTE;
}

const pad = (value: number): string => String(value).padStart(2, "0");

export function localDate(ms: number, zone: string): string {
  const p = localParts(ms, zone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** ISO 8601 with the zone's offset at that instant, e.g. "2026-11-06T15:00:00+01:00". */
export function formatInstant(ms: number, zone: string): string {
  const p = localParts(ms, zone);
  const offset = offsetMinutes(ms, zone);
  const sign = offset < 0 ? "-" : "+";
  const hh = pad(Math.floor(Math.abs(offset) / MINUTES_PER_HOUR));
  const mm = pad(Math.abs(offset) % MINUTES_PER_HOUR);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}${sign}${hh}:${mm}`;
}

/** The instant at which the zone's wall clock reads `date` `time` ("HH:mm"). */
export function localInstant(date: string, time: string, zone: string): number {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const first = wallAsUtc - offsetMinutes(wallAsUtc, zone) * MS_PER_MINUTE;
  return wallAsUtc - offsetMinutes(first, zone) * MS_PER_MINUTE;
}

export function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Whole calendar days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY);
}
