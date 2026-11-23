import { describe, expect, it } from "vitest";
import { chooseMonth, inheritedPlan, monthBudget } from "./month_budget";

const FOOD = 1;
const GROCERIES = 11;
const COFFEE = 12;
const HOME = 2;
const RENT = 21;
const NETFLIX = 22;
const SPARE = 23;
const category = (id: number, name: string, parentId: number | null, isHidden = false) => ({ id, name, parentId, isHidden });
const CATEGORIES = [
  category(FOOD, "Jedzenie", null), category(HOME, "Dom", null),
  category(GROCERIES, "Zakupy spożywcze", FOOD), category(COFFEE, "Kawa i herbata", FOOD),
  category(RENT, "Czynsz", HOME), category(NETFLIX, "Netflix", HOME, true), category(SPARE, "Zapas", HOME, true),
];
const PLAN = [{ categoryId: GROCERIES, amountCents: 50_000 }, { categoryId: COFFEE, amountCents: 5_000 }, { categoryId: RENT, amountCents: 100_000 }];
const expense = (categoryId: number, amountCents: number, isDeleted = false) => ({ categoryId, amountCents, spentOn: "2026-11-10", isDeleted });
const EXPENSES = [
  expense(GROCERIES, 12_345), expense(GROCERIES, 655), expense(COFFEE, 7_000), expense(RENT, 100_000),
  expense(NETFLIX, 1_299), expense(GROCERIES, 90_000, true), expense(RENT, 50_000, true),
];

describe("monthBudget", () => {
  const november = monthBudget({ month: "2026-11", today: "2026-11-23", categories: CATEGORIES, plan: PLAN, expenses: EXPENSES });

  it("sums plan and spending per subcategory, group and month without counting deleted expenses", () => {
    expect(november.groups).toEqual([
      { id: FOOD, name: "Jedzenie", planCents: 55_000, spentCents: 20_000, leftCents: 35_000, subcategories: [
        { id: GROCERIES, name: "Zakupy spożywcze", planCents: 50_000, spentCents: 13_000, leftCents: 37_000 },
        { id: COFFEE, name: "Kawa i herbata", planCents: 5_000, spentCents: 7_000, leftCents: -2_000 },
      ] },
      { id: HOME, name: "Dom", planCents: 100_000, spentCents: 101_299, leftCents: -1_299, subcategories: [
        { id: RENT, name: "Czynsz", planCents: 100_000, spentCents: 100_000, leftCents: 0 },
        { id: NETFLIX, name: "Netflix", planCents: 0, spentCents: 1_299, leftCents: -1_299 },
      ] },
    ]);
    expect([november.planCents, november.spentCents, november.leftCents]).toEqual([155_000, 121_299, 33_701]);
  });

  it("splits what is left over the days left in the current month, counting today", () => {
    expect([november.daysInMonth, november.daysLeft, november.perDayCents]).toEqual([30, 8, 4_212]);
  });

  it("uses every day of a future month and gives no per-day amount for a past month", () => {
    const december = monthBudget({ month: "2026-12", today: "2026-11-23", categories: CATEGORIES, plan: PLAN, expenses: [] });
    expect([december.daysInMonth, december.daysLeft, december.perDayCents]).toEqual([31, 31, 5_000]);
    const october = monthBudget({ month: "2026-10", today: "2026-11-23", categories: CATEGORIES, plan: PLAN, expenses: [] });
    expect([october.daysLeft, october.perDayCents]).toEqual([0, undefined]);
  });

  it("offers nothing per day once spending is over the plan", () => {
    const over = monthBudget({ month: "2026-11", today: "2026-11-23", categories: CATEGORIES, plan: PLAN, expenses: [expense(RENT, 160_000)] });
    expect([over.leftCents, over.perDayCents]).toEqual([-5_000, 0]);
  });
});

describe("inheritedPlan", () => {
  const ROWS = [
    { month: "2026-09", categoryId: RENT, amountCents: 90_000 },
    { month: "2026-10", categoryId: RENT, amountCents: 95_000 },
    { month: "2026-12", categoryId: RENT, amountCents: 120_000 },
  ];

  it("takes the month's own rows, else the latest earlier month's, else nothing", () => {
    expect(inheritedPlan("2026-12", ROWS)).toEqual([{ categoryId: RENT, amountCents: 120_000 }]);
    expect(inheritedPlan("2026-11", ROWS)).toEqual([{ categoryId: RENT, amountCents: 95_000 }]);
    expect(inheritedPlan("2026-08", ROWS)).toEqual([]);
  });
});

describe("chooseMonth", () => {
  const TODAY = "2026-11-23";

  it("opens the current month when the link names no month, a broken one or one out of range", () => {
    for (const month of [undefined, "2026-13", "nov", "2027-01", "2026-08"]) {
      expect(chooseMonth(month, TODAY, "2026-09").month).toBe("2026-11");
    }
  });

  it("goes back to the first month with data and forward one month past the current one", () => {
    expect(chooseMonth("2026-09", TODAY, "2026-09")).toEqual({ month: "2026-09", next: "2026-10" });
    expect(chooseMonth("2026-12", TODAY, "2026-09")).toEqual({ month: "2026-12", previous: "2026-11" });
    expect(chooseMonth(undefined, TODAY, undefined)).toEqual({ month: "2026-11", next: "2026-12" });
    expect(chooseMonth("2027-01", "2026-12-31", "2026-12")).toEqual({ month: "2027-01", previous: "2026-12" });
  });
});
