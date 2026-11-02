// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { getToasts, resetToastStore } from "@/lib/ui/toast_store";
import { calculateHouseholdBudget } from "@/lib/calculators/currency_converter";
import { SpanishTaxSimulatorCard } from "@/components/landing/SpanishTaxSimulatorCard";
import { HouseholdCommandCard } from "./HouseholdCommandCard";
import { RunwaySettlementCard } from "./RunwaySettlementCard";
import { calculatePartnerSettlement } from "@/lib/calculators/relocation_runway";
import { RunwayExpenseModal } from "./RunwayExpenseModal";

afterEach(() => { cleanup(); resetToastStore(); localStorage.clear(); });

const LOW_NET_INCOME_EUR = 2000;
const lowIncomeBudget = calculateHouseholdBudget({
  patryk: { partner: "Patryk", regime: "flat_net", currency: "EUR", netAmount: LOW_NET_INCOME_EUR },
  marlena: { partner: "Marlena", regime: "flat_net", currency: "EUR", netAmount: 0 },
  warsawRental: { grossRent: 0, grossRentCurrency: "PLN", czynszAdminFee: 0, czynszAdminFeeCurrency: "PLN", ryczaltTaxRate: 0.085, includeInSolvency: false },
  valenciaMonthlyBurnAmount: 2000,
  valenciaMonthlyBurnCurrency: "EUR",
  patrykReservesAmount: 0,
  patrykReservesCurrency: "EUR",
  marlenaReservesAmount: 0,
  marlenaReservesCurrency: "EUR",
  jointReservesAmount: 0,
  jointReservesCurrency: "EUR",
  exchangeRate: 4.3,
});

it("does not claim the rent is within the 35% limit when it is above it", () => {
  render(<LanguageProvider initialLanguage="en">
    <HouseholdCommandCard budget={lowIncomeBudget} valenciaBurnAmount={2000} onValenciaBurnAmountChange={() => {}}
      valenciaBurnCurrency="EUR" onValenciaBurnCurrencyChange={() => {}} exchangeRate={4.3} onExchangeRateChange={() => {}} />
  </LanguageProvider>);
  expect(screen.getByText("Above the 35% limit")).toBeTruthy();
  expect(screen.queryByText("Within the 35% limit")).toBeNull();
  expect(screen.queryByText(/Approved/)).toBeNull();
});

it("confirms a new expense only after the save and explains a failed save", async () => {
  const onSave = vi.fn().mockRejectedValue(new Error("offline"));
  render(<LanguageProvider initialLanguage="pl">
    <RunwayExpenseModal isOpen onClose={() => {}} expense={null} exchangeRate={4.3} onSave={onSave} />
  </LanguageProvider>);
  fireEvent.change(screen.getByLabelText("Nazwa wydatku"), { target: { value: "Tłumaczenie przysięgłe" } });
  await act(async () => { fireEvent.submit(screen.getByRole("button", { name: "Zapisz zmiany" }).closest("form")!); });
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("alert").textContent).toBe("Nie udało się potwierdzić zapisu. Odśwież i sprawdź najnowsze dane przed kolejną próbą.");
  expect(getToasts().filter((toast) => toast.type === "success")).toEqual([]);
});

it("explains a missing expense name in Polish", () => {
  render(<LanguageProvider initialLanguage="pl">
    <RunwayExpenseModal isOpen onClose={() => {}} expense={null} exchangeRate={4.3} onSave={vi.fn()} />
  </LanguageProvider>);
  fireEvent.submit(screen.getByRole("button", { name: "Zapisz zmiany" }).closest("form")!);
  expect(screen.getByText("Wpisz nazwę (co najmniej 2 znaki).")).toBeTruthy();
  expect(screen.queryByText("Expense name is required (min 2 chars)")).toBeNull();
});

it("uses Polish decimal marks in the suggested income-based expense split", () => {
  render(<LanguageProvider initialLanguage="pl">
    <RunwaySettlementCard split={calculatePartnerSettlement([], 4.3, 50)} showPlnValues
      patrykNetIncomeEur={2000} marlenaNetIncomeEur={1000} />
  </LanguageProvider>);
  expect(screen.getByRole("button", { name: "Dopasuj do dochodów (66,7 / 33,3)" })).toBeTruthy();
});

it("uses a Polish decimal mark in the displayed tax percentage", () => {
  render(<LanguageProvider initialLanguage="pl"><SpanishTaxSimulatorCard initialGrossMonthly={3500} /></LanguageProvider>);
  expect(screen.getByText("27,1%")).toBeTruthy();
});
