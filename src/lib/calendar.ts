import type { events, ideas, moneyBills, papers, petTransitSteps, todos } from "@/db/schema";
import { petStepDueOn } from "./calculators/pet_transit_compliance";
import { billDueDates } from "./money/bills";
import { daysBefore } from "./money/expense_rules";
import { shiftMonths } from "./money/month_budget";

export const REPEATS = ["weekly", "monthly", "yearly"] as const;
export type Repeat = (typeof REPEATS)[number];
export const OWNERS = ["Patryk", "Marlena", "Both"] as const;
export const REMINDERS = ["none", "1h", "1d", "7d"] as const;
export type Reminder = (typeof REMINDERS)[number];
export const TITLE_MAX_LENGTH = 120;
export const NOTE_MAX_LENGTH = 2000;

const DAYS_PER_WEEK = 7;
const MONTHS_PER_STEP: Record<Exclude<Repeat, "weekly">, number> = { monthly: 1, yearly: 12 };

interface RepeatingTodo {
  dueOn: string;
  repeat: Repeat;
  repeatAnchorOn: string;
}

/** Occurrence `count` counted from the date first picked, so the 31st comes back after a short month and 29 February in leap years. */
function occurrence(anchor: string, repeat: Repeat, count: number): string {
  return repeat === "weekly" ? daysBefore(anchor, -count * DAYS_PER_WEEK) : shiftMonths(anchor, count * MONTHS_PER_STEP[repeat]);
}

export function nextDueOn(todo: RepeatingTodo): string {
  for (let count = 1; ; count++) {
    const date = occurrence(todo.repeatAnchorOn, todo.repeat, count);
    if (date > todo.dueOn) return date;
  }
}

/** The to-do's current date and its later occurrences, from `from` to `until`. */
export function repeatDates(todo: RepeatingTodo, from: string, until: string): string[] {
  const dates: string[] = [];
  for (let count = 0, date = todo.repeatAnchorOn; date <= until; date = occurrence(todo.repeatAnchorOn, todo.repeat, ++count)) {
    if (date >= todo.dueOn && date >= from) dates.push(date);
  }
  return dates;
}

type CalendarEvent = Pick<typeof events.$inferSelect, "id" | "title" | "date" | "startTime" | "assignedTo" | "repeat" | "reminder">;
type CalendarTodo = Pick<typeof todos.$inferSelect, "id" | "title" | "assignedTo" | "dueOn" | "repeat" | "repeatAnchorOn" | "doneAt">;
type CalendarBill = Pick<typeof moneyBills.$inferSelect, "id" | "name" | "paidBy" | "frequency" | "dayOfMonth" | "month" | "startsOn" | "endsOn" | "amountCents">;
type CalendarIdea = Pick<typeof ideas.$inferSelect, "id" | "title" | "plannedOn" | "plannedTime" | "doneOn">;
type CalendarPaper = Pick<typeof papers.$inferSelect, "id" | "title" | "assignedTo" | "doneAt" | "deadlineOn" | "appointmentOn" | "appointmentTime">;
type CalendarPetStep = Pick<typeof petTransitSteps.$inferSelect, "id" | "title" | "status" | "assignedTo" | "daysFromFlight" | "targetDate">;
export interface CalendarSources { events: CalendarEvent[]; todos: CalendarTodo[]; bills: CalendarBill[]; ideas: CalendarIdea[]; papers: CalendarPaper[]; petSteps: CalendarPetStep[]; flightOn: string }

/** `pet_travel` holds one row, id 1. */
const FLIGHT_ID = 1;

export interface CalendarItem {
  kind: "event" | "todo" | "bill" | "idea" | "appointment" | "deadline" | "petStep" | "flight";
  id: number;
  date: string;
  time: string | null;
  title: string;
  who: (typeof OWNERS)[number];
  reminder?: Reminder;
  amountCents?: number | null;
}

/** A planned idea is always for both of us and always reminds a day before. */
const IDEA_REMINDER: Reminder = "1d";
const inRange = (dates: string[], from: string, until: string) => dates.filter((date) => date >= from && date <= until);
/** `pet_transit_steps.assigned_to` is free text in the database; anything else than a partner counts as both. */
const ownerOf = (assignedTo: string | null) => OWNERS.find((owner) => owner === assignedTo) ?? "Both";

/** Open to-dos dated before `today`, oldest first; Kalendarz and Dziś show them on top. */
export function overdueTodos(todos: CalendarTodo[], today: string): CalendarItem[] {
  return todos.filter((todo) => todo.dueOn && todo.dueOn < today && !todo.doneAt)
    .map(({ id, title, assignedTo, dueOn }) => ({ kind: "todo" as const, id, date: dueOn!, time: null, title, who: assignedTo }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Every event (repeats included), dated open to-do, bill due date, planned open idea, open Papers appointment and deadline, open dated pet step
 * and the flight day from `from` to `until`, by date, all-day ones before timed ones. The flight has no title: screens and the feed name it in their language.
 */
export function calendarEntries(sources: CalendarSources, from: string, until: string): CalendarItem[] {
  const items: CalendarItem[] = [
    ...sources.events.flatMap(({ id, title, date, startTime, assignedTo, repeat, reminder }) =>
      (repeat ? repeatDates({ dueOn: date, repeat, repeatAnchorOn: date }, from, until) : inRange([date], from, until))
        .map((day) => ({ kind: "event" as const, id, date: day, time: startTime, title, who: assignedTo, reminder }))),
    ...sources.todos.flatMap(({ id, title, assignedTo, dueOn, repeat, repeatAnchorOn, doneAt }) => {
      if (!dueOn || doneAt) return [];
      const dates = repeat && repeatAnchorOn ? repeatDates({ dueOn, repeat, repeatAnchorOn }, from, until) : inRange([dueOn], from, until);
      return dates.map((day) => ({ kind: "todo" as const, id, date: day, time: null, title, who: assignedTo }));
    }),
    ...sources.bills.flatMap((bill) => inRange(billDueDates(bill, until), from, until)
      .map((day) => ({ kind: "bill" as const, id: bill.id, date: day, time: null, title: bill.name, who: bill.paidBy === "joint" ? "Both" as const : bill.paidBy, amountCents: bill.amountCents }))),
    ...sources.ideas.flatMap(({ id, title, plannedOn, plannedTime, doneOn }) => plannedOn && !doneOn ? inRange([plannedOn], from, until)
      .map((day) => ({ kind: "idea" as const, id, date: day, time: plannedTime, title, who: "Both" as const, reminder: IDEA_REMINDER })) : []),
    ...sources.papers.flatMap(({ id, title, assignedTo, doneAt, deadlineOn, appointmentOn, appointmentTime }) => doneAt ? [] : [
      ...inRange(appointmentOn ? [appointmentOn] : [], from, until).map((day) => ({ kind: "appointment" as const, id, date: day, time: appointmentTime, title, who: assignedTo })),
      ...inRange(deadlineOn ? [deadlineOn] : [], from, until).map((day) => ({ kind: "deadline" as const, id, date: day, time: null, title, who: assignedTo })),
    ]),
    ...sources.petSteps.flatMap((step) => {
      const dueOn = petStepDueOn(step, sources.flightOn);
      if (!dueOn || step.status === "completed") return [];
      return inRange([dueOn], from, until).map((day) => ({ kind: "petStep" as const, id: step.id, date: day, time: null, title: step.title, who: ownerOf(step.assignedTo) }));
    }),
    ...inRange([sources.flightOn], from, until).map((day) => ({ kind: "flight" as const, id: FLIGHT_ID, date: day, time: null, title: "", who: "Both" as const })),
  ];
  return items.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
}
