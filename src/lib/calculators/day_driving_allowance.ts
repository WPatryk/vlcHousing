import { z } from "zod";
import type { DrivingLimits } from "./trip_planner_types";

const MAX_DRIVING_MINUTES_PER_DAY = 1440;

export const dayDrivingAllowanceSchema = z.object({
  date: z.iso.date(), scope: z.enum(["today", "remaining"]), minutes: z.number().int().positive().max(MAX_DRIVING_MINUTES_PER_DAY),
}).strict();
export type DayDrivingAllowance = z.infer<typeof dayDrivingAllowanceSchema>;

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
