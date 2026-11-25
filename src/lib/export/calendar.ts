import { calendarEntries, type CalendarItem, type CalendarSources, type Reminder } from "@/lib/calendar";
import { translations, type Language } from "@/lib/i18n/translations";
import { shiftMonths } from "@/lib/money/month_budget";

const MONTHS_BACK = 1;
const MONTHS_AHEAD = 13;
const MAX_LINE_OCTETS = 75;
const ALARM_09_00_DAY_BEFORE = "-PT15H";
const ALARM_09_00_SAME_DAY = "PT9H";
const ALARM_09_00_WEEK_BEFORE = "-P6DT15H";
const ALL_DAY_EVENT_ALARMS: Record<Reminder, string | null> = { none: null, "1h": ALARM_09_00_SAME_DAY, "1d": ALARM_09_00_DAY_BEFORE, "7d": ALARM_09_00_WEEK_BEFORE };
const TIMED_EVENT_ALARMS: Record<Reminder, string | null> = { none: null, "1h": "-PT1H", "1d": "-P1D", "7d": "-P7D" };
const MADRID_TIME_ZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Madrid",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

export interface CalendarEntry {
  uid: string;
  date: string;
  time: string | null;
  summary: string;
  alarmTrigger: string | null;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function alarmTrigger({ kind, time, reminder }: CalendarItem): string | null {
  if (kind === "bill") return ALARM_09_00_DAY_BEFORE;
  if (kind === "todo") return ALARM_09_00_SAME_DAY;
  return (time ? TIMED_EVENT_ALARMS : ALL_DAY_EVENT_ALARMS)[reminder ?? "none"];
}

/** Calendar entries from one month back to thirteen months ahead, each named with who it is for. */
export function feedEntries(sources: CalendarSources, today: string, language: Language): CalendarEntry[] {
  const both = translations[language].common.both;
  return calendarEntries(sources, shiftMonths(today, -MONTHS_BACK), shiftMonths(today, MONTHS_AHEAD)).map((item) => ({
    uid: `${item.kind}-${item.id}-${item.date}@casita`,
    date: item.date,
    time: item.time,
    summary: `[${item.who === "Both" ? both : item.who}] ${item.title}`,
    alarmTrigger: alarmTrigger(item),
  }));
}

const icsDate = (date: string) => date.replace(/-/g, "");

/** A whole day, or one hour from the start time in Madrid time. */
function eventTimes({ date, time }: CalendarEntry): string[] {
  if (!time) return [`DTSTART;VALUE=DATE:${icsDate(date)}`];
  return [`DTSTART;TZID=Europe/Madrid:${icsDate(date)}T${time.replace(":", "")}00`, "DURATION:PT1H"];
}

/** Splits a line longer than 75 bytes into continuation lines that start with a space, never inside a letter. */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts = [""];
  let octets = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (octets + size > MAX_LINE_OCTETS) {
      parts.push("");
      octets = " ".length;
    }
    parts[parts.length - 1] += character;
    octets += size;
  }
  return parts.join("\r\n ");
}

export function generateIcsCalendar(entries: CalendarEntry[], now: string): string {
  const dtstamp = now.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Casita//Casita//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:Casita",
    "X-WR-TIMEZONE:Europe/Madrid",
    ...(entries.some((entry) => entry.time) ? MADRID_TIME_ZONE : []),
  ];
  for (const entry of entries) {
    const summary = escapeIcsText(entry.summary);
    lines.push("BEGIN:VEVENT", `UID:${entry.uid}`, `DTSTAMP:${dtstamp}`, ...eventTimes(entry), `SUMMARY:${summary}`);
    if (entry.alarmTrigger) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${summary}`, `TRIGGER:${entry.alarmTrigger}`, "END:VALARM");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
