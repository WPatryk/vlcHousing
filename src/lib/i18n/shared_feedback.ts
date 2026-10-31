import type { Translations } from "./translations";

export function profileFieldErrors(errors: Record<string, unknown>, t: Translations): Record<string, string> {
  return Object.fromEntries(Object.keys(errors).map(field => [field,
    t.profileErrors[field as keyof typeof t.profileErrors] ?? t.shared.correctFields,
  ]));
}
