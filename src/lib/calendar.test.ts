import { describe, expect, it } from "vitest";
import { calendarEntries, nextDueOn, overdueTodos, repeatDates } from "./calendar";

describe("overdueTodos", () => {
  it("lists only open dated to-dos before today, oldest first", () => {
    const todo = (id: number, dueOn: string | null, doneAt: string | null = null) => ({ id, title: `T${id}`, assignedTo: "Both" as const, dueOn, repeat: null, repeatAnchorOn: null, doneAt });
    expect(overdueTodos([todo(1, "2026-11-20"), todo(2, "2026-11-25"), todo(3, null), todo(4, "2026-11-10", "2026-11-11"), todo(5, "2026-11-02")], "2026-11-25")).toEqual([
      { kind: "todo", id: 5, date: "2026-11-02", time: null, title: "T5", who: "Both" },
      { kind: "todo", id: 1, date: "2026-11-20", time: null, title: "T1", who: "Both" },
    ]);
  });
});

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
  const paper = { title: "Padrón", assignedTo: "Patryk" as const, doneAt: null, deadlineOn: null, appointmentOn: null, appointmentTime: null };
  const petStep = { title: "Transporter", status: "pending", assignedTo: "Both", daysFromFlight: null, targetDate: null };
  const nothingElse = { events: [], todos: [], bills: [], ideas: [], papers: [], petSteps: [], flightOn: "2030-01-01" };

  it("lists repeating events, dated open to-dos and bill due dates in the range, all-day before timed on each day", () => {
    const entries = calendarEntries({
      ...nothingElse,
      events: [{ ...event, id: 1, date: "2026-11-10", repeat: "weekly" }, { ...event, id: 2, date: "2026-12-01", startTime: "18:30", reminder: "1h" }],
      todos: [{ ...todo, id: 3, dueOn: "2026-12-01" }, { ...todo, id: 4, dueOn: "2026-12-02", doneAt: "2026-11-30T10:00:00Z" }, { ...todo, id: 5, dueOn: null }],
      bills: [{ ...bill, id: 6, dayOfMonth: 5 }, { ...bill, id: 7, dayOfMonth: 20 }],
    }, "2026-11-30", "2026-12-06");

    expect(entries).toEqual([
      { kind: "event", id: 1, date: "2026-12-01", time: null, title: "Weterynarz", who: "Marlena", reminder: "1d" },
      { kind: "todo", id: 3, date: "2026-12-01", time: null, title: "Paczka", who: "Patryk" },
      { kind: "event", id: 2, date: "2026-12-01", time: "18:30", title: "Weterynarz", who: "Marlena", reminder: "1h" },
      { kind: "bill", id: 6, date: "2026-12-05", time: null, title: "Internet", who: "Both", amountCents: null },
    ]);
  });

  it("lists open Papers appointments and deadlines, open dated pet steps counted from the flight, and the flight day", () => {
    const entries = calendarEntries({
      ...nothingElse,
      papers: [
        { ...paper, id: 1, appointmentOn: "2026-12-02", appointmentTime: "09:30", deadlineOn: "2026-12-04" },
        { ...paper, id: 2, assignedTo: "Both", appointmentOn: "2026-12-03" },
        { ...paper, id: 3, appointmentOn: "2026-12-02", doneAt: "2026-11-29T10:00:00Z" },
        { ...paper, id: 4, deadlineOn: "2027-01-15" },
      ],
      petSteps: [
        { ...petStep, id: 5, assignedTo: "Marlena", daysFromFlight: -2, targetDate: "2026-11-01" },
        { ...petStep, id: 6, targetDate: "2026-12-01" },
        { ...petStep, id: 7, targetDate: "2026-12-01", status: "completed" },
        { ...petStep, id: 8 },
      ],
      flightOn: "2026-12-06",
    }, "2026-11-30", "2026-12-06");

    expect(entries).toEqual([
      { kind: "petStep", id: 6, date: "2026-12-01", time: null, title: "Transporter", who: "Both" },
      { kind: "appointment", id: 1, date: "2026-12-02", time: "09:30", title: "Padrón", who: "Patryk" },
      { kind: "appointment", id: 2, date: "2026-12-03", time: null, title: "Padrón", who: "Both" },
      { kind: "deadline", id: 1, date: "2026-12-04", time: null, title: "Padrón", who: "Patryk" },
      { kind: "petStep", id: 5, date: "2026-12-04", time: null, title: "Transporter", who: "Marlena" },
      { kind: "flight", id: 1, date: "2026-12-06", time: null, title: "", who: "Both" },
    ]);
  });

  it("lists planned, not-done ideas in the range for both partners with a reminder a day before", () => {
    const idea = { title: "Albufera", plannedTime: null, doneOn: null };

    const entries = calendarEntries({ ...nothingElse, ideas: [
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
