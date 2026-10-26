/**
 * Per-day warning rules for the Trip Planner (#41.2): load limits, seasonal equipment rules and darkness.
 * Compliance is never certified from unverified facts: an unverified rule, or equipment that is not known, yields
 * `SEASONAL_RULE_UNVERIFIED`, and only a rule that is at least `likely` with known, insufficient equipment is `UNMET`.
 */
import type { RouteDefinition, SeasonalRule } from "../routes/route_types";
import { parseInstant } from "./trip_planner_input";
import { localDate, MS_PER_MINUTE, zoneOf } from "./trip_planner_time";
import type { DaylightProvider, DrivingLimits, PlanWarning, PlanWarningCode, TripEquipment } from "./trip_planner_types";

export const MINUTE_TOLERANCE = 1e-6;

export interface WarningBlock {
  fromKm: number;
  toKm: number;
  startMs: number;
  endMs: number;
  /** Rounded wheel minutes. */
  driving: number;
}

export interface DayLoad {
  startKm: number;
  /** Exact wheel minutes for the day. */
  wheelMinutes: number;
  /** Leaving to check-in, minutes. */
  elapsedMinutes: number;
  blocks: WarningBlock[];
  /** Night index of a locked stay that ends this day; its failures are `LOCKED_STAY_UNREACHABLE`. */
  lockedNightIndex?: number;
  isLockBehind: boolean;
}

/** First and last moments (epoch ms) a stretch of road is actually driven; may straddle local midnight. */
export interface DrivenWindow {
  startMs: number;
  endMs: number;
}

/** Answers when the vehicle drives the given km range of the day being checked. */
export type WhenDriven = (range: { fromKm: number; toKm: number }) => DrivenWindow;

/** Wheel minutes allowed in one day when blocks stretch to the maximum. */
export function hardCapMinutes(limits: DrivingLimits): number {
  return Math.min(limits.maxDailyDrivingMinutes, limits.maxBlocksPerDay * limits.maxBlockMinutes);
}

export const exceeds = (minutes: number, cap: number): boolean => minutes > cap + MINUTE_TOLERANCE;

function capWarning(day: DayLoad, limits: DrivingLimits): PlanWarning[] {
  const isLocked = day.lockedNightIndex !== undefined;
  const hasFailed = exceeds(day.wheelMinutes, hardCapMinutes(limits)) || (isLocked && day.isLockBehind);
  if (!hasFailed) return [];
  return [isLocked ? { code: "LOCKED_STAY_UNREACHABLE", atKm: day.startKm, nightIndex: day.lockedNightIndex }
    : { code: "DAILY_CAP_EXCEEDED", atKm: day.startKm }];
}

export function loadWarnings(day: DayLoad, limits: DrivingLimits): PlanWarning[] {
  const warnings = capWarning(day, limits);
  const stretched = day.blocks.find(block => block.driving > limits.preferredBlockMinutes);
  if (stretched) warnings.push({ code: "BLOCK_STRETCHED", atKm: stretched.fromKm });
  if (day.elapsedMinutes > limits.dayElapsedWarnMinutes) warnings.push({ code: "DAY_TOO_LONG", atKm: day.startKm });
  return warnings;
}

function isMonthDayInside(monthDay: string, activeFrom: string, activeTo: string): boolean {
  return activeFrom <= activeTo ? monthDay >= activeFrom && monthDay <= activeTo : monthDay >= activeFrom || monthDay <= activeTo;
}

/** A dated rule is active when any moment of the drive falls on an active local date (in the rule's country) — not just the day's start. */
function isRuleActive(rule: SeasonalRule, window: DrivenWindow): boolean {
  if (rule.kind !== "dated_zone" || !rule.activeFrom || !rule.activeTo) return false;
  const zone = zoneOf(rule.country);
  const lastMs = Math.max(window.startMs, window.endMs - 1); // arriving exactly at local midnight is not driving on the new date
  return [window.startMs, lastMs].some(ms => isMonthDayInside(localDate(ms, zone).slice(5), rule.activeFrom as string, rule.activeTo as string));
}

function isSatisfied(rule: SeasonalRule, equipment: TripEquipment): boolean {
  return rule.satisfiedBy.some(means => (means === "3PMSF_TYRES" ? equipment.has3pmsf === "yes" : equipment.carriesSocksOrChains));
}

function classifyRule(rule: SeasonalRule, window: DrivenWindow, equipment?: TripEquipment): PlanWarningCode | undefined {
  if (rule.kind === "weather_triggered") return "WEATHER_TRIGGERED_RULE";
  if (!isRuleActive(rule, window)) return undefined;
  if (rule.confidence === "unverified" || !equipment) return "SEASONAL_RULE_UNVERIFIED";
  if (isSatisfied(rule, equipment)) return undefined;
  return equipment.has3pmsf === "unknown" ? "SEASONAL_RULE_UNVERIFIED" : "SEASONAL_RULE_UNMET";
}

/** One warning per rule per day, anchored where the rule's segment is first driven; each segment is judged by when it is driven. */
export function seasonalWarnings(route: RouteDefinition, nodeKms: number[], range: { fromKm: number; toKm: number }, whenDriven: WhenDriven, equipment?: TripEquipment): PlanWarning[] {
  if (range.toKm <= range.fromKm) return [];
  const found = new Map<string, PlanWarning>();
  route.segments.forEach((segment, index) => {
    if (nodeKms[index + 1] <= range.fromKm || nodeKms[index] >= range.toKm || segment.seasonalRules.length === 0) return;
    const driven = { fromKm: Math.max(range.fromKm, nodeKms[index]), toKm: Math.min(range.toKm, nodeKms[index + 1]) };
    const window = whenDriven(driven);
    for (const rule of segment.seasonalRules) {
      const code = classifyRule(rule, window, equipment);
      if (code && !found.has(rule.id)) found.set(rule.id, { code, ruleId: rule.id, atKm: driven.fromKm });
    }
  });
  return [...found.values()];
}

/** Provider output is untrusted: an unparseable instant rejects instead of silently reading as daylight. Sunrise is judged where the block starts, sunset where it ends. */
export function darknessWarnings(blocks: WarningBlock[], date: string | { start: string; end: string }, locate: (km: number) => { lat: number; lng: number }, daylight?: DaylightProvider): PlanWarning[] {
  if (!daylight) return [];
  return blocks.flatMap((block): PlanWarning[] => {
    const start = locate(block.fromKm);
    const end = locate(block.toKm);
    const sunrise = parseInstant(daylight(typeof date === "string" ? date : date.start, start.lat, start.lng).sunrise, "daylight sunrise");
    const sunset = parseInstant(daylight(typeof date === "string" ? date : date.end, end.lat, end.lng).sunset, "daylight sunset");
    const beforeSunrise = Math.ceil((sunrise - block.startMs) / MS_PER_MINUTE);
    const afterSunset = Math.ceil((block.endMs - sunset) / MS_PER_MINUTE);
    if (beforeSunrise <= 0 && afterSunset <= 0) return [];
    return [{ code: "AFTER_DARK", atKm: block.fromKm, ...(beforeSunrise > 0 ? { minutesBeforeSunrise: beforeSunrise } : {}),
      ...(afterSunset > 0 ? { minutesAfterSunset: afterSunset } : {}) }];
  });
}
