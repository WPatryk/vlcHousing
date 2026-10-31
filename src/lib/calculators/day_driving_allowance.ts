import { z } from "zod";
import type { DrivingLimits } from "./trip_planner_types";

const MAX_DRIVING_MINUTES_PER_DAY = 1440;

export const dayDrivingAllowanceSchema = z.object({
  date: z.iso.date(), scope: z.enum(["today", "remaining"]), minutes: z.number().int().positive().max(MAX_DRIVING_MINUTES_PER_DAY),
}).strict();
export type DayDrivingAllowance = z.infer<typeof dayDrivingAllowanceSchema>;

export const dayDepartureTimeSchema = z.object({ date: z.iso.date(), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) }).strict();
export type DayDepartureTime = z.infer<typeof dayDepartureTimeSchema>;

/** A dated exception wins over the latest future default; earlier dates keep their own rules. */
export function drivingAllowanceForDate(limits: DrivingLimits, date: string): number {
  const rules = limits.dayDrivingAllowances ?? [];
  const today = rules.findLast(rule => rule.scope === "today" && rule.date === date);
  const remaining = rules.filter(rule => rule.scope === "remaining" && rule.date <= date)
    .sort((first, second) => first.date.localeCompare(second.date)).at(-1);
  return today?.minutes ?? remaining?.minutes ?? limits.maxDailyDrivingMinutes;
}

export function setDrivingAllowance(rules: DayDrivingAllowance[] | null | undefined, rule: DayDrivingAllowance): DayDrivingAllowance[] {
  return [...(rules ?? []).filter(saved => !(saved.date === rule.date && (saved.scope === rule.scope || rule.scope === "remaining"))), rule];
}

/** The local start time for a trip date: its departure exception, else the normal earliest start. */
export function departureTimeForDate(limits: DrivingLimits, date: string): string {
  return limits.dayDepartureTimes?.find(rule => rule.date === date)?.time ?? limits.earliestStartLocalTime;
}

/** An empty time clears the date's exception; other dates are kept. */
export function setDepartureTime(rules: DayDepartureTime[] | null | undefined, date: string, time: string): DayDepartureTime[] {
  const kept = (rules ?? []).filter(rule => rule.date !== date);
  return time ? [...kept, { date, time }] : kept;
}
