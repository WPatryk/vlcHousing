// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import type { MoneyData } from "./ExpenseSheet";
import { MonthBudget } from "./MonthBudget";

vi.mock("@/app/money_actions", () => ({}));
afterEach(cleanup);

const category = (id: number, name: string, parentId: number | null) => ({ id, name, parentId, sortOrder: id, isHidden: false });
const HISTORY_MONTH: MoneyData = {
  today: "2026-12-05", month: "2024-05", next: "2024-06", plan: [], expenses: [], changes: [], quickCategoryIds: [], bills: [], billReminders: [], plannedThingsCents: 0,
  categories: [category(1, "Jedzenie", null), category(11, "Zakupy spożywcze", 1), category(12, "Piekarnia", 1), category(2, "Dom", null), category(21, "Czynsz", 2)],
  history: [{ categoryId: 11, amountCents: 123_450 }, { categoryId: 12, amountCents: 4_005 }, { categoryId: 21, amountCents: 250_000 }],
};

it("shows a history month as read-only zł totals per subcategory, group and month", () => {
  render(<LanguageProvider initialLanguage="pl"><MonthBudget money={HISTORY_MONTH} onEdit={vi.fn()} onEnterBill={vi.fn()} onOpenCategories={vi.fn()} /></LanguageProvider>);

  expect(screen.getByRole("region", { name: "Wydano" }).textContent).toBe("Wydano3\u00a0774,55\u00a0złDane z Excela, w złotych");
  const rows = screen.getAllByRole("row").slice(1).map((row) => row.textContent);
  expect(rows).toEqual([
    "Jedzenie1\u00a0274,55\u00a0zł", "Zakupy spożywcze1\u00a0234,50\u00a0zł", "Piekarnia40,05\u00a0zł",
    "Dom2\u00a0500,00\u00a0zł", "Czynsz2\u00a0500,00\u00a0zł",
  ]);
  expect(screen.queryByRole("button", { name: "Edytuj plan" })).toBeNull();
  expect(screen.queryByText("Zostało w budżecie")).toBeNull();
});
