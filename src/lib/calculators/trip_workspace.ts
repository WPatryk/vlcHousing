/**
 * Pure glue between the saved trip (settings, overnight stays, check-ins) and the Road Trip workspace (#41.6b).
 * Held stops are suggested overnight rows kept as planning constraints; they are never bookings and never locked.
 */
import type { TripOvernightStay } from "@/db/schema";
import { composeRoute, kmFromStart } from "../routes/route_catalog";
import type { RouteDefinition } from "../routes/route_types";
import { AHEAD_THRESHOLD_MINUTES, hasBrokenLimit, hasHardLimit, suggestReplans, type ReplanOption } from "./trip_replan";
import type { TransitCheckpoint } from "./transit_execution";
import { planTrip } from "./trip_planner";
import type { DaylightProvider, LockedStay, TripAnchors, TripPlan, TripPosition } from "./trip_planner_types";
import { tripSettingsSchema, type TripSettings } from "./trip_settings";

const BANNER_OPTION_LIMIT = 3;
const INSTANT_KEYS = new Set(["departureAt", "arrivalAt"]);
const ANCHOR_KEYS = ["departureAt", "arrivalAt", "days"] as const;
const PINNED_ANCHOR_FOR_KEY = { departureAt: "departure", arrivalAt: "arrival", days: "days" } as const;

export type SlackKind = "on_track" | "behind" | "ahead";
export type ApplicationMode = "needs_unlock" | "not_applicable" | "needs_confirmation" | "one_tap";
export type StayLockState = "locked" | "held" | "suggested";
type StayRow = Pick<TripOvernightStay, "nightIndex" | "nodeId" | "status">;

export interface TripSetup {
  settings: TripSettings;
  heldStays: LockedStay[];
}

export interface StayTransition {
  isSettingsChanged: boolean;
  upserts: LockedStay[];
  cancelNights: number[];
  isNoOp: boolean;
}

export interface ActivePlanInput {
  settings: TripSettings;
  stays: TripOvernightStay[];
  position?: TripPosition;
  /** ISO instant with an offset; the position is only used once the trip has started. */
  now?: string;
  daylight?: DaylightProvider;
  vehicleHeightM?: number;
}

export interface ActivePlan {
  plan: TripPlan;
  route: RouteDefinition;
  isFromPosition: boolean;
  isHeldDropped: boolean;
}

export function classifySlack(slackMinutes: number): { kind: SlackKind; minutes: number } {
  if (slackMinutes < 0) return { kind: "behind", minutes: -slackMinutes };
  return { kind: slackMinutes > AHEAD_THRESHOLD_MINUTES ? "ahead" : "on_track", minutes: slackMinutes };
}

/** Consumer feasibility gate: an unlock veto is unconditional, and hard limits or a late arrival are advisory only. */
export function classifyApplication(option: ReplanOption): ApplicationMode {
  if (option.requiresUnlock) return "needs_unlock";
  if (hasHardLimit(option) || option.summary.slackMinutes < 0) return "not_applicable";
  return option.movesPinnedArrival ? "needs_confirmation" : "one_tap";
}

export function optionTarget(option: ReplanOption): TripSetup {
  return { settings: option.settings, heldStays: option.suggestedStays };
}

function sameValue(key: string, first: unknown, second: unknown): boolean {
  return INSTANT_KEYS.has(key) ? Date.parse(String(first)) === Date.parse(String(second)) : JSON.stringify(first) === JSON.stringify(second);
}

/** Anchors that neither side pins are derived values and do not count as a change. */
function isSettingsChange(current: TripSettings, target: TripSettings): boolean {
  const ignored = new Set<string>(ANCHOR_KEYS.filter(key => !current.pinnedAnchors.includes(PINNED_ANCHOR_FOR_KEY[key]) && !target.pinnedAnchors.includes(PINNED_ANCHOR_FOR_KEY[key])));
  return Object.keys(tripSettingsSchema.shape).some(key =>
    !ignored.has(key) && !sameValue(key, current[key as keyof TripSettings], target[key as keyof TripSettings]));
}

/** What to persist to move from `current` to `target`; the same function drives both apply and undo. */
export function planTransition(current: TripSetup, target: TripSetup): StayTransition {
  const upserts = target.heldStays.filter(wanted => !current.heldStays.some(held => held.nightIndex === wanted.nightIndex && held.nodeId === wanted.nodeId));
  const cancelNights = current.heldStays.filter(held => !target.heldStays.some(wanted => wanted.nightIndex === held.nightIndex)).map(held => held.nightIndex);
  const isSettingsChanged = isSettingsChange(current.settings, target.settings);
  return { isSettingsChanged, upserts, cancelNights, isNoOp: !isSettingsChanged && upserts.length === 0 && cancelNights.length === 0 };
}

export function selectBannerOptions(options: ReplanOption[], current: TripSetup): ReplanOption[] {
  return options.filter(option => !planTransition(current, optionTarget(option)).isNoOp).slice(0, BANNER_OPTION_LIMIT);
}

const toLockedStay = (stay: StayRow): LockedStay => ({ nightIndex: stay.nightIndex, nodeId: stay.nodeId });

export function planningStays(stays: StayRow[]): { locked: LockedStay[]; held: LockedStay[] } {
  return {
    locked: stays.filter(stay => stay.status === "locked").map(toLockedStay),
    held: stays.filter(stay => stay.status === "suggested").map(toLockedStay),
  };
}

export function findStayLockState(stays: StayRow[], nightIndex: number, nodeId: string): StayLockState {
  const stay = stays.find(row => row.nightIndex === nightIndex && row.nodeId === nodeId);
  if (stay?.status === "locked") return "locked";
  return stay?.status === "suggested" ? "held" : "suggested";
}

function pinnedAnchors(settings: TripSettings): TripAnchors {
  return Object.fromEntries(settings.pinnedAnchors.map(pin => [pin === "days" ? pin : `${pin}At`, pin === "days" ? settings.days : settings[`${pin}At`]]));
}

function planSettings(input: ActivePlanInput, route: RouteDefinition, anchors: TripAnchors, lockedStays: LockedStay[], position?: TripPosition): TripPlan {
  const { settings } = input;
  return planTrip({ route, anchors, limits: settings, lockedStays, position, daylight: input.daylight, vehicleHeightM: input.vehicleHeightM,
    equipment: { has3pmsf: settings.equipment3pmsf, carriesSocksOrChains: settings.carriesSocksOrChains } });
}

function planWithHeld(input: ActivePlanInput, route: RouteDefinition, locked: LockedStay[], held: LockedStay[]) {
  const anchors = pinnedAnchors(input.settings);
  if (held.length === 0) return { plan: planSettings(input, route, anchors, locked), isHeldDropped: false };
  try {
    const plan = planSettings(input, route, anchors, [...locked, ...held]);
    if (plan.feasible && !plan.warnings.some(warning => warning.code === "LOCKED_STAY_UNREACHABLE")) return { plan, isHeldDropped: false };
  } catch {
    // A held stop that no longer fits the trip is released from the plan instead of failing it.
  }
  return { plan: planSettings(input, route, anchors, locked), isHeldDropped: true };
}

/** A partner's phone clock can run behind a check-in made on another phone; the engine rejects a clock before the check-in. */
export function effectiveNow(position: TripPosition, now: string): string {
  return Date.parse(now) < Date.parse(position.at) ? position.at : now;
}

function planFromPosition(input: ActivePlanInput, route: RouteDefinition, base: TripPlan, stays: LockedStay[]): TripPlan | undefined {
  const { position, now, settings } = input;
  if (!position || !now || Date.parse(now) < Date.parse(base.derived.departureAt)) return undefined;
  const anchors: TripAnchors = { departureAt: base.derived.departureAt, days: base.derived.days,
    ...(settings.pinnedAnchors.includes("arrival") ? { arrivalAt: settings.arrivalAt } : {}) };
  try { return planSettings(input, route, anchors, stays, { kmFromStart: position.kmFromStart, at: effectiveNow(position, now) }); }
  catch { return undefined; }
}

/** The plan the household follows: saved pins and stays, re-planned from the latest check-in once the trip has started. */
export function buildActivePlan(input: ActivePlanInput): ActivePlan {
  const route = composeRoute(input.settings.activeRouteId, input.settings.entryLeg);
  const { locked, held } = planningStays(input.stays);
  const base = planWithHeld(input, route, locked, held);
  const stays = base.isHeldDropped ? locked : [...locked, ...held];
  const replanned = planFromPosition(input, route, base.plan, stays);
  return { plan: replanned ?? base.plan, route, isFromPosition: replanned !== undefined, isHeldDropped: base.isHeldDropped };
}

/** The emergency sheet prints booked hotels only; suggested or held nights have no hotel to list. */
export function toEmergencyCheckpoints(route: RouteDefinition, stays: TripOvernightStay[]): TransitCheckpoint[] {
  return stays.filter(stay => stay.status === "locked").flatMap(stay => {
    const node = route.nodes.find(candidate => candidate.id === stay.nodeId);
    if (!node) return [];
    return [{ id: `night-${stay.nightIndex}`, day: stay.nightIndex, location: node.name, country: node.country, distanceKm: Math.round(kmFromStart(route, node.id)),
      plannedDriveTime: "", status: "pending" as const, hotelName: stay.hotelName ?? undefined, hotelAddress: stay.address ?? undefined, parkingNotes: stay.notes ?? undefined }];
  });
}

export interface BannerInput {
  settings: TripSettings;
  stays: TripOvernightStay[];
  active: ActivePlan;
  position?: TripPosition;
  now?: string;
  daylight?: DaylightProvider;
  vehicleHeightM?: number;
}

/** Options appear only when the plan being followed (held stops included) is behind, over a limit, or well ahead. */
export function findBanner(input: BannerInput): { options: ReplanOption[]; isAhead: boolean } {
  const { settings, stays, active, position, now } = input;
  const none = { options: [], isAhead: false };
  if (!active.isFromPosition || !position || !now) return none;
  const isBroken = hasBrokenLimit(active.plan, settings);
  const slack = classifySlack(active.plan.slackMinutes);
  if (!isBroken && slack.kind === "on_track") return none;
  const { locked, held } = planningStays(stays);
  try {
    const options = suggestReplans({ route: active.route, settings, position, now: effectiveNow(position, now), lockedStays: locked, daylight: input.daylight, vehicleHeightM: input.vehicleHeightM });
    return { options: selectBannerOptions(options, { settings, heldStays: held }), isAhead: !isBroken && slack.kind === "ahead" };
  } catch {
    return none;
  }
}
