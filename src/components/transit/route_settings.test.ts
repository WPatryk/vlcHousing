// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouteComparisonCards } from "./RouteComparisonCards";
import { TripSettingsPanel } from "./TripSettingsPanel";
import { DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";
import { CHECKIN_QUEUE_KEY } from "@/lib/pwa/checkin_queue";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";
import { ENTRY_LEG_PROGRESS_ERROR } from "@/lib/actions/trip_validation";
const actions = vi.hoisted(() => ({ saveTripSettingsAction: vi.fn(), updateRelocationProfileAction: vi.fn() }));
vi.mock("@/app/actions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); });
it("rejects a one-pin form before sending any write", async () => {
  render(React.createElement(LanguageProvider, null, React.createElement(TripSettingsPanel, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE })));
  fireEvent.click(screen.getByRole("button", { name: "Keep arrival fixed" }));
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Choose exactly two values to keep fixed. The app calculates the third.");
  expect(actions.saveTripSettingsAction).not.toHaveBeenCalled();
});
it("persists equipment and hotel rate with trip settings and vehicle inputs with the profile", async () => {
  actions.saveTripSettingsAction.mockResolvedValue({ success: true, data: { planVersion: 1 } });
  actions.updateRelocationProfileAction.mockResolvedValue({ success: true, data: { planVersion: 1 } });
  render(React.createElement(LanguageProvider, null, React.createElement(TripSettingsPanel, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE })));
  fireEvent.change(screen.getByLabelText("Usual hotel price (€ per night)"), { target: { value: "125" } });
  fireEvent.change(screen.getByLabelText("Winter tyres with the mountain and snowflake symbol (3PMSF)"), { target: { value: "yes" } });
  fireEvent.click(screen.getByLabelText("We carry snow socks or chains"));
  fireEvent.change(screen.getByLabelText("Fuel use (L/100 km)"), { target: { value: "9" } });
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  await waitFor(() => expect(actions.saveTripSettingsAction).toHaveBeenCalledWith(expect.objectContaining({ hotelNightRateEur: 125, equipment3pmsf: "yes", carriesSocksOrChains: true })));
  expect(actions.updateRelocationProfileAction).toHaveBeenCalledWith({ loadedConsumptionLPer100Km: 9, vehicleHeightWithBoxM: null });
});
it("blocks an entry-leg change when a local check-in is still queued", async () => {
  actions.saveTripSettingsAction.mockResolvedValue({ success: true, data: { planVersion: 1 } });
  actions.updateRelocationProfileAction.mockResolvedValue({ success: true, data: { planVersion: 1 } });
  localStorage.setItem("vlc-checkins-v1", JSON.stringify([{ id: "queued-check-in", routeKey: "R1:PL_S8_A4",
    input: { source: "tap", nodeId: "pl-warszawa", kmFromStart: 0, routeId: "R1", at: "2026-11-03T07:00:00+01:00" } }]));
  render(React.createElement(LanguageProvider, null, React.createElement(TripSettingsPanel, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE })));
  fireEvent.change(screen.getByLabelText("Road through Poland"), { target: { value: "PL_A2" } });
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  expect(actions.saveTripSettingsAction).not.toHaveBeenCalled();
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "The road through Poland cannot change after a position is saved. Send any waiting position updates and keep the original road. Nothing was saved.");
});
it.each(["en", "pl"] as const)("explains a server-blocked entry-leg change in %s without saving vehicle changes", async language => {
  localStorage.setItem("vlc_lang_pref", language);
  actions.saveTripSettingsAction.mockResolvedValue({ success: false, error: ENTRY_LEG_PROGRESS_ERROR });
  render(React.createElement(LanguageProvider, null, React.createElement(TripSettingsPanel, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE })));
  fireEvent.change(screen.getByLabelText(language === "en" ? "Road through Poland" : "Droga przez Polskę"), { target: { value: "PL_A2" } });
  fireEvent.click(screen.getByRole("button", { name: language === "en" ? "Save settings" : "Zapisz ustawienia" }));
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", language === "en"
    ? "The road through Poland cannot change after a position is saved. Send any waiting position updates and keep the original road. Nothing was saved."
    : "Po zapisaniu pozycji nie można zmienić drogi przez Polskę. Wyślij czekające aktualizacje pozycji i zostaw pierwotną drogę. Niczego nie zapisano.");
  expect(actions.updateRelocationProfileAction).not.toHaveBeenCalled();
});
it("renders four route comparisons and persists the selected route with existing settings", async () => {
  actions.saveTripSettingsAction.mockResolvedValue({ success: true, data: { planVersion: 1 } });
  render(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE, lockedStays: [], fxPlnEur: 4.3 })));
  expect(screen.getAllByRole("article")).toHaveLength(4);
  const r2 = screen.getByRole("article", { name: /R2/ });
  expect(within(r2).getByText("French tolls are not checked, so the full total is not known.")).toBeTruthy();
  fireEvent.click(within(r2).getByRole("button", { name: "Use this route" }));
  await waitFor(() => expect(actions.saveTripSettingsAction).toHaveBeenCalledWith({ ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R2", expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72", confirmRouteChange: false, expectedPlanVersion: 0 }));
  expect(screen.queryByText("Cheapest")).toBeNull();
});
it("asks before switching away from a route that has check-ins and saves nothing until confirmed", async () => {
  actions.saveTripSettingsAction.mockResolvedValue({ success: true, data: { planVersion: 1 } });
  render(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { settings: DEFAULT_TRIP_SETTINGS, profile: DEFAULT_RELOCATION_PROFILE, lockedStays: [], fxPlnEur: 4.3, hasCheckins: true })));
  fireEvent.click(within(screen.getByRole("article", { name: /R2/ })).getByRole("button", { name: "Use this route" }));
  expect(screen.getByRole("alertdialog").textContent).toContain("Progress starts again for this route. Saved positions are kept.");
  expect(actions.saveTripSettingsAction).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Keep current route" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(actions.saveTripSettingsAction).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole("article", { name: /R2/ })).getByRole("button", { name: "Use this route" }));
  fireEvent.click(screen.getByRole("button", { name: "Switch route" }));
  await waitFor(() => expect(actions.saveTripSettingsAction).toHaveBeenCalledWith({ ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R2", expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72", confirmRouteChange: true, expectedPlanVersion: 0 }));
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
  expect(screen.getAllByText("Does not fit these driving limits")).toHaveLength(4);
  expect(screen.queryByRole("button", { name: "Use this route" })).toBeNull();
});
it("reports unmet seasonal equipment and then unresolved applicability rather than certifying it", () => {
  const props = { profile: DEFAULT_RELOCATION_PROFILE, lockedStays: [], fxPlnEur: 4.3 };
  const { rerender } = render(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { ...props, settings: { ...DEFAULT_TRIP_SETTINGS, equipment3pmsf: "no" } })));
  expect(within(screen.getByRole("article", { name: /R2/ })).getByText("Does not meet the winter equipment rules for these dates")).toBeTruthy();
  rerender(React.createElement(LanguageProvider, null, React.createElement(RouteComparisonCards, { ...props, settings: { ...DEFAULT_TRIP_SETTINGS, equipment3pmsf: "no", carriesSocksOrChains: true } })));
  expect(within(screen.getByRole("article", { name: /R2/ })).getByText("Winter equipment rules not checked")).toBeTruthy();
});
it("keeps route cost copy in parity across Polish and English", () => {
  expect(Object.keys(translations.pl.routeCosts).sort()).toEqual(Object.keys(translations.en.routeCosts).sort());
  expect(translations.pl.routeCosts.tyreHelp).toContain("M+S");
});

it("keeps an old offline queue on its original connection before saving a shorter path", async () => {
  localStorage.setItem(CHECKIN_QUEUE_KEY, JSON.stringify([{ id: "old-queue", routeKey: "R1:PL_S8_A4",
    input: { source: "tap", nodeId: "de-hermsdorfer-kreuz", kmFromStart: 791.6, at: "2026-11-03T16:00:00Z" } }]));
  render(React.createElement(LanguageProvider, null, React.createElement(TripSettingsPanel, { settings: { ...DEFAULT_TRIP_SETTINGS, germanConnection: "hermsdorf" }, profile: DEFAULT_RELOCATION_PROFILE })));
  fireEvent.change(screen.getByLabelText("Road through Germany"), { target: { value: "a72" } });
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Keep the original road through Germany"));
  expect(actions.saveTripSettingsAction).not.toHaveBeenCalled();
});

it("hides the S8-only German connection control when the A2 entry is selected", () => {
  render(React.createElement(LanguageProvider, null, React.createElement(TripSettingsPanel, { settings: { ...DEFAULT_TRIP_SETTINGS, entryLeg: "PL_A2" }, profile: DEFAULT_RELOCATION_PROFILE })));
  expect(screen.queryByRole("combobox", { name: "Road through Germany" })).toBeNull();
});
