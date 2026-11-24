import { daysBefore } from "./money/expense_rules";
import { shiftMonths } from "./money/month_budget";

export const TODO_REPEATS = ["weekly", "monthly", "yearly"] as const;
export type TodoRepeat = (typeof TODO_REPEATS)[number];
export const TODO_OWNERS = ["Patryk", "Marlena", "Both"] as const;
export const TODO_TITLE_MAX_LENGTH = 120;
export const TODO_NOTE_MAX_LENGTH = 2000;

const DAYS_PER_WEEK = 7;
const MONTHS_PER_STEP: Record<Exclude<TodoRepeat, "weekly">, number> = { monthly: 1, yearly: 12 };

interface RepeatingTodo {
  dueOn: string;
  repeat: TodoRepeat;
  repeatAnchorOn: string;
}

/** Occurrence `count` counted from the date first picked, so the 31st comes back after a short month and 29 February in leap years. */
function occurrence(anchor: string, repeat: TodoRepeat, count: number): string {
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
