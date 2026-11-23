import { describe, expect, it } from "vitest";
import { changedFields, EXPENSE_FIELDS, formatCents, parseAmountCents, parsePlanCents, isAmountDraft, quickCategoryIds } from "./expense_rules";

describe("parseAmountCents", () => {
  it.each([
    ["12,50", 1250],
    ["12.50", 1250],
    ["12", 1200],
    ["0,5", 50],
    [" 1 724,00 ", 172400],
  ])("reads %s as %i cents", (text, cents) => {
    expect(parseAmountCents(text)).toBe(cents);
  });

  it.each(["", "0", "0,00", "-5", "12,505", "1.234,50", "abc", "12,5,0"])("refuses %s", (text) => {
    expect(parseAmountCents(text)).toBeUndefined();
  });
});

describe("parsePlanCents", () => {
  it.each([["0", 0], ["0,00", 0], ["12,50", 1250], [" 1 724 ", 172400]])("reads %s as %i cents", (text, cents) => {
    expect(parsePlanCents(text)).toBe(cents);
  });

  it.each(["", "  ", "-5", "abc", "12,505", "0x10"])("refuses %s", (text) => {
    expect(parsePlanCents(text)).toBeUndefined();
  });
});

describe("quickCategoryIds", () => {
  const TREE_ORDER = [11, 12, 13, 14, 15, 16, 17, 18];
  const TODAY = "2026-11-23";
  const spent = (categoryId: number, spentOn: string, isDeleted = false) => ({ categoryId, spentOn, isDeleted });

  it("falls back to the first six subcategories of the tree without history", () => {
    expect(quickCategoryIds([], TREE_ORDER, TODAY)).toEqual([11, 12, 13, 14, 15, 16]);
  });

  it("puts the most used subcategories of the last 60 days first and fills the rest from the tree", () => {
    const expenses = [spent(18, "2026-11-20"), spent(18, "2026-10-01"), spent(17, "2026-09-24"), spent(17, "2026-09-23"), spent(17, "2026-09-22")];

    expect(quickCategoryIds(expenses, TREE_ORDER, TODAY)).toEqual([18, 17, 11, 12, 13, 14]);
  });

  it("ignores expenses dated after today", () => {
    expect(quickCategoryIds([spent(18, "2026-12-05")], TREE_ORDER, TODAY)).toEqual([11, 12, 13, 14, 15, 16]);
  });

  it("ignores deleted expenses and subcategories that are no longer visible", () => {
    const expenses = [spent(18, "2026-11-20", true), spent(99, "2026-11-20"), spent(16, "2026-11-20")];

    expect(quickCategoryIds(expenses, TREE_ORDER, TODAY)).toEqual([16, 11, 12, 13, 14, 15]);
  });
});

describe("changedFields", () => {
  const before = { amountCents: 1200, categoryId: 5, spentOn: "2026-11-23", note: null, paidBy: "joint" };

  it("keeps only the fields that changed, old and new", () => {
    expect(changedFields(before, { ...before, amountCents: 2100, note: "Kawa" }, EXPENSE_FIELDS)).toEqual({
      oldValues: { amountCents: 1200, note: null },
      newValues: { amountCents: 2100, note: "Kawa" },
    });
  });

  it("finds nothing when nothing changed", () => {
    expect(changedFields(before, { ...before }, EXPENSE_FIELDS)).toBeUndefined();
  });
});

describe("formatCents", () => {
  it("separates thousands in Polish even for four-digit amounts", () => {
    expect([formatCents(172_400, "pl"), formatCents(1_200, "pl"), formatCents(172_400, "en")]).toEqual(["1 724,00 €", "12,00 €", "€1,724.00"]);
  });
});

describe("isAmountDraft", () => {
  it.each(["", "4", "4,", "4,4", "4.44", "1 724,00", " 12 "])("lets %s be typed", (typed) => {
    expect(isAmountDraft(typed)).toBe(true);
  });

  it.each(["4,444", "1,234.56", "1.234,50", "1,234", "-50", "12a", "1,2,3"])("refuses %s instead of guessing", (typed) => {
    expect(isAmountDraft(typed)).toBe(false);
  });
});
