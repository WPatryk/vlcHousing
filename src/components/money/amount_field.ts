import type React from "react";
import { fillTemplate } from "@/lib/i18n/trip_format";
import { isAmountDraft, MAX_EXPENSE_CENTS } from "@/lib/money/expense_rules";
import { MAX_EXCHANGE_RATE, MIN_EXCHANGE_RATE } from "@/lib/money/income";

const RATE_PATTERN = /^\d+([.,]\d{1,4})?$/;

/** The rate typed in an exchange rate field; sets the field's refusal when it is outside MIN_EXCHANGE_RATE–MAX_EXCHANGE_RATE or has more than 4 decimals. */
export const exchangeRateInput = (input: HTMLInputElement, invalid: string) => {
  const rate = Number(input.value.trim().replace(",", "."));
  input.setCustomValidity(RATE_PATTERN.test(input.value.trim()) && rate >= MIN_EXCHANGE_RATE && rate <= MAX_EXCHANGE_RATE ? "" : invalid);
  return rate;
};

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
