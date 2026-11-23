// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { SettleUpView } from "./SettleUpView";

afterEach(cleanup);

it("shows each currency's part without conversions when NBP cannot be reached", () => {
  render(<LanguageProvider initialLanguage="pl"><SettleUpView
    money={{ today: "2026-11-23", month: "2026-11", plan: [], categories: [], expenses: [], changes: [], quickCategoryIds: [] }}
    income={{ month: "2026-11", setups: [], entries: [], splitBasis: "average12", warsawRent: [], planCents: 0 }}
    settle={{
      expenses: [{ id: 1, spentOn: "2026-11-20", paidBy: "Marlena", amountCents: 10_000, categoryId: 1, note: "Weterynarz", isDeleted: false }],
      closed: [{ month: "2026-11", shares: { Patryk: 0.68, Marlena: 0.32 } }],
      openingBalance: [{ owedOn: "2026-11-14", owedBy: "Marlena", amountCents: 900_000, currency: "PLN" }],
      paybacks: [],
    }}
  /></LanguageProvider>);

  expect(screen.getByText("Marlena oddaje Patrykowi 9 000,00 zł")).toBeTruthy();
  expect(screen.getByText("Patryk oddaje Marlenie 68,00 €")).toBeTruthy();
  expect(screen.getByText("kurs NBP niedostępny")).toBeTruthy();
  expect(screen.queryByText(/≈/)).toBeNull();
});
