// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { saveIncomeAction, saveIncomeSetupAction } from "@/app/money_actions";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { IncomeView, type IncomeData } from "./IncomeView";

vi.mock("@/app/money_actions", () => ({ saveIncomeAction: vi.fn(), saveIncomeSetupAction: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const INCOME: IncomeData = {
  month: "2026-11", latestRate: { rate: 4.4, date: "2026-11-23" }, splitBasis: "lastMonth", planCents: 300_000, balance: { today: "2026-11-24", checks: [], paidInPayments: [] }, payments: { partner: "Patryk", rows: [], changes: [] },
  setups: [
    { person: "Patryk", validFrom: "2026-01", taxForm: "ryczalt", currency: "PLN", ryczaltRatePercent: 12, socialZusCents: 192_676, healthCents: 83_058 },
    { person: "Marlena", validFrom: "2026-01", taxForm: "skala", currency: "PLN", ryczaltRatePercent: null, socialZusCents: 0, healthCents: 32_441 },
  ],
  entries: [
    { month: "2026-10", person: "Patryk", grossCents: 1_000_000, currency: "PLN", exchangeRate: null, costsCents: 0, socialZusCents: 0 },
    { month: "2026-10", person: "Marlena", grossCents: 1_000_000, currency: "PLN", exchangeRate: null, costsCents: 0, socialZusCents: 0 },
    { month: "2026-11", person: "Patryk", grossCents: 500_000, currency: "EUR", exchangeRate: 4.25, costsCents: 0, socialZusCents: 0 },
  ],
  warsawRent: [{ validFrom: "2026-01", rentCents: 0, adminFeeCents: 80_000, taxRatePercent: 8.5 }],
};
const renderIncome = (income = INCOME, language: "en" | "pl" = "en") => render(<LanguageProvider initialLanguage={language}><IncomeView income={income} /></LanguageProvider>);

it("edits a saved EUR entry in EUR after the setup moved to PLN, and says so", async () => {
  vi.mocked(saveIncomeAction).mockResolvedValue({ success: true, data: undefined });
  renderIncome();
  const [patryk] = screen.getAllByRole("region", { name: "Patryk" });

  expect(within(patryk).getByText("Saved in EUR")).toBeTruthy();
  expect(within(patryk).getByRole<HTMLInputElement>("textbox", { name: "Gross income (EUR)" }).value).toBe("5000.00");
  fireEvent.click(within(patryk).getByRole("button", { name: "Save income" }));

  await vi.waitFor(() => expect(saveIncomeAction).toHaveBeenCalledWith({ month: "2026-11", person: "Patryk", grossCents: 500_000, currency: "EUR", exchangeRate: 4.25, costsCents: 0, taxPaidCents: null }));
});

it("pre-fills a new skala month with last month's ZUS total, sends the total, and shows one ZUS line with its split", async () => {
  vi.mocked(saveIncomeAction).mockResolvedValue({ success: true, data: undefined });
  renderIncome();
  const [patryk, marlena] = [screen.getAllByRole("region", { name: "Patryk" })[0], screen.getAllByRole("region", { name: "Marlena" })[0]];

  expect(within(patryk).getByText("ZUS").nextElementSibling?.textContent?.replace(/\s/g, " ")).toBe("− PLN 2,757.34social PLN 1,926.76 · health PLN 830.58");
  expect(within(marlena).getByRole<HTMLInputElement>("textbox", { name: "ZUS paid in total (PLN)" }).value).toBe("900.00");
  fireEvent.change(within(marlena).getByRole("textbox", { name: "Gross income (PLN)" }), { target: { value: "8000" } });
  fireEvent.click(within(marlena).getByRole("button", { name: "Save income" }));

  await vi.waitFor(() => expect(saveIncomeAction).toHaveBeenCalledWith({ month: "2026-11", person: "Marlena", grossCents: 800_000, currency: "PLN", costsCents: 0, zusTotalCents: 90_000 }));
});

it("starts the tax paid field empty when the setup turns from skala to ryczałt, instead of keeping the typed ZUS total", () => {
  const { rerender } = renderIncome();
  const marlena = () => screen.getAllByRole("region", { name: "Marlena" })[0];
  fireEvent.change(within(marlena()).getByRole("textbox", { name: "ZUS paid in total (PLN)" }), { target: { value: "1000" } });

  const ryczalt = { ...INCOME, setups: INCOME.setups.map((setup) => setup.person === "Marlena" ? { ...setup, taxForm: "ryczalt" as const, ryczaltRatePercent: 12 } : setup) };
  rerender(<LanguageProvider initialLanguage="en"><IncomeView income={ryczalt} /></LanguageProvider>);

  expect(within(marlena()).getByRole<HTMLInputElement>("textbox", { name: "Tax actually paid (PLN)" }).value).toBe("");
});

it("shows an empty flat's building fee as an addition, without a double minus", () => {
  renderIncome();

  expect(screen.getByText("+ €181.82 (PLN 800.00)")).toBeTruthy();
});

it("shows what each person still has to pay against their target and fills the rest for the chosen person", () => {
  const payment = { id: 1, paidOn: "2026-11-20", forMonth: "2026-11", person: "Patryk" as const, amountCents: 50_000, note: null, enteredBy: "Patryk" as const,
    isDeleted: false, deletedAt: null, createdAt: "2026-11-20T09:00:00.000Z", clientRequestId: null, updatedAt: "2026-11-20T09:00:00.000Z",
    kind: "contribution" as const, amountPlnCents: null, exchangeRate: null };
  renderIncome({ ...INCOME, payments: { partner: "Marlena", rows: [payment], changes: [] } });

  expect(screen.getByText("Patryk: paid €500.00 · €804.54 still to pay")).toBeTruthy();
  expect(screen.getByText("Marlena: paid €0.00 · €1,877.28 still to pay")).toBeTruthy();
  const form = screen.getByRole("form", { name: "Add payment" });
  fireEvent.click(within(form).getByRole("radio", { name: "Patryk" }));
  fireEvent.click(within(form).getByRole("button", { name: "Pay the rest" }));
  expect(within(form).getByRole("textbox", { name: "Amount (€)" })).toHaveProperty("value", "804.54");
});

it("lists a forwarded Warsaw rent transfer in zł with its € and leaves Patryk's amount still to pay unchanged", () => {
  const payment = { id: 1, paidOn: "2026-11-20", forMonth: "2026-11", person: "Patryk" as const, amountCents: 50_000, note: null, enteredBy: "Patryk" as const,
    isDeleted: false, deletedAt: null, createdAt: "2026-11-20T09:00:00.000Z", clientRequestId: null, updatedAt: "2026-11-20T09:00:00.000Z",
    kind: "contribution" as const, amountPlnCents: null, exchangeRate: null };
  const rent = { ...payment, id: 2, amountCents: 79_545, kind: "warsawRent" as const, amountPlnCents: 350_000, exchangeRate: 4.4 };
  renderIncome({ ...INCOME, payments: { partner: "Patryk", rows: [payment, rent], changes: [] } });

  expect(screen.getByText("Patryk: paid €500.00 · €804.54 still to pay")).toBeTruthy();
  expect(screen.getByText("20/11 · Warsaw rent")).toBeTruthy();
  expect(screen.getByText("PLN 3,500.00 (€795.45)")).toBeTruthy();
});

it("shows how much Warsaw rent is still missing for the month and fills it with 'Forward the rest'", () => {
  const rent = { id: 2, paidOn: "2026-11-20", forMonth: "2026-11", person: "Patryk" as const, amountCents: 22_727, note: null, enteredBy: "Patryk" as const,
    isDeleted: false, deletedAt: null, createdAt: "2026-11-20T09:00:00.000Z", clientRequestId: null, updatedAt: "2026-11-20T09:00:00.000Z",
    kind: "warsawRent" as const, amountPlnCents: 100_000, exchangeRate: 4.4 };
  renderIncome({ ...INCOME, warsawRent: [{ validFrom: "2026-01", rentCents: 300_000, adminFeeCents: 80_000, taxRatePercent: 8.5 }], payments: { partner: "Patryk", rows: [rent], changes: [] } });
  const form = screen.getByRole("form", { name: "Add payment" });
  fireEvent.click(within(form).getByRole("radio", { name: "Warsaw rent" }));
  fireEvent.click(within(form).getByRole("button", { name: "Forward the rest" }));

  expect(screen.getByText("Warsaw rent: forwarded PLN 1,000.00 of PLN 1,945.00 · PLN 945.00 missing")).toBeTruthy();
  expect(within(form).getByRole("textbox", { name: "Amount (PLN)" })).toHaveProperty("value", "945.00");
});

it("offers no 'Pay the rest' once the payment is for another month than the one on screen", () => {
  renderIncome();
  const form = screen.getByRole("form", { name: "Add payment" });
  expect(within(form).getByRole("button", { name: "Pay the rest" })).toBeTruthy();

  fireEvent.change(within(form).getByLabelText("For month"), { target: { value: "2026-12" } });

  expect(within(form).queryByRole("button", { name: "Pay the rest" })).toBeNull();
});

it("clears a 'Pay the rest' amount when the person or month changes, but keeps a typed one", () => {
  renderIncome();
  const form = screen.getByRole("form", { name: "Add payment" });
  const amount = () => within(form).getByRole<HTMLInputElement>("textbox", { name: "Amount (€)" });

  fireEvent.click(within(form).getByRole("button", { name: "Pay the rest" }));
  fireEvent.click(within(form).getByRole("radio", { name: "Marlena" }));
  expect(amount().value).toBe("");

  fireEvent.click(within(form).getByRole("button", { name: "Pay the rest" }));
  fireEvent.change(within(form).getByLabelText("For month"), { target: { value: "2026-12" } });
  expect(amount().value).toBe("");

  fireEvent.change(amount(), { target: { value: "42" } });
  fireEvent.click(within(form).getByRole("radio", { name: "Patryk" }));
  expect(amount().value).toBe("42");
});

it("follows the amount still to pay after 'Pay the rest' when a payment changes before saving", () => {
  const payment = (amountCents: number) => ({ id: 1, paidOn: "2026-11-20", forMonth: "2026-11", person: "Patryk" as const, amountCents, note: null, enteredBy: "Patryk" as const,
    isDeleted: false, deletedAt: null, createdAt: "2026-11-20T09:00:00.000Z", clientRequestId: null, updatedAt: "2026-11-20T09:00:00.000Z",
    kind: "contribution" as const, amountPlnCents: null, exchangeRate: null });
  const income = (amountCents: number) => ({ ...INCOME, payments: { partner: "Patryk" as const, rows: [payment(amountCents)], changes: [] } });
  const view = renderIncome(income(50_000));
  const form = screen.getByRole("form", { name: "Add payment" });
  fireEvent.click(within(form).getByRole("button", { name: "Pay the rest" }));
  expect(within(form).getByRole("textbox", { name: "Amount (€)" })).toHaveProperty("value", "804.54");

  view.rerender(<LanguageProvider initialLanguage="en"><IncomeView income={income(60_000)} /></LanguageProvider>);

  expect(within(screen.getByRole("form", { name: "Add payment" })).getByRole("textbox", { name: "Amount (€)" })).toHaveProperty("value", "704.54");
});

it("keeps the balance check's paid-in pre-fill in step with a payment edited after the form opened", () => {
  const check = { id: 1, checkedOn: "2026-11-01", balanceCents: 100_000, paidInCents: 0 };
  const balance = (amountCents: number) => ({ today: "2026-11-24", checks: [check], paidInPayments: [{ paidOn: "2026-11-10", amountCents, isDeleted: false }] });
  const view = renderIncome({ ...INCOME, balance: balance(7_500) });
  const paidIn = () => screen.getByLabelText<HTMLInputElement>(/Contributions paid in since the last check/);
  expect(paidIn().value).toBe("75.00");

  view.rerender(<LanguageProvider initialLanguage="en"><IncomeView income={{ ...INCOME, balance: balance(8_000) }} /></LanguageProvider>);

  expect(paidIn().value).toBe("80.00");
});

it("leaves a new EUR rate empty to type and shows amounts without conversions when NBP cannot be reached", () => {
  const [patryk, marlena] = INCOME.setups;
  renderIncome({ ...INCOME, latestRate: undefined, month: "2026-12", splitBasis: "average12", setups: [{ ...patryk, currency: "EUR" }, marlena] }, "pl");

  const rate = within(screen.getAllByRole("region", { name: "Patryk" })[0]).getByRole<HTMLInputElement>("textbox", { name: "Kurs EUR/PLN" });
  expect(rate.value).toBe("");
  expect(rate.placeholder).toBe("kurs NBP niedostępny");
  expect(screen.getByText("kurs NBP niedostępny")).toBeTruthy();
  expect(screen.queryByText(/≈/)).toBeNull();
});

const typeRyczaltSetup = (total: string, health: string) => {
  const form = screen.getByRole("form", { name: "New setup row for Patryk" });
  fireEvent.change(within(form).getByRole("textbox", { name: "ZUS in total (PLN)" }), { target: { value: total } });
  fireEvent.change(within(form).getByRole("textbox", { name: "of which health (PLN)" }), { target: { value: health } });
  fireEvent.click(within(form).getByRole("button", { name: "Save setup row" }));
};

it("saves a ryczałt setup typed as the ZUS total and its health part as social = total − health", async () => {
  vi.mocked(saveIncomeSetupAction).mockResolvedValue({ success: true, data: undefined });
  renderIncome();

  typeRyczaltSetup("2757.34", "830.58");

  await vi.waitFor(() => expect(saveIncomeSetupAction).toHaveBeenCalledWith({ person: "Patryk", validFrom: "2026-11", taxForm: "ryczalt", currency: "PLN", ryczaltRatePercent: 12, socialZusCents: 192_676, healthCents: 83_058 }));
});

it("saves social ZUS 0 when the ZUS total is only the health part (the May 2026 ZUS holiday)", async () => {
  vi.mocked(saveIncomeSetupAction).mockResolvedValue({ success: true, data: undefined });
  renderIncome();

  typeRyczaltSetup("830.58", "830.58");

  await vi.waitFor(() => expect(saveIncomeSetupAction).toHaveBeenCalledWith(expect.objectContaining({ socialZusCents: 0, healthCents: 83_058 })));
});

it("refuses a ryczałt setup whose health part is above the ZUS total, before saving", () => {
  renderIncome();

  typeRyczaltSetup("800", "830.58");

  const form = screen.getByRole("form", { name: "New setup row for Patryk" });
  expect(within(form).getByRole<HTMLInputElement>("textbox", { name: "of which health (PLN)" }).validationMessage).toBe("Health can't be more than the ZUS total.");
  expect(saveIncomeSetupAction).not.toHaveBeenCalled();
});

it("saves the ryczałt setup once the ZUS total is raised above the health part that was refused", async () => {
  vi.mocked(saveIncomeSetupAction).mockResolvedValue({ success: true, data: undefined });
  renderIncome();
  typeRyczaltSetup("800", "830.58");
  const form = screen.getByRole("form", { name: "New setup row for Patryk" });

  fireEvent.change(within(form).getByRole("textbox", { name: "ZUS in total (PLN)" }), { target: { value: "2757.34" } });
  fireEvent.click(within(form).getByRole("button", { name: "Save setup row" }));

  await vi.waitFor(() => expect(saveIncomeSetupAction).toHaveBeenCalledWith(expect.objectContaining({ socialZusCents: 192_676, healthCents: 83_058 })));
});

it("pre-fills the ryczałt setup with the latest row's ZUS total and its health part", () => {
  renderIncome();
  const form = screen.getByRole("form", { name: "New setup row for Patryk" });

  expect(within(form).getByRole<HTMLInputElement>("textbox", { name: "ZUS in total (PLN)" }).value).toBe("2757.34");
  expect(within(form).getByRole<HTMLInputElement>("textbox", { name: "of which health (PLN)" }).value).toBe("830.58");
});

it.each([
  ["pl" as const, "Od 2026-01: Ryczałt 12 % · PLN · ZUS 2 757,34 zł (społeczny 1 926,76 zł · zdrowotna 830,58 zł)", "Od 2026-01: Skala podatkowa · PLN · zdrowotna min. 324,41 zł"],
  ["en" as const, "From 2026-01: Lump-sum tax (ryczałt) 12 % · PLN · ZUS PLN 2,757.34 (social PLN 1,926.76 · health PLN 830.58)", "From 2026-01: Tax scale · PLN · health min. PLN 324.41"],
])("lists a ryczałt setup row with the ZUS total and its split, and a skala row with the health minimum (%s)", (language, ryczaltRow, skalaRow) => {
  renderIncome(INCOME, language);

  expect(screen.getAllByRole("listitem").map((item) => item.textContent?.replace(/\s/g, " ")).filter((text) => text?.includes(" · ZUS ") || text?.includes(" min. "))).toEqual([ryczaltRow, skalaRow]);
});
