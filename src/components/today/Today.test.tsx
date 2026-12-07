// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { listShoppingAction } from "@/app/shopping_actions";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import type { MoneyData } from "../money/ExpenseSheet";
import type { IncomeData } from "../money/IncomeView";
import { MonthBudget } from "../money/MonthBudget";
import { SettleUpView, type SettleData } from "../money/SettleUpView";
import { Today } from "./Today";

vi.mock("@/app/money_actions", () => ({}));
vi.mock("@/app/shopping_actions", () => ({ listShoppingAction: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); });

const LEFT = "376,55 €";
const HISTORY_SPENT = "1 234,56 zł";
const SETTLE_LINES =["Patryk oddaje Marlenie 68,00 €", "Marlena oddaje Patrykowi 9 000,00 zł", "kurs NBP niedostępny"];
const SHOPPING_TEXT = "Do kupienia: 6 · Kupione dziś: 0Mleko · Chleb · Jajka · Masło · Ser +1 więcejOtwórz listę zakupów";

const category = (id: number, name: string, parentId: number | null) => ({ id, name, parentId, sortOrder: id, isHidden: false });
const MONEY: MoneyData = {
  today: "2026-11-23", month: "2026-11", plan: [{ categoryId: 11, amountCents: 50_000 }], changes: [], quickCategoryIds: [], bills: [], plannedThingsCents: 0,
  categories: [category(1, "Jedzenie", null), category(11, "Zakupy spożywcze", 1)],
  expenses: [{ id: 1, amountCents: 12_345, categoryId: 11, spentOn: "2026-11-20", note: null, paidBy: "joint", enteredBy: "Patryk", isDeleted: false, deletedAt: null,
    createdAt: "", updatedAt: "", clientRequestId: null, billId: null, billDueOn: null }],
  billReminders: [{ billId: 1, dueOn: "2026-11-25", name: "Internet", categoryId: 11, paidBy: "joint" }],
};
const INCOME: IncomeData = { month: "2026-11", setups: [], entries: [], splitBasis: "average12", warsawRent: [], planCents: 0, balance: { today: "2026-11-14", checks: [], paidInPayments: [] }, payments: { partner: "Patryk", rows: [], changes: [] } };
const SETTLE: SettleData = {
  month: "2026-11",
  expenses: [{ id: 1, spentOn: "2026-11-20", paidBy: "Marlena", amountCents: 10_000, categoryId: 1, note: "Weterynarz", isDeleted: false }],
  closed: [{ month: "2026-11", shares: { Patryk: 0.68, Marlena: 0.32 } }],
  openingBalance: [{ id: 1, owedOn: "2026-11-14", owedBy: "Marlena", amountCents: 900_000, currency: "PLN", updatedAt: "" }],
  paybacks: [], changes: [], jointDebts: [], jointChanges: [],
};
const ITEMS = ["Mleko", "Chleb", "Jajka", "Masło", "Ser", "Pomidory"].map((name, index) => ({
  id: `item-${index}`, name, amount: null, shop: null, boughtAt: null, boughtBy: null, createdBy: "Patryk" as const, createdAt: "", updatedAt: "",
}));

const settleLines = (scope: HTMLElement) => [...scope.querySelectorAll(".settle-total, .meter-note")].map((line) => line.textContent);
const leftAmount = () => screen.getByRole("region", { name: "Zostało w budżecie" }).querySelector(".figure")?.textContent;

async function renderToday({ onEnterBill = vi.fn(), money = MONEY, settle = SETTLE } = {}) {
  vi.mocked(listShoppingAction).mockResolvedValue({ success: true, data: { items: ITEMS, shops: [], usual: [], things: [] } });
  render(<LanguageProvider initialLanguage="pl"><Today today="2026-11-23" sources={{ events: [], todos: [], bills: [], ideas: [], papers: [], petSteps: [], flightOn: "2026-12-30" }}
    money={money} income={INCOME} settle={settle} onOpen={vi.fn()} onEnterBill={onEnterBill} onOpenMoney={vi.fn()} onNavigate={vi.fn()} /></LanguageProvider>);
  await screen.findByText(/Mleko/);
}

it("shows the same amount left as Budżet miesiąca", async () => {
  await renderToday();
  expect(leftAmount()).toBe(LEFT);
  cleanup();

  render(<LanguageProvider initialLanguage="pl"><MonthBudget money={MONEY} onEdit={vi.fn()} onEnterBill={vi.fn()} onOpenCategories={vi.fn()} /></LanguageProvider>);
  expect(leftAmount()).toBe(LEFT);
});

it("shows an Excel month's spending in zł like Budżet miesiąca", async () => {
  const historyMoney = { ...MONEY, history: [{ categoryId: 11, amountCents: 123_456 }] };
  const spent = () => screen.getByRole("region", { name: "Wydano" }).querySelector(".figure")?.textContent;
  await renderToday({ money: historyMoney });
  expect(spent()).toBe(HISTORY_SPENT);
  cleanup();

  render(<LanguageProvider initialLanguage="pl"><MonthBudget money={historyMoney} onEdit={vi.fn()} onEnterBill={vi.fn()} onOpenCategories={vi.fn()} /></LanguageProvider>);
  expect(spent()).toBe(HISTORY_SPENT);
});

it("opens the bill the reminder names", async () => {
  const onEnterBill = vi.fn();
  await renderToday({ onEnterBill });
  fireEvent.click(screen.getByRole("button", { name: /Internet/ }));
  expect(onEnterBill).toHaveBeenCalledWith(MONEY.billReminders[0]);
});

it("shows the same balance as Rozliczenie", async () => {
  await renderToday();
  expect(settleLines(screen.getByRole("article", { name: "Rozliczenie" }))).toEqual(SETTLE_LINES);
  cleanup();

  render(<LanguageProvider initialLanguage="pl"><SettleUpView money={MONEY} income={INCOME} settle={SETTLE} /></LanguageProvider>);
  expect(settleLines(screen.getByRole("region", { name: "Saldo" }))).toEqual(SETTLE_LINES);
});

it("shows what someone owes the joint account under the balance, the same as Rozliczenie, and hides a person at 0", async () => {
  const joint = (id: number, kind: "purchase" | "repayment", person: "Patryk" | "Marlena", amountCents: number) =>
    ({ id, kind, paidOn: "2026-11-20", person, amountCents, note: null, isDeleted: false, updatedAt: "" });
  const settle = { ...SETTLE, jointDebts: [joint(1, "purchase", "Marlena", 1_977), joint(2, "purchase", "Patryk", 1_000), joint(3, "repayment", "Patryk", 1_000)] };
  const jointLines = (scope: HTMLElement) => [...scope.querySelectorAll(".settle-joint")].map((line) => line.textContent);
  await renderToday({ settle });
  expect(jointLines(screen.getByRole("article", { name: "Rozliczenie" }))).toEqual(["Marlena oddaje na konto wspólne: 19,77\u00a0€"]);
  cleanup();

  render(<LanguageProvider initialLanguage="pl"><SettleUpView money={MONEY} income={INCOME} settle={settle} /></LanguageProvider>);
  expect(jointLines(screen.getByRole("region", { name: "Saldo" }))).toEqual(["Marlena oddaje na konto wspólne: 19,77\u00a0€"]);
});

it("lists the first five open items and how many more there are", async () => {
  await renderToday();
  expect(screen.getByRole("article", { name: "Lista zakupów" }).textContent).toContain(SHOPPING_TEXT);
});
