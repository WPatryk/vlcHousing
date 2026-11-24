export interface BalanceCheck { id: number; checkedOn: string; balanceCents: number; paidInCents: number }
interface SpentRow { spentOn: string; amountCents: number; paidBy: string; isDeleted: boolean }

/** Checks oldest first; each after the first gets the balance expected from the one before it and the difference from what was typed. */
export function balanceCheckRows<T extends BalanceCheck>(checks: T[], expenses: SpentRow[]) {
  const sorted = [...checks].sort((a, b) => a.checkedOn.localeCompare(b.checkedOn) || a.id - b.id);
  const joint = expenses.filter((expense) => expense.paidBy === "joint" && !expense.isDeleted);
  return sorted.map((check, index) => {
    const previous = sorted[index - 1];
    if (!previous) return check;
    const spentCents = joint.filter(({ spentOn }) => spentOn > previous.checkedOn && spentOn <= check.checkedOn).reduce((sum, row) => sum + row.amountCents, 0);
    const expectedCents = previous.balanceCents + check.paidInCents - spentCents;
    return { ...check, expectedCents, differenceCents: check.balanceCents - expectedCents };
  });
}

/** Suggested contributions of the months whose 1st day is after the previous check and on or before the new one. */
export function paidInPrefillCents(previousOn: string, checkedOn: string, suggestions: { month: string; cents: number }[]) {
  return suggestions.filter(({ month }) => `${month}-01` > previousOn && `${month}-01` <= checkedOn).reduce((sum, row) => sum + row.cents, 0);
}
