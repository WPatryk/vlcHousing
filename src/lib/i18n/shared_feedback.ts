import { tripWriteError } from "@/components/transit/TripWriteFeedback";
import type { Translations } from "./translations";

export const FIELD_ERRORS_SAVE_REFUSAL = "fields";

function saveRefusal(error: unknown, t: Translations): string {
  if (String(error) === FIELD_ERRORS_SAVE_REFUSAL) return t.shared.correctFields;
  return tripWriteError(error, t.shared.saveFailed);
}

export function profileFieldErrors(errors: Record<string, unknown>, t: Translations): Record<string, string> {
  return Object.fromEntries(Object.entries(errors).map(([field, error]) => [field,
    field === "_save" ? saveRefusal(error, t) : t.profileErrors[field as keyof typeof t.profileErrors] ?? t.shared.correctFields,
  ]));
}
