interface Category { id: number; name: string; parentId: number | null; isHidden: boolean }
interface PlanAmount { categoryId: number; amountCents: number }
interface Expense { categoryId: number; amountCents: number; isDeleted: boolean }

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function addMonths(month: string, count: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + count, 1)).toISOString().slice(0, 7);
}

export function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

/** The same day `count` months later; a day past that month's end falls on its last day. */
export function shiftMonths(date: string, count: number): string {
  const month = addMonths(date.slice(0, 7), count);
  return `${month}-${String(Math.min(Number(date.slice(8)), daysInMonth(month))).padStart(2, "0")}`;
}

/** Plan against spending for one month; deleted expenses never count. Hidden subcategories show only with a plan or spending. */
export function monthBudget({ month, today, categories, plan, expenses }: {
  month: string; today: string; categories: Category[]; plan: PlanAmount[]; expenses: Expense[];
}) {
  const planOf = new Map(plan.map((row) => [row.categoryId, row.amountCents]));
  const spentOf = new Map<number, number>();
  for (const expense of expenses) {
    if (!expense.isDeleted) spentOf.set(expense.categoryId, (spentOf.get(expense.categoryId) ?? 0) + expense.amountCents);
  }
  const line = ({ id, name }: Category, planCents: number, spentCents: number) => ({ id, name, planCents, spentCents, leftCents: planCents - spentCents });
  const sum = (lines: { planCents: number; spentCents: number }[], key: "planCents" | "spentCents") => lines.reduce((total, item) => total + item[key], 0);

  const groups = categories.filter((group) => !group.parentId).map((group) => {
    const subcategories = categories
      .filter((sub) => sub.parentId === group.id && (!sub.isHidden || planOf.get(sub.id) || spentOf.get(sub.id)))
      .map((sub) => line(sub, planOf.get(sub.id) ?? 0, spentOf.get(sub.id) ?? 0));
    return { ...line(group, sum(subcategories, "planCents"), sum(subcategories, "spentCents")), subcategories };
  }).filter((group) => group.subcategories.length);

  const planCents = sum(groups, "planCents");
  const spentCents = sum(groups, "spentCents");
  const leftCents = planCents - spentCents;
  const currentMonth = today.slice(0, 7);
  const days = daysInMonth(month);
  const daysLeft = month === currentMonth ? days - Number(today.slice(8, 10)) + 1 : month > currentMonth ? days : 0;
  const perDayCents = daysLeft ? Math.floor(Math.max(leftCents, 0) / daysLeft) : undefined;
  return { groups, planCents, spentCents, leftCents, daysInMonth: days, daysLeft, perDayCents };
}

/** A month's plan: its own rows, else the latest earlier month's rows, else nothing (all 0). */
export function inheritedPlan(month: string, rows: (PlanAmount & { month: string })[]): PlanAmount[] {
  const source = rows.reduce<string | undefined>((latest, row) => (row.month <= month && (!latest || row.month > latest) ? row.month : latest), undefined);
  return rows.filter((row) => row.month === source).map(({ categoryId, amountCents }) => ({ categoryId, amountCents }));
}

const INCOME_MONTHS_BACK = 12;

/** The first and last month Dochody i wpłaty shows. */
export const firstIncomeMonth = (today: string) => addMonths(today.slice(0, 7), -INCOME_MONTHS_BACK);
export const lastIncomeMonth = (today: string) => addMonths(today.slice(0, 7), 1);

export function lastDayOfNextMonth(today: string): string {
  const next = addMonths(today.slice(0, 7), 1);
  return `${next}-${daysInMonth(next)}`;
}

/** The month a link asks for, kept between the first month with data and one month past the current one. */
export function chooseMonth(requested: string | undefined, today: string, firstDataMonth: string | undefined) {
  const current = today.slice(0, 7);
  const first = firstDataMonth && firstDataMonth < current ? firstDataMonth : current;
  const last = addMonths(current, 1);
  const month = requested && MONTH_PATTERN.test(requested) && requested >= first && requested <= last ? requested : current;
  return {
    month,
    ...(month > first && { previous: addMonths(month, -1) }),
    ...(month < last && { next: addMonths(month, 1) }),
  };
}

export function planTotalCents(month: string, rows: (PlanAmount & { month: string })[]): number {
  return inheritedPlan(month, rows).reduce((sum, row) => sum + row.amountCents, 0);
}

export function isMonthBetween(month: string, first: string | null, last: string | null): boolean {
  return !!first && !!last && month >= first && month <= last;
}

/** Every month after `lastMonth` up to and including `until`; none without a `lastMonth`. */
export function monthsAfter(lastMonth: string | undefined, until: string): string[] {
  const months: string[] = [];
  for (let month = lastMonth && addMonths(lastMonth, 1); month && month <= until; month = addMonths(month, 1)) months.push(month);
  return months;
}
