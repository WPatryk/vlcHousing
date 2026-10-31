// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "@/lib/i18n/LanguageContext";
import { SetupWizardModal } from "./SetupWizardModal";
import { SettingsModal } from "./SettingsModal";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { computeSavedTrip, DEFAULT_TRIP_SETTINGS, type TripSettings } from "@/lib/calculators/trip_settings";
import { updateRelocationProfileAction, saveSetupCoreAction } from "@/app/actions";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ updateRelocationProfileAction: vi.fn(), saveSetupCoreAction: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });

function plannerRefusal(settings: Partial<TripSettings>): string {
  try {
    computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, ...settings }, []);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error("Expected the planner to refuse the trip");
}

it("shows the missing city in the error summary in Polish without submitting", () => {
  render(<LanguageProvider initialLanguage="pl"><SettingsModal isOpen onClose={() => {}} profile={{ ...DEFAULT_RELOCATION_PROFILE, originCity: "" }} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Zapisz/ }));
  expect(screen.getByText("Wpisz miasto wyjazdu.")).toBeTruthy();
  expect(updateRelocationProfileAction).not.toHaveBeenCalled();
});

it("hides unexpected server details and explains how to check an uncertain save", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: "SQLITE_BUSY private diagnostic" });
  render(<LanguageProvider initialLanguage="pl"><SettingsModal isOpen onClose={() => {}} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Zapisz/ }));
  expect((await screen.findByRole("alert")).textContent).toBe("Nie udało się potwierdzić zapisu. Odśwież i sprawdź najnowsze dane przed kolejną próbą.");
  expect(screen.queryByText(/SQLITE_BUSY/)).toBeNull();
});

it("keeps the supported arrival-year range in the Polish explanation", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: plannerRefusal({ arrivalAt: "0001-01-01T15:00:00+01:00" }) });
  render(<LanguageProvider initialLanguage="pl"><SettingsModal isOpen onClose={() => {}} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Zapisz/ }));
  expect((await screen.findByRole("alert")).textContent).toBe("Wybierz datę przyjazdu z roku od 0100 do 9999.");
});

for (const [name, Modal, save, button] of [
  ["settings", SettingsModal, updateRelocationProfileAction, /Save changes/i],
  ["setup", SetupWizardModal, saveSetupCoreAction, /Set up your move/],
] as const) {
  it(`${name} explains a refused arrival and follows a mounted language switch`, async () => {
    vi.mocked(save).mockResolvedValue({ success: false, error: plannerRefusal({ pinnedAnchors: ["departure", "arrival"], departureAt: "2026-11-07T08:00:00+01:00" }) });
    function SwitchLanguage() {
      const { setLanguage } = useLanguage();
      return <><button onClick={() => setLanguage("pl")}>Polski</button><button onClick={() => setLanguage("en")}>English</button></>;
    }
    const view = render(<LanguageProvider initialLanguage="en"><SwitchLanguage /><Modal isOpen onClose={() => {}} /></LanguageProvider>);
    fireEvent.click(screen.getByRole("button", { name: button }));
    expect((await screen.findByRole("alert")).textContent).toBe("Arrival must be after departure. Choose a later arrival date. Nothing was saved.");
    fireEvent.click(screen.getByRole("button", { name: "Polski" }));
    expect(screen.getByRole("alert").textContent).toBe("Przyjazd musi być po wyjeździe. Wybierz późniejszą datę przyjazdu. Niczego nie zapisano.");
    view.rerender(<LanguageProvider initialLanguage="en"><SwitchLanguage /><Modal isOpen={false} onClose={() => {}} /></LanguageProvider>);
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    view.rerender(<LanguageProvider initialLanguage="en"><SwitchLanguage /><Modal isOpen onClose={() => {}} /></LanguageProvider>);
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: button }));
    expect((await screen.findByRole("alert")).textContent).toBe("Arrival must be after departure. Choose a later arrival date. Nothing was saved.");
  });
}

it("explains a trip that cannot fit the chosen days instead of an uncertain save", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: plannerRefusal({ days: 1 }) });
  render(<LanguageProvider><SettingsModal isOpen onClose={() => {}} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect((await screen.findByRole("alert")).textContent).toBe("The trip does not fit the selected dates, driving limits or booked stays. Review the plan in Road trip. Nothing was saved.");
});

it("updates field errors when the open settings change language", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: "Validation failed", fieldErrors: { originCity: ["Required"] } });
  function SwitchLanguage() {
    const { setLanguage } = useLanguage();
    return <button onClick={() => setLanguage("pl")}>Polski</button>;
  }
  render(<LanguageProvider><SwitchLanguage /><SettingsModal isOpen onClose={() => {}} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Enter the starting city.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Polski" }));
  expect(screen.getByText("Wpisz miasto wyjazdu.")).toBeTruthy();
  expect(screen.getByText("Sprawdź pola wskazane w komunikatach o błędach.")).toBeTruthy();
});
