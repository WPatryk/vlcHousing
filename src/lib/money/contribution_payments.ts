import { PERSONS, type Person } from "./income";

const PAID_TOLERANCE_CENTS = 100;
export const CONTRIBUTION_PAYMENT_FIELDS = ["paidOn", "forMonth", "person", "amountCents", "note"] as const;

interface Paid { paidCents: number; leftCents?: number }

/**
 * What each person paid into the joint account for a month (deleted rows never count) and, with a target,
 * what is left: positive still to pay, negative overpaid, 0 when less than 1 € off.
 */
export function contributionPaid({ forMonth, payments, targetCents }: {
  forMonth: string; payments: { forMonth: string; person: Person; amountCents: number; isDeleted: boolean }[]; targetCents?: Record<Person, number>;
}): Record<Person, Paid> {
  const paid = (person: Person): Paid => {
    const paidCents = payments.filter((row) => !row.isDeleted && row.forMonth === forMonth && row.person === person).reduce((sum, row) => sum + row.amountCents, 0);
    if (!targetCents) return { paidCents };
    const leftCents = targetCents[person] - paidCents;
    return { paidCents, leftCents: Math.abs(leftCents) < PAID_TOLERANCE_CENTS ? 0 : leftCents };
  };
  return Object.fromEntries(PERSONS.map((person) => [person, paid(person)])) as Record<Person, Paid>;
}
