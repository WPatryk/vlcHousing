import type { moneyBills, todos } from "@/db/schema";
import { translations, type Language } from "@/lib/i18n/translations";
import { billDueDates } from "@/lib/money/bills";
import { shiftMonths } from "@/lib/money/month_budget";
import { repeatDates } from "@/lib/todos";

const MONTHS_BACK = 1;
const MONTHS_AHEAD = 13;
const ALARM_09_00_DAY_BEFORE = "-PT15H";
const ALARM_09_00_SAME_DAY = "PT9H";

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

type FeedBill = Pick<typeof moneyBills.$inferSelect, "id" | "name" | "paidBy" | "frequency" | "dayOfMonth" | "month" | "startsOn" | "endsOn">;

const feedWindow = (today: string) => ({ from: shiftMonths(today, -MONTHS_BACK), until: shiftMonths(today, MONTHS_AHEAD) });
const bothLabel = (language: Language) => translations[language].transitExpense.payerBoth;

export function billEntries(bills: FeedBill[], today: string, language: Language): CalendarEntry[] {
  const { from, until } = feedWindow(today);
  return bills.flatMap((bill) => {
    const who = bill.paidBy === "joint" ? bothLabel(language) : bill.paidBy;
    return billDueDates(bill, until)
      .filter((date) => date >= from)
      .map((date) => ({ uid: `bill-${bill.id}-${date}@casita`, date, summary: `[${who}] ${bill.name}`, alarmTrigger: ALARM_09_00_DAY_BEFORE }));
  });
}

type FeedTodo = Pick<typeof todos.$inferSelect, "id" | "title" | "assignedTo" | "dueOn" | "repeat" | "repeatAnchorOn" | "doneAt">;

export function todoEntries(list: FeedTodo[], today: string, language: Language): CalendarEntry[] {
  const { from, until } = feedWindow(today);
  return list.flatMap(({ id, title, assignedTo, dueOn, repeat, repeatAnchorOn, doneAt }) => {
    if (!dueOn || doneAt) return [];
    const who = assignedTo === "Both" ? bothLabel(language) : assignedTo;
    const dates = repeat && repeatAnchorOn ? repeatDates({ dueOn, repeat, repeatAnchorOn }, from, until) : [dueOn].filter((date) => date >= from && date <= until);
    return dates.map((date) => ({ uid: `todo-${id}-${date}@casita`, date, summary: `[${who}] ${title}`, alarmTrigger: ALARM_09_00_SAME_DAY }));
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
