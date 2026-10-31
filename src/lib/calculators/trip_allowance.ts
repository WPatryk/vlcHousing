import { buildActivePlan, effectiveNow, type ActivePlan, type ActivePlanInput } from "./trip_workspace";
import { computeSavedTrip } from "./trip_settings";
import { localDate } from "./trip_planner_time";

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
    && localDate(Date.parse(input.previousDepartureAt), "Europe/Warsaw") !== localDate(Date.parse(active.plan.derived.departureAt), "Europe/Warsaw");
  return { active, canSave: active.plan.feasible && isSavedPlanFeasible && !hasIgnoredPosition && !hasStayDateChange };
}
