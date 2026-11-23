import { convertEurToPln } from "@/lib/calculators/currency_converter";

export const PERSONS = ["Patryk", "Marlena"] as const;
export type Person = (typeof PERSONS)[number];
export const TAX_FORMS = ["ryczalt", "skala"] as const;
export const INCOME_CURRENCIES = ["EUR", "PLN"] as const;
export const INCOME_SETUP_MISSING = "income-setup-missing";

export interface IncomeSetup {
  person: Person; validFrom: string; taxForm: (typeof TAX_FORMS)[number]; currency: (typeof INCOME_CURRENCIES)[number];
  ryczaltRatePercent: number | null; socialZusCents: number; healthCents: number;
}
export interface IncomeEntry { month: string; person: Person; grossCents: number; exchangeRate: number | null; costsCents: number; socialZusCents: number }

const SKALA_THRESHOLD_CENTS = 12_000_000;
const SKALA_LOW_RATE_PERCENT = 12;
const SKALA_HIGH_RATE_PERCENT = 32;
const SKALA_TAX_REDUCTION_CENTS = 360_000;
const SKALA_HEALTH_RATE_PERCENT = 9;
const CENTS_PER_PLN = 100;

const wholePln = (cents: number) => Math.round(cents / CENTS_PER_PLN) * CENTS_PER_PLN;
const percent = (cents: number, rate: number) => (cents * rate) / 100;

/** The latest setup row of that person valid from this month or earlier. */
export function setupForMonth(setups: IncomeSetup[], person: Person, month: string): IncomeSetup | undefined {
  return setups.reduce<IncomeSetup | undefined>((latest, setup) =>
    setup.person === person && setup.validFrom <= month && (!latest || setup.validFrom > latest.validFrom) ? setup : latest, undefined);
}

const grossPlnCents = (entry: IncomeEntry) =>
  entry.exchangeRate ? Math.round(convertEurToPln(entry.grossCents / CENTS_PER_PLN, entry.exchangeRate) * CENTS_PER_PLN) : entry.grossCents;

const skalaIncomeCents = (entry: IncomeEntry | undefined) => (entry ? grossPlnCents(entry) - entry.costsCents - entry.socialZusCents : 0);

function skalaYearTaxCents(incomeCents: number) {
  if (incomeCents <= SKALA_THRESHOLD_CENTS) return Math.max(0, percent(incomeCents, SKALA_LOW_RATE_PERCENT) - SKALA_TAX_REDUCTION_CENTS);
  return percent(SKALA_THRESHOLD_CENTS, SKALA_LOW_RATE_PERCENT) - SKALA_TAX_REDUCTION_CENTS + percent(incomeCents - SKALA_THRESHOLD_CENTS, SKALA_HIGH_RATE_PERCENT);
}

/** This month's advance: the tax on the income from January to this month, minus the advances of the months before. */
function skalaAdvanceCents(month: string, entries: IncomeEntry[]) {
  const [year, monthNumber] = month.split("-");
  let yearIncomeCents = 0;
  let paidCents = 0;
  let advanceCents = 0;
  for (let index = 1; index <= Number(monthNumber); index++) {
    const current = `${year}-${String(index).padStart(2, "0")}`;
    yearIncomeCents += skalaIncomeCents(entries.find((entry) => entry.month === current));
    advanceCents = Math.max(0, wholePln(skalaYearTaxCents(yearIncomeCents) - paidCents));
    paidCents += advanceCents;
  }
  return advanceCents;
}

function deductions(setup: IncomeSetup, entry: IncomeEntry, ownEntries: IncomeEntry[]) {
  if (setup.taxForm === "ryczalt") {
    const baseCents = Math.max(0, wholePln(grossPlnCents(entry) - setup.socialZusCents - setup.healthCents / 2));
    return { costsCents: 0, socialZusCents: setup.socialZusCents, healthCents: setup.healthCents, taxCents: wholePln(percent(baseCents, setup.ryczaltRatePercent ?? 0)) };
  }
  const healthCents = Math.max(setup.healthCents, Math.round(percent(skalaIncomeCents(entry), SKALA_HEALTH_RATE_PERCENT)));
  return { costsCents: entry.costsCents, socialZusCents: entry.socialZusCents, healthCents, taxCents: skalaAdvanceCents(entry.month, ownEntries) };
}

/** One person's setup, entry and, when both exist, gross PLN, deductions and net PLN for the month. */
export function monthIncome({ month, person, setups, entries }: { month: string; person: Person; setups: IncomeSetup[]; entries: IncomeEntry[] }) {
  const setup = setupForMonth(setups, person, month);
  const ownEntries = entries.filter((entry) => entry.person === person);
  const entry = ownEntries.find((candidate) => candidate.month === month);
  if (!setup || !entry) return { setup, entry };
  const grossCents = grossPlnCents(entry);
  const { costsCents, socialZusCents, healthCents, taxCents } = deductions(setup, entry, ownEntries);
  return {
    setup, entry,
    result: { grossPlnCents: grossCents, costsCents, socialZusCents, healthCents, taxCents, netCents: grossCents - costsCents - socialZusCents - healthCents - taxCents },
  };
}
