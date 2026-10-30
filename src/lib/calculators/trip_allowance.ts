import { buildActivePlan, effectiveNow, type ActivePlanInput } from "./trip_workspace";
import { computeSavedTrip } from "./trip_settings";
import { localDate } from "./trip_planner_time";

/** The live remaining route and the persisted whole-trip projection must both be safe to use. */
export function previewDrivingAllowance(input: ActivePlanInput & { previousDepartureAt: string }) {
  if (input.position && input.now) input = { ...input, now: effectiveNow(input.position, input.now) };
  const active = buildActivePlan(input);
  let isSavedPlanFeasible = true;
  try { computeSavedTrip(input.settings, input.stays.filter(stay => stay.status === "locked")); }
  catch { isSavedPlanFeasible = false; }
  const hasIgnoredPosition = input.position !== undefined && !active.isFromPosition;
  const hasStayDateChange = input.stays.some(stay => stay.status !== "cancelled")
    && localDate(Date.parse(input.previousDepartureAt), "Europe/Warsaw") !== localDate(Date.parse(active.plan.derived.departureAt), "Europe/Warsaw");
  return { active, canSave: active.plan.feasible && isSavedPlanFeasible && !hasIgnoredPosition && !hasStayDateChange };
}
