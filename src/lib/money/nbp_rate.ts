import { z } from "zod";
import { daysBefore } from "./expense_rules";
import { addMonths } from "./month_budget";

export interface NbpRate { rate: number; date: string }

const LOOKBACK_DAYS = 10;
const CACHE_SECONDS = 3600;
const TIMEOUT_MS = 3000;
const DAYS_FROM_NEXT_MONTH_TO_PREFILL_DAY = 2;
const ratesSchema = z.object({ rates: z.array(z.object({ effectiveDate: z.string(), mid: z.number().positive() })) });

/** The day whose NBP rate pre-fills an EUR income: the day before the month's last day, but never after today. */
export function incomeRateDate(month: string, today: string) {
  const dayBeforeLast = daysBefore(`${addMonths(month, 1)}-01`, DAYS_FROM_NEXT_MONTH_TO_PREFILL_DAY);
  return dayBeforeLast < today ? dayBeforeLast : today;
}

const isE2eRun = () => Boolean(process.env.E2E_DATABASE_PATH) && process.env.NODE_ENV !== "production";

/** The NBP table A EUR mid rate last published on or before the date; undefined when NBP cannot give one. */
export async function nbpRate(date: string): Promise<NbpRate | undefined> {
  if (isE2eRun() && process.env.E2E_NBP_RATE) return { rate: Number(process.env.E2E_NBP_RATE), date };
  try {
    const url = `https://api.nbp.pl/api/exchangerates/rates/a/eur/${daysBefore(date, LOOKBACK_DAYS)}/${date}/?format=json`;
    const response = await fetch(url, { next: { revalidate: CACHE_SECONDS }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) return undefined;
    const last = ratesSchema.parse(await response.json()).rates.filter((row) => row.effectiveDate <= date).at(-1);
    return last && { rate: last.mid, date: last.effectiveDate };
  } catch {
    return undefined;
  }
}
