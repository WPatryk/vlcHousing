import type { moneyBills } from "@/db/schema";
import { translations, type Language } from "@/lib/i18n/translations";
import { billDueDates } from "@/lib/money/bills";
import { addMonths, daysInMonth } from "@/lib/money/month_budget";

const MONTHS_BACK = 1;
const MONTHS_AHEAD = 13;
const ALARM_09_00_DAY_BEFORE = "-PT15H";

export interface CalendarEntry {
  uid: string;
  date: string;
  summary: string;
  alarmTrigger: string;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function shiftMonths(date: string, count: number): string {
  const month = addMonths(date.slice(0, 7), count);
  return `${month}-${String(Math.min(Number(date.slice(8)), daysInMonth(month))).padStart(2, "0")}`;
}

type FeedBill = Pick<typeof moneyBills.$inferSelect, "id" | "name" | "paidBy" | "frequency" | "dayOfMonth" | "month" | "startsOn" | "endsOn">;

export function billEntries(bills: FeedBill[], today: string, language: Language): CalendarEntry[] {
  const from = shiftMonths(today, -MONTHS_BACK);
  const until = shiftMonths(today, MONTHS_AHEAD);
  return bills.flatMap((bill) => {
    const who = bill.paidBy === "joint" ? translations[language].transitExpense.payerBoth : bill.paidBy;
    return billDueDates(bill, until)
      .filter((date) => date >= from)
      .map((date) => ({ uid: `bill-${bill.id}-${date}@casita`, date, summary: `[${who}] ${bill.name}`, alarmTrigger: ALARM_09_00_DAY_BEFORE }));
  });
}

export function generateIcsCalendar(entries: CalendarEntry[], now: string): string {
  const dtstamp = now.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Casita//Casita//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Casita",
    "X-WR-TIMEZONE:Europe/Madrid",
  ];
  for (const entry of entries) {
    const summary = escapeIcsText(entry.summary);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${entry.uid}`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${entry.date.replace(/-/g, "")}`,
      `SUMMARY:${summary}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${summary}`,
      `TRIGGER:${entry.alarmTrigger}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
