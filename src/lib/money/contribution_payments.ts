import { PERSONS, RATE_SCALE, type Person } from "./income";

const PAID_TOLERANCE_CENTS = 100;
export const PAYMENT_KINDS = ["contribution", "warsawRent"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];
export const CONTRIBUTION_PAYMENT_FIELDS = ["paidOn", "forMonth", "kind", "person", "amountPlnCents", "exchangeRate", "amountCents", "note"] as const;

/** € cents of a zł transfer at a rate (zł per €), rounded to the cent, in whole numbers like the income engine. */
export const eurCentsFromPln = (plnCents: number, rate: number) => Math.round((plnCents * RATE_SCALE) / Math.round(rate * RATE_SCALE));

interface Paid { paidCents: number; leftCents?: number }

/**
 * What each person paid into the joint account for a month (deleted rows and forwarded Warsaw rent never count) and, with a target,
 * what is left: positive still to pay, negative overpaid, 0 when less than 1 € off.
 */
export function contributionPaid({ forMonth, payments, targetCents }: {
  forMonth: string; payments: { forMonth: string; kind: PaymentKind; person: Person; amountCents: number; isDeleted: boolean }[]; targetCents?: Record<Person, number>;
}): Record<Person, Paid> {
  const paid = (person: Person): Paid => {
    const paidCents = payments.filter((row) => !row.isDeleted && row.kind === "contribution" && row.forMonth === forMonth && row.person === person).reduce((sum, row) => sum + row.amountCents, 0);
    if (!targetCents) return { paidCents };
    const leftCents = targetCents[person] - paidCents;
    return { paidCents, leftCents: Math.abs(leftCents) < PAID_TOLERANCE_CENTS ? 0 : leftCents };
  };
  return Object.fromEntries(PERSONS.map((person) => [person, paid(person)])) as Record<Person, Paid>;
}

/**
 * Warsaw rent forwarded for a month in zł cents (deleted rows never count) and, when some rent is expected, what is left:
 * positive still missing, negative forwarded over, 0 when less than 1 zł off.
 */
export function rentForwarded({ forMonth, payments, expectedPlnCents }: {
  forMonth: string; payments: { forMonth: string; kind: PaymentKind; amountPlnCents: number | null; isDeleted: boolean }[]; expectedPlnCents: number;
}): { forwardedPlnCents: number; leftPlnCents?: number } {
  const forwardedPlnCents = payments.filter((row) => !row.isDeleted && row.kind === "warsawRent" && row.forMonth === forMonth).reduce((sum, row) => sum + (row.amountPlnCents ?? 0), 0);
  if (expectedPlnCents <= 0) return { forwardedPlnCents };
  const leftPlnCents = expectedPlnCents - forwardedPlnCents;
  return { forwardedPlnCents, leftPlnCents: Math.abs(leftPlnCents) < PAID_TOLERANCE_CENTS ? 0 : leftPlnCents };
}
