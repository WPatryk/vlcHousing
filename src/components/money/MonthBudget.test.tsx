// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { savePlanAction } from "@/app/money_actions";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { getToasts, resetToastStore } from "@/lib/ui/toast_store";
import type { MoneyData } from "./ExpenseSheet";
import { MonthBudget } from "./MonthBudget";

vi.mock("@/app/money_actions", () => ({ savePlanAction: vi.fn() }));
afterEach(() => {
  cleanup();
  resetToastStore();
});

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

it("says the plan is saved only once the refreshed budget shows it", async () => {
  vi.mocked(savePlanAction).mockResolvedValue({ success: true, data: undefined });
  const zeroPlan = [{ categoryId: 11, amountCents: 0 }, { categoryId: 12, amountCents: 0 }, { categoryId: 21, amountCents: 0 }];
  const before: MoneyData = { ...HISTORY_MONTH, month: "2026-12", next: undefined, history: undefined, plan: zeroPlan };
  const budget = (money: MoneyData) => <LanguageProvider initialLanguage="en"><MonthBudget money={money} onEdit={vi.fn()} onEnterBill={vi.fn()} onOpenCategories={vi.fn()} /></LanguageProvider>;
  const planned = () => screen.getByRole("region", { name: "Left in the budget" }).querySelector("dd")?.textContent;
  const { rerender } = render(budget(before));

  fireEvent.click(screen.getByRole("button", { name: "Edit plan" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Plan: Czynsz" }), { target: { value: "900" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save plan" })));

  expect(savePlanAction).toHaveBeenCalledWith({ month: "2026-12", amounts: [{ categoryId: 21, amountCents: 90_000 }] });
  expect(getToasts()).toEqual([]);
  expect(planned()).toBe("€0.00");
  expect(screen.getByRole("button", { name: "Save plan" })).toHaveProperty("disabled", true);
  expect(screen.getByRole("textbox", { name: "Plan: Czynsz" })).toHaveProperty("disabled", true);

  rerender(budget({ ...before, plan: [...zeroPlan.slice(0, 2), { categoryId: 21, amountCents: 90_000 }] }));

  expect(getToasts().map((toast) => typeof toast.message === "string" ? toast.message : toast.message("en"))).toEqual(["Plan saved."]);
  expect(planned()).toBe("€900.00");
  expect(screen.queryByRole("textbox", { name: "Plan: Czynsz" })).toBeNull();
});

it("keeps a second plan save open until its own refresh, even when the first save's wait runs out", async () => {
  vi.useFakeTimers();
  try {
    vi.mocked(savePlanAction).mockResolvedValue({ success: true, data: undefined });
    const plan = (czynszCents: number) => [{ categoryId: 11, amountCents: 0 }, { categoryId: 12, amountCents: 0 }, { categoryId: 21, amountCents: czynszCents }];
    const before: MoneyData = { ...HISTORY_MONTH, month: "2026-12", next: undefined, history: undefined, plan: plan(0) };
    const budget = (money: MoneyData) => <LanguageProvider initialLanguage="en"><MonthBudget money={money} onEdit={vi.fn()} onEnterBill={vi.fn()} onOpenCategories={vi.fn()} /></LanguageProvider>;
    const savePlan = async (euros: string) => {
      fireEvent.click(screen.getByRole("button", { name: "Edit plan" }));
      fireEvent.change(screen.getByRole("textbox", { name: "Plan: Czynsz" }), { target: { value: euros } });
      await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save plan" })));
    };
    const { rerender } = render(budget(before));

    await savePlan("900");
    rerender(budget({ ...before, plan: plan(90_000) }));
    await act(async () => vi.advanceTimersByTime(3000));
    await savePlan("950");
    await act(async () => vi.advanceTimersByTime(2500));

    expect(screen.getByRole("button", { name: "Save plan" })).toHaveProperty("disabled", true);
  } finally {
    vi.useRealTimers();
  }
});
