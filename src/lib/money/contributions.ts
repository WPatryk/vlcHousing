import { monthIncome, percent, PERSONS, type IncomeEntry, type IncomeSetup, type Person } from "./income";
import { addMonths } from "./month_budget";

export const SPLIT_BASES = ["average12", "lastMonth"] as const;
export type SplitBasis = (typeof SPLIT_BASES)[number];
export const DEFAULT_SPLIT_BASIS: SplitBasis = "average12";
export const WARSAW_RENT_TAX_RATE_PERCENT = 8.5;
export interface WarsawRent { validFrom: string; rentCents: number; adminFeeCents: number; taxRatePercent: number }
interface MonthNet { month: string; person: Person; netCents: number }

const AVERAGE_MONTHS = 12;
export const NO_SPLIT = "no-split";

/** Each person's share of the joint costs for a month, from net income of the months before it where both people have a net. */
export function incomeSplit({ month, basis, nets }: { month: string; basis: SplitBasis; nets: MonthNet[] }) {
  const first = addMonths(month, basis === "average12" ? -AVERAGE_MONTHS : -1);
  const inRange = nets.filter((row) => row.month >= first && row.month < month);
  const months = [...new Set(inRange.map((row) => row.month))]
    .filter((candidate) => PERSONS.every((person) => inRange.some((row) => row.month === candidate && row.person === person)));
  const total = (person: Person) => inRange.filter((row) => row.person === person && months.includes(row.month)).reduce((sum, row) => sum + row.netCents, 0);
  const [patrykTotal, marlenaTotal] = PERSONS.map(total);
  const [patryk, marlena] = [patrykTotal, marlenaTotal].map((cents) => Math.max(0, cents));
  if (patryk + marlena === 0) return undefined;
  return {
    monthCount: months.length,
    averageNetCents: { Patryk: Math.round(patrykTotal / months.length), Marlena: Math.round(marlenaTotal / months.length) },
    shares: { Patryk: patryk / (patryk + marlena), Marlena: marlena / (patryk + marlena) },
  };
}

/** The split of a month that is not closed, from the current income, tax setup and split basis. */
export function currentSplit({ month, basis, setups, entries }: { month: string; basis: SplitBasis; setups: IncomeSetup[]; entries: IncomeEntry[] }) {
  const nets = entries.flatMap(({ month: entryMonth, person }) => {
    const netCents = monthIncome({ month: entryMonth, person, setups, entries }).result?.netCents;
    return netCents === undefined ? [] : [{ month: entryMonth, person, netCents }];
  });
  return incomeSplit({ month, basis, nets });
}

/** Rent minus the building fee and the ryczałt tax on the rent, from the latest row valid that month; 0 before the first row. */
export function warsawNetRentCents(rows: WarsawRent[], month: string) {
  const row = rows.filter((candidate) => candidate.validFrom <= month).sort((a, b) => a.validFrom.localeCompare(b.validFrom)).at(-1);
  return row ? row.rentCents - row.adminFeeCents - Math.round(percent(row.rentCents, row.taxRatePercent)) : 0;
}

const netRentEurCents = (netRentPlnCents: number, rate: number) => Math.round(netRentPlnCents / rate);

/** What each person should pay into the joint account: the month's plan less the Warsaw net rent in €, by share. */
export function suggestedContributions({ planCents, netRentPlnCents, rate, shares }: { planCents: number; netRentPlnCents: number; rate: number; shares: Record<Person, number> }) {
  const rentEurCents = netRentEurCents(netRentPlnCents, rate);
  const neededCents = Math.max(0, planCents - rentEurCents);
  const contribution = (eurCents: number) => ({ eurCents, plnCents: Math.round(eurCents * rate) });
  const patrykCents = Math.round(neededCents * shares.Patryk);
  return { rentEurCents, neededCents, Patryk: contribution(patrykCents), Marlena: contribution(neededCents - patrykCents) };
}

/** What should reach the joint account for a month in €: the forwarded Warsaw net rent (never below 0) plus both suggested contributions (the closed month's shares or the current split; none without a split). */
export function monthPaidInCents({ month, closedShares, basis, setups, entries, planCents, warsawRent, rate }: {
  month: string; closedShares?: Record<Person, number>; basis: SplitBasis; setups: IncomeSetup[]; entries: IncomeEntry[]; planCents: number; warsawRent: WarsawRent[]; rate: number;
}) {
  const netRentPlnCents = warsawNetRentCents(warsawRent, month);
  const forwardedRentCents = Math.max(0, netRentEurCents(netRentPlnCents, rate));
  const shares = closedShares ?? currentSplit({ month, basis, setups, entries })?.shares;
  if (!shares) return forwardedRentCents;
  const suggestion = suggestedContributions({ planCents, netRentPlnCents, rate, shares });
  return suggestion.Patryk.eurCents + suggestion.Marlena.eurCents + forwardedRentCents;
}
