// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouteComparisonCards } from "./RouteComparisonCards";
import { TripSettingsPanel } from "./TripSettingsPanel";
import { DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";
const actions = vi.hoisted(() => ({ saveTripSettingsAction: vi.fn(), updateRelocationProfileAction: vi.fn() }));
vi.mock("@/app/actions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it("rejects a one-pin form before sending any write", async () => {
  render(React.createElement(LanguageProvider, null, React.createElement(TripSettingsPanel, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE })));
  fireEvent.click(screen.getByRole("button", { name: "Pin arrival" }));
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Pin exactly two anchors.");
  expect(actions.saveTripSettingsAction).not.toHaveBeenCalled();
});
it("persists equipment and hotel rate with trip settings and vehicle inputs with the profile", async () => {
  actions.saveTripSettingsAction.mockResolvedValue({ success: true });
  actions.updateRelocationProfileAction.mockResolvedValue({ success: true });
  render(React.createElement(LanguageProvider, null, React.createElement(TripSettingsPanel, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE })));
  fireEvent.change(screen.getByLabelText("Hotel default (EUR/night)"), { target: { value: "125" } });
  fireEvent.change(screen.getByLabelText("3PMSF tyres"), { target: { value: "yes" } });
  fireEvent.click(screen.getByLabelText("Carry snow socks or chains"));
  fireEvent.change(screen.getByLabelText("Consumption (L/100 km)"), { target: { value: "9" } });
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  await waitFor(() => expect(actions.saveTripSettingsAction).toHaveBeenCalledWith(expect.objectContaining({ hotelNightRateEur: 125, equipment3pmsf: "yes", carriesSocksOrChains: true })));
  expect(actions.updateRelocationProfileAction).toHaveBeenCalledWith({ loadedConsumptionLPer100Km: 9, vehicleHeightWithBoxM: null });
});
it("renders four route comparisons and persists the selected route with existing settings", async () => {
  actions.saveTripSettingsAction.mockResolvedValue({ success: true });
  render(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE, lockedStays: [], fxPlnEur: 4.3 })));
  expect(screen.getAllByRole("article")).toHaveLength(4);
  const r2 = screen.getByRole("article", { name: /R2/ });
  expect(within(r2).getByText("French tolls unverified; full total unavailable.")).toBeTruthy();
  fireEvent.click(within(r2).getByRole("button", { name: "Use this route" }));
  await waitFor(() => expect(actions.saveTripSettingsAction).toHaveBeenCalledWith({ ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R2", expectedRouteId: "R1", confirmRouteChange: false }));
  expect(screen.queryByText("Cheapest")).toBeNull();
});
it("asks before switching away from a route that has check-ins and saves nothing until confirmed", async () => {
  actions.saveTripSettingsAction.mockResolvedValue({ success: true });
  render(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE, lockedStays: [], fxPlnEur: 4.3, hasCheckins: true })));
  fireEvent.click(within(screen.getByRole("article", { name: /R2/ })).getByRole("button", { name: "Use this route" }));
  expect(screen.getByRole("alertdialog").textContent).toContain("Progress resets for this route; check-ins stay stored.");
  expect(actions.saveTripSettingsAction).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Keep current route" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(actions.saveTripSettingsAction).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole("article", { name: /R2/ })).getByRole("button", { name: "Use this route" }));
  fireEvent.click(screen.getByRole("button", { name: "Switch route" }));
  await waitFor(() => expect(actions.saveTripSettingsAction).toHaveBeenCalledWith({ ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R2", expectedRouteId: "R1", confirmRouteChange: true }));
});
it("asks for confirmation when the server finds progress added by the partner and reports a changed route", async () => {
  actions.saveTripSettingsAction.mockResolvedValueOnce({ success: false, error: "ROUTE_CHANGE_CONFIRMATION_REQUIRED" });
  render(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE, lockedStays: [], fxPlnEur: 4.3 })));
  fireEvent.click(within(screen.getByRole("article", { name: /R2/ })).getByRole("button", { name: "Use this route" }));
  await waitFor(() => expect(screen.getByRole("alertdialog")).toBeTruthy());
  actions.saveTripSettingsAction.mockResolvedValueOnce({ success: false, error: "The route was changed by your partner. Reload to see the current route." });
  await waitFor(() => expect((screen.getByRole("button", { name: "Switch route" }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "Switch route" }));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Your partner changed the route"));
});
it("shows infeasibility under tight limits and never offers to activate an infeasible route", () => {
  render(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { settings: { ...DEFAULT_TRIP_SETTINGS, maxDailyDrivingMinutes: 1 }, profile: DEFAULT_RELOCATION_PROFILE, lockedStays: [], fxPlnEur: 4.3 })));
  expect(screen.getAllByText("Not feasible with these limits")).toHaveLength(4);
  expect(screen.queryByRole("button", { name: "Use this route" })).toBeNull();
});
it("reports unmet seasonal equipment and then unresolved applicability rather than certifying it", () => {
  const props = { profile: DEFAULT_RELOCATION_PROFILE, lockedStays: [], fxPlnEur: 4.3 };
  const { rerender } = render(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { ...props, settings: { ...DEFAULT_TRIP_SETTINGS, equipment3pmsf: "no" } })));
  expect(within(screen.getByRole("article", { name: /R2/ })).getByText("Not compliant in this period")).toBeTruthy();
  rerender(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { ...props, settings: { ...DEFAULT_TRIP_SETTINGS, equipment3pmsf: "no", carriesSocksOrChains: true } })));
  expect(within(screen.getByRole("article", { name: /R2/ })).getByText("Compliance unverified")).toBeTruthy();
});
it("keeps route cost copy in parity across Polish and English", () => {
  expect(Object.keys(translations.pl.routeCosts).sort()).toEqual(Object.keys(translations.en.routeCosts).sort());
  expect(translations.pl.routeCosts.tyreHelp).toContain("M+S");
});
