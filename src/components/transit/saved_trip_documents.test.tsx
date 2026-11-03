// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { getTripStateAction } from "@/app/actions";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "@/lib/calculators/trip_settings";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { RoadTripEmergencyModal } from "./RoadTripEmergencyModal";
import { TransitPocketCardModal } from "./TransitPocketCardModal";

vi.mock("@/app/actions", () => ({ getTripStateAction: vi.fn() }));
afterEach(cleanup);

function result(routeId: "R1" | "R3") {
  const plan = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, activeRouteId: routeId }, []);
  return { success: true as const, data: { plan: { ...plan, speedCapKmh: plan.speedCapKmh ?? null, id: 1 as const, planVersion: 0, previousPlan: null, pinnedAnchors: plan.pinnedAnchors.join(","), updatedAt: "2026-10-26T10:00:00Z", updatedBy: null }, stays: [], checkins: [] } };
}

it("reloads saved route content on reopening and never falls back to demo data on failure", async () => {
  vi.mocked(getTripStateAction).mockResolvedValue(result("R1"));
  const onClose = vi.fn();
  const view = render(<TransitPocketCardModal isOpen onClose={onClose} />);
  await waitFor(() => expect(screen.getByRole("dialog").textContent).toContain("S8 + A4"));
  expect(screen.getByRole("dialog").textContent).not.toContain("CHF 40");
  view.rerender(<TransitPocketCardModal isOpen={false} onClose={onClose} />);
  vi.mocked(getTripStateAction).mockResolvedValue(result("R3"));
  view.rerender(<TransitPocketCardModal isOpen onClose={onClose} />);
  await waitFor(() => expect(screen.getByRole("dialog").textContent).toContain("CHF 40"));
  expect(screen.getByRole("dialog").textContent).toContain("112 / 117 / 118 / 144");
  expect(screen.getByRole("dialog").textContent).not.toContain("WI 9928X");
  view.rerender(<TransitPocketCardModal isOpen={false} onClose={onClose} />);
  vi.mocked(getTripStateAction).mockRejectedValue(new Error("offline"));
  view.rerender(<TransitPocketCardModal isOpen onClose={onClose} />);
  expect((await screen.findByRole("alert")).textContent).toContain("Could not load the saved trip");
  expect(screen.queryByText("CHF 40", { exact: false })).toBeNull();
});

it("prints the Polish emergency information with readable times and no English leftovers", async () => {
  vi.mocked(getTripStateAction).mockResolvedValue(result("R1"));
  render(<LanguageProvider initialLanguage="pl"><RoadTripEmergencyModal isOpen onClose={() => {}} /></LanguageProvider>);
  const dossier = await screen.findByTestId("emergency-dossier");
  const text = dossier.textContent ?? "";
  for (const leftover of ["PL_S8_A4", "bez zmian", "Police /", "tolls incomplete", "3PMSF: ", "yes / tak", "no / nie", "Unknown / Brak"]) expect(text).not.toContain(leftover);
  expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  expect(text).toContain("Droga przez Niemcy: A72 przez Chemnitz / Hof");
  expect(text).toContain("Francja: ceny opłat drogowych są niepełne i niesprawdzone.");
  expect(dossier.querySelector('time[datetime="2026-11-06T15:00:00+01:00"]')?.textContent).toBe("pt., 6 lis, 15:00");
  expect(screen.getByRole("button", { name: "Zamknij" })).toBeTruthy();
});

it("dates the English pocket card in the day-month-year format used across the app", async () => {
  vi.mocked(getTripStateAction).mockResolvedValue(result("R1"));
  render(<LanguageProvider initialLanguage="en"><TransitPocketCardModal isOpen onClose={() => {}} /></LanguageProvider>);
  await screen.findByText("Insurance policy number:");
  expect(screen.getByRole("dialog").textContent).toContain("Rabies vaccine valid until 20 May 2027");
});

it("labels the Polish pocket card and leaves missing car details to be written by hand", async () => {
  vi.mocked(getTripStateAction).mockResolvedValue(result("R1"));
  render(<LanguageProvider initialLanguage="pl"><TransitPocketCardModal isOpen onClose={() => {}} /></LanguageProvider>);
  await screen.findByText("Numer polisy:");
  const text = screen.getByRole("dialog").textContent ?? "";
  for (const english of ["Foldable", "PANEL 1", "Dog Name", "Travelers", "Rabies", "Fold along", "Green Card #", "Ref:"]) expect(text).not.toContain(english);
  expect(text).toContain("Brak w aplikacji – wpisz ręcznie");
  expect(text).toContain("Szczepienie na wściekliznę ważne do 20 maj 2027");
});
