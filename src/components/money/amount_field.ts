import type React from "react";
import { fillTemplate } from "@/lib/i18n/trip_format";
import { isAmountDraft, MAX_EXPENSE_CENTS } from "@/lib/money/expense_rules";

/** The message a required amount field shows: empty or 0, or over the limit (in the field's currency); "" when it is fine. */
export function amountValidity(amountCents: number | undefined, text: { amountInvalid: string; amountTooLarge: string }, formatMax: (cents: number) => string) {
  if (!amountCents) return text.amountInvalid;
  if (amountCents > MAX_EXPENSE_CENTS) return fillTemplate(text.amountTooLarge, { max: formatMax(MAX_EXPENSE_CENTS) });
  return "";
}

/** onChange of an amount field: ignores a keystroke that cannot become an amount, and clears the last refusal. */
export const onAmountChange = (setText: (text: string) => void) => (event: React.ChangeEvent<HTMLInputElement>) => {
  if (!isAmountDraft(event.target.value)) return;
  setText(event.target.value);
  event.target.setCustomValidity("");
};
