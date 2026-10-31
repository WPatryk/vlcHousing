import { tripWriteError } from "@/components/transit/TripWriteFeedback";
import { ARRIVAL_BEFORE_DEPARTURE_ERROR, OUTSIDE_PLANNER_YEARS_ERROR } from "@/lib/calculators/trip_planner_input";
import { TRIP_NOT_FEASIBLE_ERROR } from "@/lib/calculators/trip_settings";
import type { Translations } from "./translations";

export const FIELD_ERRORS_SAVE_REFUSAL = "fields";

function saveRefusal(error: unknown, t: Translations): string {
  const message = String(error);
  if (message === FIELD_ERRORS_SAVE_REFUSAL) return t.shared.correctFields;
  if (message === ARRIVAL_BEFORE_DEPARTURE_ERROR) return t.profileErrors.arrivalAfterDeparture;
  if (message.startsWith(`${TRIP_NOT_FEASIBLE_ERROR}:`)) return t.profileErrors.infeasibleTrip;
  if (message.endsWith(` ${OUTSIDE_PLANNER_YEARS_ERROR}`)) return t.profileErrors.arrivalRange;
  return tripWriteError(error, t.shared.saveFailed);
}

export function profileFieldErrors(errors: Record<string, unknown>, t: Translations): Record<string, string> {
  return Object.fromEntries(Object.entries(errors).map(([field, error]) => [field,
    field === "_save" ? saveRefusal(error, t) : t.profileErrors[field as keyof typeof t.profileErrors] ?? t.shared.correctFields,
  ]));
}
