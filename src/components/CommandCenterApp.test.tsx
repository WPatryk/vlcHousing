// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { resetToastStore } from "@/lib/ui/toast_store";
import { CommandCenterApp } from "./CommandCenterApp";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({}));
vi.mock("@/app/money_actions", () => ({}));
vi.mock("@/app/todo_actions", () => ({}));
vi.mock("@/app/papers_actions", () => ({}));
vi.mock("@/app/idea_actions", () => ({}));
afterEach(() => { cleanup(); resetToastStore(); localStorage.clear(); });

const todayHeading = () => screen.getByRole("heading", { level: 1, name: "Today" });

function renderApp() {
  return render(<LanguageProvider initialLanguage="en"><CommandCenterApp
    todos={{ today: "2026-11-24", todos: [], items: [] }} papers={{ today: "2026-11-24", papers: [], items: [] }} events={[]} petSteps={[]}
    ideas={[]} restaurants={[]} films={[]} pets={[]} petTravel={{ flightOn: "2026-12-30", updatedAt: "" }}
    money={{ today: "2026-11-01", month: "2026-11", plan: [], categories: [], expenses: [], changes: [], quickCategoryIds: [], bills: [], billReminders: [], plannedThingsCents: 0 }}
    income={{ month: "2026-11", setups: [], entries: [], splitBasis: "average12", warsawRent: [], planCents: 0, balance: { today: "2026-11-14", checks: [], paidInPayments: [] }, payments: { partner: "Patryk", rows: [], changes: [] } }}
    settle={{ month: "2026-11", expenses: [], closed: [], openingBalance: [], paybacks: [], changes: [], jointDebts: [], jointChanges: [] }}
  /></LanguageProvider>);
}

it("opens on Today and offers only the Casita sections after the relocation sections were removed", () => {
  renderApp();
  const sections = screen.getByRole("navigation", { name: "Sections" });
  const items = within(sections).getAllByRole("button");
  expect(items.map((item) => item.textContent)).toEqual(
    ["Today", "Money", "Shopping", "Calendar", "What’s on?", "Documents", "Pets", "Settings"],
  );
  expect(items.map((item) => item.getAttribute("aria-current"))).toEqual(
    ["page", null, null, null, null, null, null, null],
  );
  expect(todayHeading().tagName).toBe("H1");
});

it("falls back to Today when an old link names a built-in object property as its tab", () => {
  window.history.replaceState({}, "", "/?tab=constructor");
  renderApp();
  expect(todayHeading().tagName).toBe("H1");
});

it("shows the saved flight date again after the server sends a newer one", () => {
  const app = (flightOn: string) => <LanguageProvider initialLanguage="en"><CommandCenterApp
    todos={{ today: "2026-11-24", todos: [], items: [] }} papers={{ today: "2026-11-24", papers: [], items: [] }} events={[]} petSteps={[]}
    ideas={[]} restaurants={[]} films={[]} pets={[]} petTravel={{ flightOn, updatedAt: "" }}
    money={{ today: "2026-11-01", month: "2026-11", plan: [], categories: [], expenses: [], changes: [], quickCategoryIds: [], bills: [], billReminders: [], plannedThingsCents: 0 }}
    income={{ month: "2026-11", setups: [], entries: [], splitBasis: "average12", warsawRent: [], planCents: 0, balance: { today: "2026-11-14", checks: [], paidInPayments: [] }, payments: { partner: "Patryk", rows: [], changes: [] } }}
    settle={{ month: "2026-11", expenses: [], closed: [], openingBalance: [], paybacks: [], changes: [], jointDebts: [], jointChanges: [] }}
  /></LanguageProvider>;
  window.history.replaceState({}, "", "/?tab=pets");
  const { rerender } = render(app("2026-12-30"));
  rerender(app("2027-01-04"));

  expect(screen.getByLabelText<HTMLInputElement>("Flight date").value).toBe("2027-01-04");
});
