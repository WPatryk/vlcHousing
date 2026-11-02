// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { upgradeTripConnectionAction } from "@/app/actions";
import { PLAN_CHANGED_ERROR } from "@/lib/actions/trip_validation";
import { DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { buildMockExpense } from "../../tests/fixtures/factories";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { resetToastStore } from "@/lib/ui/toast_store";
import { CommandCenterApp } from "./CommandCenterApp";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/actions", () => ({ upgradeTripConnectionAction: vi.fn() }));
afterEach(() => { cleanup(); resetToastStore(); localStorage.clear(); });

it.each([
  ["en", "Reload latest plan", "The trip was changed on another screen. Reload to see the latest plan before saving."],
  ["pl", "Wczytaj aktualny plan", "Plan podróży zmieniono na innym ekranie. Wczytaj aktualny plan przed zapisaniem zmian."],
] as const)("offers a reload in %s when a partner changes the plan during automatic connection adoption", async (language, reloadLabel, message) => {
  vi.mocked(upgradeTripConnectionAction).mockResolvedValue({ success: false, error: PLAN_CHANGED_ERROR });
  render(<LanguageProvider initialLanguage={language}><CommandCenterApp
    properties={[]} cargoBoxes={[]} milestones={[]} petSteps={[]} expenses={[]} neighborhoods={[]}
    initialProfile={DEFAULT_RELOCATION_PROFILE} planVersion={0}
    tripCostSettings={{ settings: { ...DEFAULT_TRIP_SETTINGS, germanConnection: null }, lockedStays: [] }}
  /></LanguageProvider>);
  await screen.findByRole("button", { name: reloadLabel });
  await screen.findByText(message);
});

it("shows the menu expense total with the euro sign after the amount in Polish", () => {
  render(<LanguageProvider initialLanguage="pl"><CommandCenterApp
    properties={[]} cargoBoxes={[]} milestones={[]} petSteps={[]} expenses={[buildMockExpense({ amountEur: 7338.4 })]} neighborhoods={[]}
    initialProfile={DEFAULT_RELOCATION_PROFILE} planVersion={0}
    tripCostSettings={{ settings: { ...DEFAULT_TRIP_SETTINGS, germanConnection: null }, lockedStays: [] }}
  /></LanguageProvider>);
  expect(screen.getAllByText("7338 €").length).toBeGreaterThan(0);
  expect(screen.queryByText("€7338")).toBeNull();
});
