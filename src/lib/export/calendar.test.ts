import { describe, expect, it } from "vitest";
import { billEntries, generateIcsCalendar } from "./calendar";

const TODAY = "2026-11-24";
const NOW = "2026-11-24T08:00:00.000Z";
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
