import { currentSplit, type SplitBasis } from "./contributions";
import type { IncomeCurrency, IncomeEntry, IncomeSetup, Person } from "./income";

/** What one partner owes the other, in cents of its own currency. */
export interface Debt { owedBy: Person; cents: number; currency: IncomeCurrency }
type Shares = Record<Person, number>;
interface PersonalExpense { spentOn: string; paidBy: "joint" | Person; amountCents: number; isDeleted: boolean }

export const otherPerson = (person: Person): Person => (person === "Patryk" ? "Marlena" : "Patryk");

/** The split a month settles at: frozen shares when it is closed, else the live split; undefined while there is none. */
export function monthSplit({ month, closed, basis, setups, entries }: {
  month: string; closed: { month: string; shares: Shares }[]; basis: SplitBasis; setups: IncomeSetup[]; entries: IncomeEntry[];
}) {
  const frozen = closed.find((row) => row.month === month);
  if (frozen) return { shares: frozen.shares, isClosed: true };
  const live = currentSplit({ month, basis, setups, entries });
  return live && { shares: live.shares, isClosed: false };
}

const FLOAT_NOISE_DIGITS = 6;

/** Each personal expense makes the other partner owe their share of it, in whole cents; cents stay undefined while its month has no split. */
export function expenseDebts<E extends PersonalExpense>(expenses: E[], splitOf: (month: string) => { shares: Shares } | undefined) {
  const splits = new Map<string, Shares | undefined>();
  const sharesOf = (month: string) => {
    if (!splits.has(month)) splits.set(month, splitOf(month)?.shares);
    return splits.get(month);
  };
  return expenses.flatMap((expense) => {
    if (expense.isDeleted || expense.paidBy === "joint") return [];
    const owedBy = otherPerson(expense.paidBy);
    const shares = sharesOf(expense.spentOn.slice(0, 7));
    return [{ expense, owedBy, currency: "EUR" as const, cents: shares && Math.round(Number((expense.amountCents * shares[owedBy]).toFixed(FLOAT_NOISE_DIGITS))) }];
  });
}

/** A payback lowers the payer's debt in the currency sent, so it counts as a debt of the partner who received it. */
export function paybackDebts<P extends { paidBy: Person; amountCents: number; currency: IncomeCurrency; isDeleted: boolean }>(paybacks: P[]) {
  return paybacks.filter((payback) => !payback.isDeleted)
    .map((payback) => ({ payback, owedBy: otherPerson(payback.paidBy), cents: payback.amountCents, currency: payback.currency }));
}

/** The balance per currency; positive when Marlena owes Patryk. Debts still waiting for a split do not count. */
export function settleBalance(debts: (Omit<Debt, "cents"> & { cents?: number })[]) {
  const balance: Record<IncomeCurrency, number> = { EUR: 0, PLN: 0 };
  for (const { owedBy, cents = 0, currency } of debts) balance[currency] += owedBy === "Marlena" ? cents : -cents;
  return balance;
}

/** The whole balance in € and in zł at one rate, and who owes it, decided in grosze (undefined when settled). */
export function settleTotal(balance: Record<IncomeCurrency, number>, rate: number) {
  const eurCents = balance.EUR + Math.round(balance.PLN / rate);
  const plnCents = Math.round(balance.EUR * rate) + balance.PLN;
  const owedBy: Person | undefined = plnCents > 0 ? "Marlena" : plnCents < 0 ? "Patryk" : undefined;
  return { owedBy, eurCents: owedBy ? Math.abs(eurCents) : 0, plnCents: Math.abs(plnCents) };
}
