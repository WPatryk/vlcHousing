// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { SettingsModal } from "./SettingsModal";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { updateRelocationProfileAction } from "@/app/actions";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ updateRelocationProfileAction: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });

it("shows the missing city beside the field in Polish without submitting", () => {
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
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: "arrivalAt lies outside the years 0100-9999 the planner can represent" });
  render(<LanguageProvider initialLanguage="pl"><SettingsModal isOpen onClose={() => {}} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Zapisz/ }));
  expect((await screen.findByRole("alert")).textContent).toBe("Wybierz datę przyjazdu z roku od 0100 do 9999.");
});
