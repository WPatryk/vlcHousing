import { describe, expect, it } from "vitest";
import type { CalendarSources } from "@/lib/calendar";
import type { Language } from "@/lib/i18n/translations";
import { feedEntries, generateIcsCalendar } from "./calendar";

const TODAY = "2026-11-24";
const NOW = "2026-11-24T08:00:00.000Z";
const billEntries = (bills: CalendarSources["bills"], today: string, language: Language) => feedEntries({ bills, todos: [], events: [] }, today, language);
const todoEntries = (todos: CalendarSources["todos"], today: string, language: Language) => feedEntries({ bills: [], todos, events: [] }, today, language);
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
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Casita",
      "X-WR-TIMEZONE:Europe/Madrid",
      "BEGIN:VEVENT",
      "UID:bill-7-2026-12-05@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;VALUE=DATE:20261205",
      "SUMMARY:[Oboje] Internet",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:[Oboje] Internet",
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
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

describe("event entries", () => {
  const event = (overrides: Partial<CalendarSources["events"][number]>) => ({
    id: 5, title: "Weterynarz", date: "2026-12-10", startTime: null, assignedTo: "Both" as const, repeat: null, reminder: "1d" as const, ...overrides,
  });
  const feed = (events: CalendarSources["events"]) => generateIcsCalendar(feedEntries({ bills: [], todos: [], events }, TODAY, "pl"), NOW);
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

    expect(ics).toContain("SUMMARY:[Oboje] Weterynarz");
    expect(ics).not.toContain("BEGIN:VALARM");
  });

  it("makes a timed event one hour long in Madrid time, into the next day after 23:00, with the Madrid time zone described", () => {
    const ics = feed([event({ id: 9, assignedTo: "Patryk", startTime: "23:30", reminder: "1h" })]);

    expect(ics).toContain([
      "BEGIN:VEVENT",
      "UID:event-9-2026-12-10@casita",
      "DTSTAMP:20261124T080000Z",
      "DTSTART;TZID=Europe/Madrid:20261210T233000",
      "DTEND;TZID=Europe/Madrid:20261211T003000",
      "SUMMARY:[Patryk] Weterynarz",
    ].join("\r\n"));
    expect(ics).toContain("BEGIN:VTIMEZONE\r\nTZID:Europe/Madrid");
  });

  it("puts a yearly event on each of its dates in the feed window", () => {
    const ics = feed([event({ date: "2025-01-15", repeat: "yearly" })]);

    expect(dates(ics)).toEqual(["20270115"]);
  });
});
