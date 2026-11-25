import { describe, expect, it } from "vitest";
import { calendarEntries, nextDueOn, repeatDates } from "./calendar";

describe("nextDueOn", () => {
  it("moves a weekly to-do by seven days, across a month end", () => {
    expect(nextDueOn({ dueOn: "2026-11-28", repeat: "weekly", repeatAnchorOn: "2026-11-28" })).toBe("2026-12-05");
  });

  it("moves a monthly to-do from the 31st to a short month's last day and back to the 31st later", () => {
    const anchor = { repeat: "monthly" as const, repeatAnchorOn: "2027-01-31" };

    expect(nextDueOn({ ...anchor, dueOn: "2027-01-31" })).toBe("2027-02-28");
    expect(nextDueOn({ ...anchor, dueOn: "2027-02-28" })).toBe("2027-03-31");
    expect(nextDueOn({ ...anchor, dueOn: "2027-03-31" })).toBe("2027-04-30");
  });

  it("keeps a yearly 29 February on 28 February in common years and on 29 February in leap years", () => {
    const anchor = { repeat: "yearly" as const, repeatAnchorOn: "2028-02-29" };

    expect(nextDueOn({ ...anchor, dueOn: "2028-02-29" })).toBe("2029-02-28");
    expect(nextDueOn({ ...anchor, dueOn: "2031-02-28" })).toBe("2032-02-29");
  });
});

describe("repeatDates", () => {
  it("lists every date from the current one up to the end, none before the start", () => {
    const todo = { dueOn: "2026-12-31", repeat: "monthly" as const, repeatAnchorOn: "2026-10-31" };

    expect(repeatDates(todo, "2027-01-01", "2027-04-30")).toEqual(["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"]);
  });
});

describe("calendarEntries", () => {
  const event = { title: "Weterynarz", assignedTo: "Marlena" as const, startTime: null, repeat: null, reminder: "1d" as const };
  const todo = { title: "Paczka", assignedTo: "Patryk" as const, repeat: null, repeatAnchorOn: null, doneAt: null };
  const bill = { name: "Internet", paidBy: "joint" as const, frequency: "monthly" as const, month: null, startsOn: "2026-01-01", endsOn: null, amountCents: null };

  it("lists repeating events, dated open to-dos and bill due dates in the range, all-day before timed on each day", () => {
    const entries = calendarEntries({
      events: [{ ...event, id: 1, date: "2026-11-10", repeat: "weekly" }, { ...event, id: 2, date: "2026-12-01", startTime: "18:30", reminder: "1h" }],
      todos: [{ ...todo, id: 3, dueOn: "2026-12-01" }, { ...todo, id: 4, dueOn: "2026-12-02", doneAt: "2026-11-30T10:00:00Z" }, { ...todo, id: 5, dueOn: null }],
      bills: [{ ...bill, id: 6, dayOfMonth: 5 }, { ...bill, id: 7, dayOfMonth: 20 }],
      ideas: [],
    }, "2026-11-30", "2026-12-06");

    expect(entries).toEqual([
      { kind: "event", id: 1, date: "2026-12-01", time: null, title: "Weterynarz", who: "Marlena", reminder: "1d" },
      { kind: "todo", id: 3, date: "2026-12-01", time: null, title: "Paczka", who: "Patryk" },
      { kind: "event", id: 2, date: "2026-12-01", time: "18:30", title: "Weterynarz", who: "Marlena", reminder: "1h" },
      { kind: "bill", id: 6, date: "2026-12-05", time: null, title: "Internet", who: "Both", amountCents: null },
    ]);
  });

  it("lists planned, not-done ideas in the range for both partners with a reminder a day before", () => {
    const idea = { title: "Albufera", plannedTime: null, doneOn: null };

    const entries = calendarEntries({ events: [], todos: [], bills: [], ideas: [
      { ...idea, id: 1, plannedOn: "2026-12-02", plannedTime: "17:00" },
      { ...idea, id: 2, plannedOn: null },
      { ...idea, id: 3, plannedOn: "2026-12-03", doneOn: "2026-11-29" },
      { ...idea, id: 4, plannedOn: "2026-12-07" },
      { ...idea, id: 5, plannedOn: "2026-12-01" },
    ] }, "2026-11-30", "2026-12-06");

    expect(entries).toEqual([
      { kind: "idea", id: 5, date: "2026-12-01", time: null, title: "Albufera", who: "Both", reminder: "1d" },
      { kind: "idea", id: 1, date: "2026-12-02", time: "17:00", title: "Albufera", who: "Both", reminder: "1d" },
    ]);
  });
});
