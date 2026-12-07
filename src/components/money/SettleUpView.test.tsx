// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { SettleUpView } from "./SettleUpView";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("shows each currency's part without conversions when NBP cannot be reached", () => {
  render(<LanguageProvider initialLanguage="pl"><SettleUpView
    money={{ today: "2026-11-23", month: "2026-11", plan: [], categories: [], expenses: [], changes: [], quickCategoryIds: [], bills: [], billReminders: [], plannedThingsCents: 0 }}
    income={{ month: "2026-11", setups: [], entries: [], splitBasis: "average12", warsawRent: [], planCents: 0, balance: { today: "2026-11-14", checks: [], paidInPayments: [] }, payments: { partner: "Patryk", rows: [], changes: [] } }}
    settle={{ month: "2026-11",
      expenses: [{ id: 1, spentOn: "2026-11-20", paidBy: "Marlena", amountCents: 10_000, categoryId: 1, note: "Weterynarz", isDeleted: false }],
      closed: [{ month: "2026-11", shares: { Patryk: 0.68, Marlena: 0.32 } }],
      openingBalance: [{ id: 1, owedOn: "2026-11-14", owedBy: "Marlena", amountCents: 900_000, currency: "PLN", updatedAt: "" }],
      paybacks: [], changes: [], jointDebts: [], jointChanges: [],
    }}
  /></LanguageProvider>);

  expect(screen.getByText("Marlena oddaje Patrykowi 9 000,00 zł")).toBeTruthy();
  expect(screen.getByText("Patryk oddaje Marlenie 68,00 €")).toBeTruthy();
  expect(screen.getByText("kurs NBP niedostępny")).toBeTruthy();
  expect(screen.queryByText(/≈/)).toBeNull();
});

it("tells why a payback of 0 cannot be saved instead of doing nothing", () => {
  const reportValidity = vi.spyOn(HTMLFormElement.prototype, "reportValidity");
  render(<LanguageProvider initialLanguage="pl"><SettleUpView
    money={{ today: "2026-11-23", month: "2026-11", plan: [], categories: [], expenses: [], changes: [], quickCategoryIds: [], bills: [], billReminders: [], plannedThingsCents: 0 }}
    income={{ month: "2026-11", setups: [], entries: [], splitBasis: "average12", warsawRent: [], planCents: 0, balance: { today: "2026-11-14", checks: [], paidInPayments: [] }, payments: { partner: "Patryk", rows: [], changes: [] } }}
    settle={{ month: "2026-11", expenses: [], closed: [], openingBalance: [], paybacks: [], changes: [], jointDebts: [], jointChanges: [] }}
  /></LanguageProvider>);
  const form = screen.getByRole("form", { name: "Dodaj zwrot" });

  fireEvent.change(screen.getByRole("textbox", { name: "Kwota" }), { target: { value: "0" } });
  fireEvent.submit(form);

  expect(reportValidity.mock.contexts).toEqual([form]);
});

it("clears an earlier amount refusal when Wyrównaj fills in the owed amount", () => {
  vi.spyOn(HTMLFormElement.prototype, "reportValidity").mockReturnValue(false);
  render(<LanguageProvider initialLanguage="pl"><SettleUpView
    money={{ today: "2026-11-23", month: "2026-11", plan: [], categories: [], expenses: [], changes: [], quickCategoryIds: [], bills: [], billReminders: [], plannedThingsCents: 0 }}
    income={{ month: "2026-11", setups: [], entries: [], splitBasis: "average12", warsawRent: [], planCents: 0, balance: { today: "2026-11-14", checks: [], paidInPayments: [] }, payments: { partner: "Patryk", rows: [], changes: [] } }}
    settle={{ month: "2026-11", expenses: [], closed: [], openingBalance: [], paybacks: [], changes: [], jointChanges: [],
      jointDebts: [{ id: 1, kind: "purchase", paidOn: "2026-11-20", person: "Marlena", amountCents: 2_000, note: null, isDeleted: false, updatedAt: "" }] }}
  /></LanguageProvider>);
  const form = screen.getByRole("form", { name: "Dodaj wpis konta wspólnego" });
  const amount = screen.getByRole("textbox", { name: "Kwota (€)" }) as HTMLInputElement;

  fireEvent.change(amount, { target: { value: "0" } });
  fireEvent.submit(form);
  fireEvent.click(screen.getByRole("button", { name: "Wyrównaj: Marlena" }));

  expect(amount.value).toBe("20,00");
  expect(amount.validationMessage).toBe("");
});
