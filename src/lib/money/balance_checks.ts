import { jointDebtCents, type JointDebtKind } from "./joint_debts";

export interface BalanceCheck { id: number; checkedOn: string; balanceCents: number; paidInCents: number }
interface SpentRow { spentOn: string; amountCents: number; paidBy: string; isDeleted: boolean }
interface JointDebtRow { kind: JointDebtKind; paidOn: string; amountCents: number; isDeleted: boolean }

/** Checks oldest first; each after the first gets the balance expected from the one before it and the difference from what was typed. */
export function balanceCheckRows<T extends BalanceCheck>(checks: T[], expenses: SpentRow[], jointDebts: JointDebtRow[] = []) {
  const sorted = [...checks].sort((a, b) => a.checkedOn.localeCompare(b.checkedOn) || a.id - b.id);
  const moneyOut = [
    ...expenses.filter((expense) => expense.paidBy === "joint" && !expense.isDeleted).map((row) => ({ on: row.spentOn, cents: row.amountCents })),
    ...jointDebts.filter((row) => !row.isDeleted).map((row) => ({ on: row.paidOn, cents: jointDebtCents(row) })),
  ];
  return sorted.map((check, index) => {
    const previous = sorted[index - 1];
    if (!previous) return check;
    const spentCents = moneyOut.filter(({ on }) => on > previous.checkedOn && on <= check.checkedOn).reduce((sum, row) => sum + row.cents, 0);
    const expectedCents = previous.balanceCents + check.paidInCents - spentCents;
    return { ...check, expectedCents, differenceCents: check.balanceCents - expectedCents };
  });
}

/** Suggested contributions of the months whose 1st day is after the previous check and on or before the new one. */
export function paidInPrefillCents(previousOn: string, checkedOn: string, suggestions: { month: string; cents: number }[]) {
  return suggestions.filter(({ month }) => `${month}-01` > previousOn && `${month}-01` <= checkedOn).reduce((sum, row) => sum + row.cents, 0);
}
