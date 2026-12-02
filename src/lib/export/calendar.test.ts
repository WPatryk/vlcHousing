import { describe, expect, it } from "vitest";
import type { CalendarSources } from "@/lib/calendar";
import type { Language } from "@/lib/i18n/translations";
import { feedEntries, generateIcsCalendar } from "./calendar";

const TODAY = "2026-11-24";
const NOW = "2026-11-24T08:00:00.000Z";
const NOTHING_ELSE: CalendarSources = { bills: [], todos: [], events: [], ideas: [], papers: [], petSteps: [], flightOn: "2030-01-01" };
const billEntries = (bills: CalendarSources["bills"], today: string, language: Language) => feedEntries({ ...NOTHING_ELSE, bills }, today, language);
const todoEntries = (todos: CalendarSources["todos"], today: string, language: Language) => feedEntries({ ...NOTHING_ELSE, todos }, today, language);
const bill = (overrides: Partial<Parameters<typeof billEntries>[0][number]>) => ({
  id: 1, name: "Internet", paidBy: "joint" as const, frequency: "monthly" as const, dayOfMonth: 5, month: null, startsOn: "2026-01-01", endsOn: null, amountCents: 4599, ...overrides,
});
const dates = (ics: string) => [...ics.matchAll(/DTSTART;VALUE=DATE:(\d{8})/g)].map((match) => match[1]);

describe("billEntries", () => {
  it("lists due dates from one month back to thirteen months ahead, both ends included", () => {
    const ics = generateIcsCalendar(billEntries([bill({ dayOfMonth: 24 })], TODAY, "pl"), NOW);

    expect(dates(ics)[0]).toBe("20261024");
    expect(dates(ics).at(-1)).toBe("20271224");
    expect(dates(ics)).toHaveLength(15);
  });

  it("respects the start and end dates and yearly bills", () => {
    const ics = generateIcsCalendar(billEntries([
      bill({ id: 1, dayOfMonth: 15, startsOn: "2026-12-15", endsOn: "2027-02-10" }),
      bill({ id: 2, frequency: "yearly", dayOfMonth: 31, month: 2 }),
    ], TODAY, "pl"), NOW);

    expect(dates(ics)).toEqual(["20261215", "20270115", "20270228"]);
  });

  it("names the bill and who it is for, never the amount, with an alarm at 09:00 the day before", () => {
    const ics = generateIcsCalendar(billEntries([bill({ id: 7, startsOn: "2026-12-01", endsOn: "2026-12-31" })], TODAY, "pl"), NOW);

    expect(ics.split("\r\n")).toEqual([
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Casita//Casita//EN",
      "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:La Casita",
      "X-WR-TIMEZONE:Europe/Madrid",
      "BEGIN:VEVENT",
      "UID:bill-7-2026-12-05@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;VALUE=DATE:20261205",
      "SUMMARY:[Razem] Internet",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Razem] Internet",
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ]);
  });

  it("starts with the payer's name, and Both in English for the joint account", () => {
    const entries = [bill({ id: 1, paidBy: "Marlena" }), bill({ id: 2, paidBy: "joint", name: "Prąd, woda" })];

    expect(new Set(billEntries(entries, TODAY, "en").map((entry) => entry.summary))).toEqual(new Set(["[Marlena] Internet", "[Both] Prąd, woda"]));
    expect(generateIcsCalendar(billEntries(entries, TODAY, "en"), NOW)).toContain("SUMMARY:[Both] Prąd\\, woda");
  });
});

describe("todoEntries", () => {
  const todo = (overrides: Partial<Parameters<typeof todoEntries>[0][number]>) => ({
    id: 3, title: "Odebrać paczkę", assignedTo: "Marlena" as const, dueOn: "2026-12-02", repeat: null, repeatAnchorOn: null, doneAt: null, ...overrides,
  });

  it("shows a dated to-do as an all-day entry with an alarm at 09:00 that day", () => {
    const ics = generateIcsCalendar(todoEntries([todo({})], TODAY, "pl"), NOW);

    expect(ics).toContain([
      "BEGIN:VEVENT",
      "UID:todo-3-2026-12-02@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;VALUE=DATE:20261202",
      "SUMMARY:[Marlena] Odebrać paczkę",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Marlena] Odebrać paczkę",
      "TRIGGER:PT9H",
    ].join("\r\n"));
  });

  it("leaves out done and undated to-dos, and names Both in the feed's language", () => {
    const entries = todoEntries([todo({ id: 1, doneAt: "2026-11-20T10:00:00Z" }), todo({ id: 2, dueOn: null }), todo({ id: 4, assignedTo: "Both" })], TODAY, "en");

    expect(entries.map((entry) => entry.summary)).toEqual(["[Both] Odebrać paczkę"]);
  });

  it("puts a repeating to-do on each of its dates from its current one to the end of the feed window", () => {
    const ics = generateIcsCalendar(todoEntries([todo({ dueOn: "2027-10-31", repeat: "monthly", repeatAnchorOn: "2027-08-31" })], TODAY, "pl"), NOW);

    expect(dates(ics)).toEqual(["20271031", "20271130"]);
  });
});

describe("ICS lines", () => {
  const unfold = (ics: string) => ics.replace(/\r\n /g, "");
  const octets = (line: string) => new TextEncoder().encode(line).length;
  const MAX_LINE_OCTETS = 75;

  it("folds a long Polish title into lines of at most 75 bytes without splitting a letter", () => {
    const title = "Złożyć wniosek o zwrot nadpłaty podatku żółć gęślą jaźń ąę za zeszły rok w urzędzie skarbowym";
    const ics = generateIcsCalendar(todoEntries([{ id: 3, title, assignedTo: "Marlena", dueOn: "2026-12-02", repeat: null, repeatAnchorOn: null, doneAt: null }], TODAY, "pl"), NOW);

    expect(ics.split("\r\n").map(octets).filter((length) => length > MAX_LINE_OCTETS)).toEqual([]);
    expect(unfold(ics)).toContain(`SUMMARY:[Marlena] ${title}\r\n`);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("writes Windows and old Mac line breaks in a title as one escaped line break", () => {
    const entries = feedEntries({ ...NOTHING_ELSE, events: [{ id: 1, title: "A\r\nB\rC", date: "2026-12-10", startTime: null, assignedTo: "Patryk", repeat: null, reminder: "none" }] }, TODAY, "pl");

    expect(generateIcsCalendar(entries, NOW)).toContain("SUMMARY:[Patryk] A\\nB\\nC\r\n");
  });
});

describe("event entries", () => {
  const event = (overrides: Partial<CalendarSources["events"][number]>) => ({
    id: 5, title: "Weterynarz", date: "2026-12-10", startTime: null, assignedTo: "Both" as const, repeat: null, reminder: "1d" as const, ...overrides,
  });
  const feed = (events: CalendarSources["events"]) => generateIcsCalendar(feedEntries({ ...NOTHING_ELSE, events }, TODAY, "pl"), NOW);
  const triggers = (ics: string) => [...ics.matchAll(/TRIGGER:(.+)/g)].map((match) => match[1]);

  it("gives an all-day event its alarm at 09:00: the day before, seven days before, or that day for one hour before", () => {
    expect(triggers(feed([event({ reminder: "1d" }), event({ reminder: "7d" }), event({ reminder: "1h" })]))).toEqual(["-PT15H", "-P6DT15H", "PT9H"]);
  });

  it("gives a timed event an alarm one hour, one day or seven days before its start", () => {
    expect(triggers(feed([event({ startTime: "18:30", reminder: "1h" }), event({ startTime: "18:30", reminder: "1d" }), event({ startTime: "18:30", reminder: "7d" })])))
      .toEqual(["-PT1H", "-P1D", "-P7D"]);
  });

  it("leaves out the alarm when the event has no reminder", () => {
    const ics = feed([event({ reminder: "none" })]);

    expect(ics).toContain("SUMMARY:[Razem] Weterynarz");
    expect(ics).not.toContain("BEGIN:VALARM");
  });

  it("makes a timed event one hour long in Madrid time, with the Madrid time zone described", () => {
    const ics = feed([event({ id: 9, assignedTo: "Patryk", startTime: "23:30", reminder: "1h" })]);

    expect(ics).toContain([
      "BEGIN:VEVENT",
      "UID:event-9-2026-12-10@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;TZID=Europe/Madrid:20261210T233000",
      "DURATION:PT1H",
      "SUMMARY:[Patryk] Weterynarz",
    ].join("\r\n"));
    expect(ics).toContain("BEGIN:VTIMEZONE\r\nTZID:Europe/Madrid");
  });

  it("puts a yearly event on each of its dates in the feed window", () => {
    const ics = feed([event({ date: "2025-01-15", repeat: "yearly" })]);

    expect(dates(ics)).toEqual(["20270115"]);
  });
});

describe("Papers and pet entries", () => {
  const paper = { title: "Padrón", assignedTo: "Patryk" as const, doneAt: null, deadlineOn: null, appointmentOn: null, appointmentTime: null };
  const feed = (sources: Partial<CalendarSources>, language: Language) => generateIcsCalendar(feedEntries({ ...NOTHING_ELSE, ...sources }, TODAY, language), NOW);

  it("gives a timed appointment alarms 7 days and 1 day before its start, and a deadline alarms at 09:00 7 days and 1 day before", () => {
    const ics = feed({ papers: [{ ...paper, id: 4, appointmentOn: "2026-12-02", appointmentTime: "09:30", deadlineOn: "2026-12-20" }] }, "pl");

    expect(ics.slice(ics.indexOf("BEGIN:VEVENT")).split("\r\n")).toEqual([
      "BEGIN:VEVENT",
      "UID:appointment-4-2026-12-02@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;TZID=Europe/Madrid:20261202T093000",
      "DURATION:PT1H",
      "SUMMARY:[Patryk] Padrón",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Patryk] Padrón",
      "TRIGGER:-P7D",
      "END:VALARM",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Patryk] Padrón",
      "TRIGGER:-P1D",
      "END:VALARM",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:deadline-4-2026-12-20@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;VALUE=DATE:20261220",
      "SUMMARY:[Patryk] Padrón",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Patryk] Padrón",
      "TRIGGER:-P6DT15H",
      "END:VALARM",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Patryk] Padrón",
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ]);
  });

  it("makes an appointment without a time all-day with alarms at 09:00 7 days and 1 day before, for the household in English", () => {
    const ics = feed({ papers: [{ ...paper, id: 5, assignedTo: "Both", appointmentOn: "2026-12-03" }] }, "en");

    expect(ics.slice(ics.indexOf("BEGIN:VEVENT")).split("\r\n")).toEqual([
      "BEGIN:VEVENT",
      "UID:appointment-5-2026-12-03@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;VALUE=DATE:20261203",
      "SUMMARY:[Both] Padrón",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Both] Padrón",
      "TRIGGER:-P6DT15H",
      "END:VALARM",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Both] Padrón",
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ]);
  });

  it("puts an open pet step on its date from the flight with alarms at 09:00 7 days and 1 day before, and the flight with an alarm the day before", () => {
    const ics = feed({
      petSteps: [{ id: 6, title: "Kontrola u weterynarza", status: "pending", assignedTo: "Marlena", daysFromFlight: -2, targetDate: null }, { id: 7, title: "Paszport", status: "completed", assignedTo: "Both", daysFromFlight: -21, targetDate: null }],
      flightOn: "2026-12-30",
    }, "pl");

    expect(ics.slice(ics.indexOf("BEGIN:VEVENT")).split("\r\n")).toEqual([
      "BEGIN:VEVENT",
      "UID:petStep-6-2026-12-28@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;VALUE=DATE:20261228",
      "SUMMARY:[Marlena] Kontrola u weterynarza",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Marlena] Kontrola u weterynarza",
      "TRIGGER:-P6DT15H",
      "END:VALARM",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Marlena] Kontrola u weterynarza",
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:flight-1-2026-12-30@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;VALUE=DATE:20261230",
      "SUMMARY:[Razem] Lot z kotem",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Razem] Lot z kotem",
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ]);
  });
});

describe("planned idea entries", () => {
  const idea = { id: 4, title: "Albufera o zachodzie", plannedOn: "2026-12-12", plannedTime: null, doneOn: null };
  const feed = (ideas: CalendarSources["ideas"], language: Language = "pl") => generateIcsCalendar(feedEntries({ ...NOTHING_ELSE, ideas }, TODAY, language), NOW);

  it("writes an all-day idea for both of us with an alarm at 09:00 the day before", () => {
    expect(feed([idea])).toContain([
      "BEGIN:VEVENT",
      "UID:idea-4-2026-12-12@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;VALUE=DATE:20261212",
      "SUMMARY:[Razem] Albufera o zachodzie",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Razem] Albufera o zachodzie",
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n"));
  });

  it("writes a timed idea as one hour in Madrid time with an alarm one day before, Both in English", () => {
    expect(feed([{ ...idea, plannedTime: "17:30" }], "en")).toContain([
      "UID:idea-4-2026-12-12@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;TZID=Europe/Madrid:20261212T173000",
      "DURATION:PT1H",
      "SUMMARY:[Both] Albufera o zachodzie",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Both] Albufera o zachodzie",
      "TRIGGER:-P1D",
    ].join("\r\n"));
  });

  it("leaves out an unplanned idea and one we already went to", () => {
    expect(feed([{ ...idea, plannedOn: null }, { ...idea, doneOn: "2026-11-20" }])).not.toContain("BEGIN:VEVENT");
  });
});
