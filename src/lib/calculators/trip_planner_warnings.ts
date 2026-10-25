/**
 * Per-day warning rules for the Trip Planner (#41.2): load limits, seasonal equipment rules and darkness.
 * Compliance is never certified from unverified facts: an unverified rule, or equipment that is not known, yields
 * `SEASONAL_RULE_UNVERIFIED`, and only a rule that is at least `likely` with known, insufficient equipment is `UNMET`.
 */
import type { RouteDefinition, SeasonalRule } from "../routes/route_types";
import { parseInstant } from "./trip_planner_input";
import type { DaylightProvider, DrivingLimits, PlanWarning, PlanWarningCode, TripEquipment } from "./trip_planner_types";

export const MINUTE_TOLERANCE = 1e-6;

export interface WarningBlock {
  fromKm: number;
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
  lockBehind: boolean;
}

/** Wheel minutes allowed in one day when blocks stretch to the maximum. */
export function hardCapMinutes(limits: DrivingLimits): number {
  return Math.min(limits.maxDailyDrivingMinutes, limits.maxBlocksPerDay * limits.maxBlockMinutes);
}

export const exceeds = (minutes: number, cap: number): boolean => minutes > cap + MINUTE_TOLERANCE;

function capWarning(day: DayLoad, limits: DrivingLimits): PlanWarning[] {
  const locked = day.lockedNightIndex !== undefined;
  const failed = exceeds(day.wheelMinutes, hardCapMinutes(limits)) || (locked && day.lockBehind);
  if (!failed) return [];
  return [locked ? { code: "LOCKED_STAY_UNREACHABLE", atKm: day.startKm, nightIndex: day.lockedNightIndex }
    : { code: "DAILY_CAP_EXCEEDED", atKm: day.startKm }];
}

export function loadWarnings(day: DayLoad, limits: DrivingLimits): PlanWarning[] {
  const warnings = capWarning(day, limits);
  const stretched = day.blocks.find(block => block.driving > limits.preferredBlockMinutes);
  if (stretched) warnings.push({ code: "BLOCK_STRETCHED", atKm: stretched.fromKm });
  if (day.elapsedMinutes > limits.dayElapsedWarnMinutes) warnings.push({ code: "DAY_TOO_LONG", atKm: day.startKm });
  return warnings;
}

function isRuleActive(rule: SeasonalRule, date: string): boolean {
  if (rule.kind !== "dated_zone" || !rule.activeFrom || !rule.activeTo) return false;
  const monthDay = date.slice(5);
  return rule.activeFrom <= rule.activeTo
    ? monthDay >= rule.activeFrom && monthDay <= rule.activeTo
    : monthDay >= rule.activeFrom || monthDay <= rule.activeTo;
}

function isSatisfied(rule: SeasonalRule, equipment: TripEquipment): boolean {
  return rule.satisfiedBy.some(means => (means === "3PMSF_TYRES" ? equipment.has3pmsf === "yes" : equipment.carriesSocksOrChains));
}

function classifyRule(rule: SeasonalRule, date: string, equipment?: TripEquipment): PlanWarningCode | undefined {
  if (rule.kind === "weather_triggered") return "WEATHER_TRIGGERED_RULE";
  if (!isRuleActive(rule, date)) return undefined;
  if (rule.confidence === "unverified" || !equipment) return "SEASONAL_RULE_UNVERIFIED";
  if (isSatisfied(rule, equipment)) return undefined;
  return equipment.has3pmsf === "unknown" ? "SEASONAL_RULE_UNVERIFIED" : "SEASONAL_RULE_UNMET";
}

/** One warning per rule per day, anchored where the rule's segment is first driven. */
export function seasonalWarnings(route: RouteDefinition, nodeKms: number[], range: { fromKm: number; toKm: number }, date: string, equipment?: TripEquipment): PlanWarning[] {
  const found = new Map<string, PlanWarning>();
  route.segments.forEach((segment, index) => {
    if (nodeKms[index + 1] <= range.fromKm || nodeKms[index] >= range.toKm) return;
    for (const rule of segment.seasonalRules) {
      const code = classifyRule(rule, date, equipment);
      if (code && !found.has(rule.id)) found.set(rule.id, { code, ruleId: rule.id, atKm: Math.max(range.fromKm, nodeKms[index]) });
    }
  });
  return [...found.values()];
}

/** Provider output is untrusted: an unparseable instant rejects instead of silently reading as daylight. */
export function darknessWarnings(blocks: WarningBlock[], date: string, locate: (km: number) => { lat: number; lng: number }, daylight?: DaylightProvider): PlanWarning[] {
  if (!daylight) return [];
  return blocks.filter(block => {
    const { lat, lng } = locate(block.fromKm);
    const sun = daylight(date, lat, lng);
    return block.startMs < parseInstant(sun.sunrise, "daylight sunrise") || block.endMs > parseInstant(sun.sunset, "daylight sunset");
  }).map(block => ({ code: "AFTER_DARK", atKm: block.fromKm }));
}
