import { addMonths, daysInMonth } from "./month_budget";

export const BILL_FREQUENCIES = ["monthly", "yearly"] as const;
export const BILL_NAME_MAX_LENGTH = 60;
export const MAX_BILL_DAY = 31;
export const MONTHS_PER_YEAR = 12;

interface BillSchedule {
  frequency: (typeof BILL_FREQUENCIES)[number];
  dayOfMonth: number;
  month: number | null;
  startsOn: string;
  endsOn: string | null;
}

/** Due dates from the start date up to `until` and the end date; a day past the month's end falls on its last day. */
export function billDueDates(bill: BillSchedule, until: string): string[] {
  const last = bill.endsOn && bill.endsOn < until ? bill.endsOn : until;
  const dates: string[] = [];
  for (let month = bill.startsOn.slice(0, 7); `${month}-01` <= last; month = addMonths(month, 1)) {
    if (bill.frequency === "yearly" && Number(month.slice(5)) !== bill.month) continue;
    const date = `${month}-${String(Math.min(bill.dayOfMonth, daysInMonth(month))).padStart(2, "0")}`;
    if (date >= bill.startsOn && date <= last) dates.push(date);
  }
  return dates;
}

/** Due dates up to today whose month (year for yearly bills) has nothing recorded yet, deleted ones included, so a changed day never adds a period twice. */
export function pendingDueDates(bill: BillSchedule, recordedDates: string[], today: string): string[] {
  const period = (date: string) => date.slice(0, bill.frequency === "yearly" ? 4 : 7);
  const recorded = new Set(recordedDates.map(period));
  return billDueDates(bill, today).filter((date) => !recorded.has(period(date)));
}
