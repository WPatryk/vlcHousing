/**
 * Pure re-plan candidates (#41.6a). Nothing is applied here. Arrival changes require confirmation;
 * requiresUnlock candidates must never be applied. Suggested stays are planning constraints, not bookings.
 * Daylight `forbid` schedules wait for sunrise without moving pins or bookings (D12).
 */
import { kmFromStart } from "../routes/route_catalog";
import type { RouteDefinition } from "../routes/route_types";
import { calculateRouteCosts } from "./route_costs";
import { isClearanceTooLow, planTrip } from "./trip_planner";
import { parseInstant, TripPlanError } from "./trip_planner_input";
import { daysBetween, formatInstant, localDate, localInstant, MS_PER_MINUTE, shiftDate, zoneOf } from "./trip_planner_time";
import type { DaylightProvider, LockedStay, PlanWarning, TripAnchors, TripPlan, TripPosition } from "./trip_planner_types";
import { hardCapMinutes } from "./trip_planner_warnings";
import { tripSettingsSchema, type TripSettings } from "./trip_settings";

const MINUTES_PER_HOUR = 60;
const EARLIEST_START = "05:30";
const EARLY_START_GAIN_MINUTES = 90;
export const AHEAD_THRESHOLD_MINUTES = 90;
const DEFAULT_CONSUMPTION_L_PER_100_KM = 8.5;
const HARD_WARNINGS = new Set<PlanWarning["code"]>(["DAILY_CAP_EXCEEDED", "LOCKED_STAY_UNREACHABLE", "NO_OVERNIGHT_FITS_HEIGHT"]);

export type ReplanKind = "extend_today" | "start_earlier_tomorrow" | "add_night" | "shift_arrival" | "change_unlocked_stay" | "finish_earlier" | "longer_break";
export interface SuggestReplansInput {
  route: RouteDefinition;
  settings: TripSettings;
  position: TripPosition;
  /** ISO instant with an offset; the last known km is held until this instant. */
  now: string;
  lockedStays: LockedStay[];
  daylight?: DaylightProvider;
  /** Vehicle height with the roof box; candidate stays with a known lower garage (plus margin) are skipped. */
  vehicleHeightM?: number;
}
export interface ReplanOption {
  id: string;
  kind: ReplanKind;
  plan: TripPlan;
  summary: { days: number; arrivalAt: string; slackMinutes: number; warnings: PlanWarning[] };
  settings: TripSettings;
  suggestedStays: LockedStay[];
  /** Hotel-only difference; unchanged route fuel/tolls cancel, including unknown French tolls. */
  costDeltaEur: number;
  movesPinnedArrival: boolean;
  requiresUnlock: boolean;
}
interface Context {
  input: SuggestReplansInput;
  settings: TripSettings;
  departureAt: string;
  arrivalAt: string;
  position: TripPosition;
  firstNightIndex: number;
  drivenTodayMinutes: number;
  baseline: TripPlan;
}

function selectedAnchors(settings: TripSettings): TripAnchors {
  return {
    ...(settings.pinnedAnchors.includes("departure") ? { departureAt: settings.departureAt } : {}),
    ...(settings.pinnedAnchors.includes("arrival") ? { arrivalAt: settings.arrivalAt } : {}),
    ...(settings.pinnedAnchors.includes("days") ? { days: settings.days } : {}),
  };
}

/** Wheel time inferred from catalog distance and configured pace; no receipt or clock is read. */
function wheelMinutes(input: SuggestReplansInput, fromKm: number, toKm: number): number {
  let km = 0;
  return input.route.segments.reduce((sum, segment) => {
    const start = km;
    km += segment.roadKm;
    const distance = Math.max(0, Math.min(toKm, km) - Math.max(fromKm, start));
    return sum + distance / Math.min(input.settings.paceKmh, segment.speedLimitKmh, input.settings.speedCapKmh ?? Infinity) * MINUTES_PER_HOUR;
  }, 0);
}

function contextFor(input: SuggestReplansInput): Context {
  const settings = tripSettingsSchema.parse(input.settings);
  const nowMs = parseInstant(input.now, "now");
  if (nowMs < parseInstant(input.position.at, "position.at")) throw new TripPlanError("INVALID_INPUT", "now cannot precede the check-in");
  const original = planTrip({ route: input.route, anchors: selectedAnchors(settings), limits: settings, lockedStays: input.lockedStays, vehicleHeightM: input.vehicleHeightM });
  const zone = zoneOf(input.route.nodes[0].country);
  const firstDate = localDate(nowMs, zone);
  const departureAt = original.derived.departureAt;
  const arrivalAt = settings.pinnedAnchors.includes("arrival") ? settings.arrivalAt! : original.derived.arrivalAt;
  const day = original.days.find(item => item.date === firstDate);
  const drivenTodayMinutes = wheelMinutes(input, day?.startKm ?? input.position.kmFromStart, input.position.kmFromStart);
  const ctx: Context = { input, settings: { ...settings, days: original.derived.days, departureAt, arrivalAt }, departureAt, arrivalAt,
    position: { ...input.position, at: input.now },
    firstNightIndex: daysBetween(localDate(Date.parse(departureAt), zone), firstDate) + 1,
    drivenTodayMinutes, baseline: original };
  ctx.baseline = runPlan(ctx, ctx.settings, []);
  return ctx;
}

function runPlan(ctx: Context, settings: TripSettings, suggestedStays: LockedStay[], { hasArrivalPin = true } = {}): TripPlan {
  const locks = [...ctx.input.lockedStays, ...suggestedStays];
  const plan = planTrip({ route: ctx.input.route, anchors: { departureAt: ctx.departureAt, days: settings.days,
    ...(hasArrivalPin ? { arrivalAt: settings.arrivalAt } : {}) }, limits: settings,
    position: ctx.position, lockedStays: locks, daylight: ctx.input.daylight, vehicleHeightM: ctx.input.vehicleHeightM,
    equipment: { has3pmsf: settings.equipment3pmsf, carriesSocksOrChains: settings.carriesSocksOrChains } });
  plan.days.forEach(day => {
    day.lockedStay = ctx.input.lockedStays.some(stay => stay.nodeId === day.overnightNodeId && stay.nightIndex ===
      daysBetween(localDate(Date.parse(ctx.departureAt), zoneOf(ctx.input.route.nodes[0].country)), day.date) + 1);
  });
  const today = plan.days[0];
  const checkinDate = localDate(Date.parse(ctx.position.at), zoneOf(ctx.input.route.nodes[0].country));
  if (today && today.date === checkinDate && wheelMinutes(ctx.input, today.startKm, today.endKm) + ctx.drivenTodayMinutes > hardCapMinutes(settings)) {
    const warning: PlanWarning = { code: "DAILY_CAP_EXCEEDED", atKm: today.startKm };
    today.warnings.push(warning);
    plan.warnings.push(warning);
    plan.feasible = false;
  }
  return plan;
}

const arrivalOf = (plan: TripPlan): string => plan.days.at(-1)?.endAt ?? plan.derived.arrivalAt;

function hotelCost(ctx: Context, plan: TripPlan): number {
  return calculateRouteCosts({ route: ctx.input.route, plan, vehicle: { consumptionLPer100Km: DEFAULT_CONSUMPTION_L_PER_100_KM },
    hotelNightRateEur: ctx.settings.hotelNightRateEur, fxPlnEur: 1 }).hotels.totalEur;
}

function requiresUnlock(ctx: Context, plan: TripPlan): boolean {
  const originZone = zoneOf(ctx.input.route.nodes[0].country);
  const departureDate = localDate(Date.parse(ctx.departureAt), originZone);
  return ctx.input.lockedStays.filter(stay => stay.nightIndex >= ctx.firstNightIndex).some(stay =>
    !plan.days.some(day => day.date === shiftDate(departureDate, stay.nightIndex - 1) && day.overnightNodeId === stay.nodeId && day.lockedStay))
    || plan.warnings.some(warning => warning.code === "LOCKED_STAY_UNREACHABLE" &&
      ctx.input.lockedStays.some(stay => stay.nightIndex === warning.nightIndex));
}

function optionFor(ctx: Context, kind: ReplanKind, settings: TripSettings, suggestedStays: LockedStay[] = []): ReplanOption {
  const plan = runPlan(ctx, settings, suggestedStays);
  const arrivalAt = arrivalOf(plan);
  return { id: `${kind}:${suggestedStays.map(stay => `${stay.nightIndex}-${stay.nodeId}`).join(",")}:${settings.arrivalAt}`,
    kind, plan, settings, suggestedStays,
    summary: { days: plan.derived.days, arrivalAt, slackMinutes: plan.slackMinutes, warnings: plan.warnings },
    costDeltaEur: hotelCost(ctx, plan) - hotelCost(ctx, ctx.baseline),
    movesPinnedArrival: ctx.input.settings.pinnedAnchors.includes("arrival") && Date.parse(settings.arrivalAt!) !== Date.parse(ctx.arrivalAt),
    requiresUnlock: requiresUnlock(ctx, plan) };
}

/** Changing only an unlocked waypoint can stretch today's blocks without changing any later day's limits. */
function stayOptions(ctx: Context): ReplanOption[] {
  const options: ReplanOption[] = [];
  for (const [index, day] of ctx.baseline.days.entries()) {
    if (!day.overnightNodeId || day.lockedStay) continue;
    const nightIndex = daysBetween(localDate(Date.parse(ctx.departureAt), zoneOf(ctx.input.route.nodes[0].country)), day.date) + 1;
    const candidates = ctx.input.route.nodes.filter(node => node.kind === "overnight_candidate" && node.id !== day.overnightNodeId && !isClearanceTooLow(node, ctx.input.vehicleHeightM));
    for (const node of candidates) {
      const km = kmFromStart(ctx.input.route, node.id);
      if (km <= day.startKm || km >= ctx.baseline.days[index + 1].endKm) continue;
      const suggested = [{ nightIndex, nodeId: node.id }];
      const option = optionFor(ctx, "change_unlocked_stay", ctx.settings, suggested);
      if (option.plan.warnings.some(warning => warning.code === "LOCKED_STAY_UNREACHABLE" && warning.nightIndex === nightIndex)) continue;
      options.push(option);
      if (canExtendToday(ctx, { index, km, startKm: day.startKm, endKm: day.endKm })) {
        options.push({ ...option, kind: "extend_today", id: option.id.replace("change_unlocked_stay", "extend_today") });
      }
    }
  }
  return options;
}

function canExtendToday(ctx: Context, stop: { index: number; km: number; startKm: number; endKm: number }): boolean {
  return stop.index === 0 && stop.km > stop.endKm &&
    wheelMinutes(ctx.input, stop.startKm, stop.km) + ctx.drivenTodayMinutes <= hardCapMinutes(ctx.settings);
}

function laterArrivalOptions(ctx: Context): ReplanOption[] {
  const zone = zoneOf(ctx.input.route.nodes.at(-1)!.country);
  const arrivalMs = Date.parse(ctx.arrivalAt);
  const nextDate = shiftDate(localDate(arrivalMs, zone), 1);
  const localTime = formatInstant(arrivalMs, zone).slice(11, 16);
  const added = optionFor(ctx, "add_night", { ...ctx.settings, days: ctx.settings.days! + 1,
    arrivalAt: formatInstant(localInstant(nextDate, localTime, zone), zone) });
  const free = runPlan(ctx, ctx.settings, [], { hasArrivalPin: false });
  const shiftedArrival = arrivalOf(free);
  const options = [added];
  if (Date.parse(shiftedArrival) > arrivalMs && free.derived.days === ctx.settings.days) {
    options.push(optionFor(ctx, "shift_arrival", { ...ctx.settings, arrivalAt: shiftedArrival }));
  }
  return options;
}

function earlierStartOption(ctx: Context): ReplanOption | undefined {
  if (ctx.baseline.days.length < 2) return undefined;
  const tomorrow = ctx.baseline.days[1];
  const zone = zoneOf(ctx.input.route.nodes.find(node => node.id === ctx.baseline.days[0].overnightNodeId)!.country);
  const floor = localInstant(tomorrow.date, EARLIEST_START, zone);
  const start = Math.max(floor, Date.parse(tomorrow.startAt) - EARLY_START_GAIN_MINUTES * MS_PER_MINUTE);
  const earliestStartLocalTime = formatInstant(start, zone).slice(11, 16);
  if (earliestStartLocalTime >= ctx.settings.earliestStartLocalTime) return undefined;
  return optionFor(ctx, "start_earlier_tomorrow", { ...ctx.settings, earliestStartLocalTime });
}

function aheadOptions(ctx: Context): ReplanOption[] {
  const finish = optionFor(ctx, "finish_earlier", { ...ctx.settings, arrivalAt: arrivalOf(ctx.baseline) });
  const breakMinutes = Math.floor(ctx.baseline.slackMinutes / Math.max(1, ctx.baseline.days.length));
  const longerBreak = optionFor(ctx, "longer_break", { ...ctx.settings, mainBreakMinutes: ctx.settings.mainBreakMinutes + breakMinutes });
  return [finish, longerBreak];
}

export const hasHardLimit = (option: Pick<ReplanOption, "plan" | "settings">): boolean => option.plan.warnings.some(warning => HARD_WARNINGS.has(warning.code)) ||
  (option.settings.darkness === "forbid" && option.plan.warnings.some(warning => warning.code === "AFTER_DARK"));

/** A hard limit, or a soft limit the engine also treats as a reason to propose changes. */
export const hasBrokenLimit = (plan: TripPlan, settings: TripSettings): boolean => hasHardLimit({ plan, settings }) ||
  plan.warnings.some(warning => warning.code === "DAY_TOO_LONG" || warning.code === "BLOCK_STRETCHED");

function rank(ctx: Context, first: ReplanOption, second: ReplanOption): number {
  const pinChange = (option: ReplanOption): number => Math.abs(Date.parse(option.settings.arrivalAt!) - Date.parse(ctx.arrivalAt));
  return Number(hasHardLimit(first)) - Number(hasHardLimit(second)) || first.plan.warnings.length - second.plan.warnings.length ||
    pinChange(first) - pinChange(second) || first.costDeltaEur - second.costDeltaEur || first.id.localeCompare(second.id, "en");
}

/** Re-run from the last known km at `now`, then return ranked proposals without mutating any input. */
export function suggestReplans(input: SuggestReplansInput): ReplanOption[] {
  const ctx = contextFor(input);
  if (ctx.baseline.days.length === 0) return [];
  const isBroken = hasBrokenLimit(ctx.baseline, ctx.settings);
  if (!isBroken && ctx.baseline.slackMinutes > AHEAD_THRESHOLD_MINUTES) return aheadOptions(ctx).sort((a, b) => rank(ctx, a, b));
  if (ctx.baseline.slackMinutes >= 0 && !isBroken) return [];
  const options = [...stayOptions(ctx), ...laterArrivalOptions(ctx), earlierStartOption(ctx)];
  return options.filter((option): option is ReplanOption => option !== undefined).sort((a, b) => rank(ctx, a, b));
}
