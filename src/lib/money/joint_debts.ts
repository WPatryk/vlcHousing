import type { Person } from "./income";

export const JOINT_DEBT_KINDS = ["purchase", "repayment"] as const;
export type JointDebtKind = (typeof JOINT_DEBT_KINDS)[number];
export const JOINT_DEBT_FIELDS = ["paidOn", "person", "amountCents", "note"] as const;

/** A personal purchase with the joint card adds to what that person owes the joint account; a repayment takes it off. */
export const jointDebtCents = ({ kind, amountCents }: { kind: JointDebtKind; amountCents: number }) => (kind === "purchase" ? amountCents : -amountCents);

/** What each person still owes the joint account in € cents; deleted rows never count. Never netted with the partner balance. */
export function jointOwed(rows: { kind: JointDebtKind; person: Person; amountCents: number; isDeleted: boolean }[]) {
  const owed: Record<Person, number> = { Patryk: 0, Marlena: 0 };
  for (const row of rows) if (!row.isDeleted) owed[row.person] += jointDebtCents(row);
  return owed;
}
