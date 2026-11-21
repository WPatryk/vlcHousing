// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { buildMockExpense } from "../../tests/fixtures/factories";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { resetToastStore } from "@/lib/ui/toast_store";
import { CommandCenterApp } from "./CommandCenterApp";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({}));
afterEach(() => { cleanup(); resetToastStore(); localStorage.clear(); });

function renderApp(language: "en" | "pl", expenses = [buildMockExpense({ amountEur: 7338.4 })]) {
  return render(<LanguageProvider initialLanguage={language}><CommandCenterApp
    milestones={[]} petSteps={[]} expenses={expenses}
    initialProfile={DEFAULT_RELOCATION_PROFILE} planVersion={0}
    tripCostSettings={{ settings: DEFAULT_TRIP_SETTINGS, lockedStays: [] }}
  /></LanguageProvider>);
}

it("shows the menu expense total with the euro sign after the amount in Polish", () => {
  renderApp("pl");
  expect(screen.getAllByText("7338 €").length).toBeGreaterThan(0);
  expect(screen.queryByText("€7338")).toBeNull();
});

it("offers only the tasks, money, pets and papers sections after the relocation sections were removed", () => {
  renderApp("en");
  const selected = screen.getAllByRole("tab").map((tab) => tab.getAttribute("aria-selected"));
  expect(selected).toEqual(["true", "false", "false", "false"]);
  expect(screen.queryByRole("tab", { name: /Road Trip|Housing|Cargo|Warsaw/i })).toBeNull();
});
