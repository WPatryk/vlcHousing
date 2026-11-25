export const THING_PRIORITIES = ["high", "medium", "low"] as const;
export const THING_LINK_MAX_LENGTH = 2_000;
export const EXPENSE_NOT_FOUND = "EXPENSE_NOT_FOUND";

export function openThingsTotalCents(things: { priceCents: number; boughtExpenseId: number | null }[]) {
  return things.reduce((total, thing) => total + (thing.boughtExpenseId === null ? thing.priceCents : 0), 0);
}

/** One request id per thing, so a retry or the other partner's sheet returns the expense already saved for it. */
export const thingRequestId = (thingId: number) => `${thingId.toString(16).padStart(8, "0")}-0000-4000-8000-000000000000`;
