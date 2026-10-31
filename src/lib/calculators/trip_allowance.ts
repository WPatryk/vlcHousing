import type { TripOvernightStay } from "@/db/schema";
import { buildActivePlan, effectiveNow, type ActivePlan, type ActivePlanInput } from "./trip_workspace";
import { computeSavedTrip, type TripSettings } from "./trip_settings";
import { localDate } from "./trip_planner_time";
import type { DayDepartureTime } from "./day_driving_allowance";
import type { TripPlan } from "./trip_planner_types";

const TRIP_TIME_ZONE = "Europe/Warsaw";

/** Before departure the plan starts at departure, as in the workspace; only a started trip must re-plan from the position. */
function isPositionIgnored(input: ActivePlanInput, active: ActivePlan): boolean {
  return input.position !== undefined && !active.isFromPosition && Date.parse(input.now ?? "") >= Date.parse(input.settings.departureAt ?? active.plan.derived.departureAt);
}

/** The live remaining route and the persisted whole-trip projection must both be safe to use. */
export function previewDrivingAllowance(input: ActivePlanInput & { previousDepartureAt: string }) {
  if (input.position && input.now) input = { ...input, now: effectiveNow(input.position, input.now) };
  const active = buildActivePlan(input);
  let isSavedPlanFeasible = true;
  try { computeSavedTrip(input.settings, input.stays.filter(stay => stay.status === "locked")); }
  catch { isSavedPlanFeasible = false; }
  const hasIgnoredPosition = isPositionIgnored(input, active);
  const hasStayDateChange = input.stays.some(stay => stay.status !== "cancelled")
    && localDate(Date.parse(input.previousDepartureAt), TRIP_TIME_ZONE) !== localDate(Date.parse(active.plan.derived.departureAt), TRIP_TIME_ZONE);
  return { active, canSave: active.plan.feasible && isSavedPlanFeasible && !hasIgnoredPosition && !hasStayDateChange };
}

/** Dates whose departure time the change adds, alters or clears. */
function changedDepartureDates(saved: TripSettings, draft: TripSettings): string[] {
  const key = (rule: DayDepartureTime): string => `${rule.date} ${rule.time}`;
  const before = saved.dayDepartureTimes ?? [];
  const after = draft.dayDepartureTimes ?? [];
  const removed = before.filter(rule => !after.some(kept => key(kept) === key(rule)));
  const added = after.filter(rule => !before.some(kept => key(kept) === key(rule)));
  return [...removed, ...added].map(rule => rule.date);
}

/** Only dates after today can change; a pinned departure already fixes the first date's start. */
function isDateRefused(settings: TripSettings, now: string, dates: string[]): boolean {
  const today = localDate(Date.parse(now), TRIP_TIME_ZONE);
  const pinnedDate = settings.pinnedAnchors.includes("departure") ? localDate(Date.parse(settings.departureAt!), TRIP_TIME_ZONE) : undefined;
  return dates.some(date => date <= today || date === pinnedDate);
}

/** Held or booked nights that fit the saved plan but not the proposal. */
function stayConflicts(stays: TripOvernightStay[], proposal: ActivePlan, saved: ActivePlan): TripOvernightStay[] {
  const unreachable = (plan: TripPlan): number[] => plan.warnings.filter(warning => warning.code === "LOCKED_STAY_UNREACHABLE").map(warning => warning.nightIndex!);
  const isNewlyUnreachable = (night: number): boolean => unreachable(proposal.plan).includes(night) && !unreachable(saved.plan).includes(night);
  const isHeldNewlyDropped = proposal.isHeldDropped && !saved.isHeldDropped;
  return stays.filter(stay => stay.status !== "cancelled" && (isNewlyUnreachable(stay.nightIndex) || (stay.status === "suggested" && isHeldNewlyDropped)));
}

/** A departure-time change is also a driving-allowance preview; it may not touch today, earlier dates or a held/booked night. */
export function previewDepartureException(input: ActivePlanInput & { previousDepartureAt: string; saved: TripSettings; now: string }) {
  if (input.position) input = { ...input, now: effectiveNow(input.position, input.now) };
  const preview = previewDrivingAllowance(input);
  const dates = changedDepartureDates(input.saved, input.settings);
  if (dates.length === 0) return { ...preview, conflicts: [], isDateRefused: false };
  const conflicts = stayConflicts(input.stays, preview.active, buildActivePlan({ ...input, settings: input.saved }));
  const isRefused = isDateRefused(input.settings, input.now, dates);
  return { ...preview, conflicts, isDateRefused: isRefused, canSave: preview.canSave && !isRefused && conflicts.length === 0 };
}
