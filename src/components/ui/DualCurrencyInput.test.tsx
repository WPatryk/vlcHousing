// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { DualCurrencyInput } from "./DualCurrencyInput";
import { formatNumber } from "@/lib/calculators/currency_converter";

afterEach(() => { cleanup(); localStorage.clear(); });

it("shows the converted amount and exchange rate with Polish decimals", () => {
  render(<LanguageProvider initialLanguage="pl"><DualCurrencyInput value={100} currency="EUR" exchangeRate={4.3} label="Kwota" onValueChange={() => {}} onCurrencyChange={() => {}} /></LanguageProvider>);
  expect(screen.getByText("≈ 430,00 zł")).toBeTruthy();
  expect(screen.getByText("1 EUR = 4,30 PLN")).toBeTruthy();
  expect(screen.getByRole("radiogroup", { name: "Kwota: Waluta" })).toBeTruthy();
  expect(formatNumber(12345.67, 2, "pl")).toBe("12\u00a0345,67");
  expect(formatNumber(12345.67, 2, "en")).toBe("12,345.67");
});
