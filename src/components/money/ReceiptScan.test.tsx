// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { saveReceiptAction } from "@/app/money_actions";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import type { MoneyData } from "./ExpenseSheet";
import { ReceiptReview } from "./ReceiptScan";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/money_actions", () => ({ saveReceiptAction: vi.fn() }));
vi.mock("@/app/receipt_actions", () => ({ scanReceiptAction: vi.fn() }));
afterEach(cleanup);

const category = (id: number, name: string, parentId: number | null) => ({ id, name, parentId, sortOrder: id, isHidden: false });
const MONEY: MoneyData = {
  today: "2026-11-24", month: "2026-11", plan: [], expenses: [], changes: [], quickCategoryIds: [11], bills: [], billReminders: [], plannedThingsCents: 0,
  categories: [category(1, "Jedzenie", null), category(11, "Zakupy spożywcze", 1)],
};
const SCAN = {
  partner: "Patryk" as const,
  receipt: { shop: "Mercadona", date: "2026-11-20", totalCents: 445, lines: [{ text: "LECHE ENTERA", translation: "Mleko", amountCents: 445, categoryId: 11 }] },
};

it("locks the review while Zapisz is saving, so a change made then cannot be left out of the save", () => {
  vi.mocked(saveReceiptAction).mockReturnValue(new Promise(() => {}));
  render(<LanguageProvider initialLanguage="pl"><ReceiptReview money={MONEY} scan={SCAN} onClose={vi.fn()} /></LanguageProvider>);

  fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

  const controls = [screen.getByRole("textbox", { name: "Kwota" }), screen.getByRole("checkbox", { name: "Prywatne" }), screen.getByRole("button", { name: "Usuń: LECHE ENTERA" })];
  expect(controls.map((control) => control.matches(":disabled"))).toEqual([true, true, true]);
  expect(screen.getByRole("button", { name: "Zamknij" })).toHaveProperty("disabled", true);
  expect(screen.getByRole("button", { name: "Zapisz" }).closest("form")?.getAttribute("aria-busy")).toBe("true");
});
