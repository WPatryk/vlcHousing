// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "@/lib/i18n/LanguageContext";
import { SettingsModal } from "./SettingsModal";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { updateRelocationProfileAction } from "@/app/actions";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ updateRelocationProfileAction: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });

it("shows the pets count error in the error summary in Polish without submitting", () => {
  render(<LanguageProvider initialLanguage="pl"><SettingsModal isOpen onClose={() => {}} profile={{ ...DEFAULT_RELOCATION_PROFILE, petsCount: -1 }} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Zapisz/ }));
  expect(screen.getByText("Wpisz liczbę zwierząt: zero lub dodatnią liczbę całkowitą.")).toBeTruthy();
  expect(updateRelocationProfileAction).not.toHaveBeenCalled();
});

it("hides unexpected server details and explains how to check an uncertain save", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: "SQLITE_BUSY private diagnostic" });
  render(<LanguageProvider initialLanguage="pl"><SettingsModal isOpen onClose={() => {}} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Zapisz/ }));
  expect((await screen.findByRole("alert")).textContent).toBe("Nie udało się potwierdzić zapisu. Odśwież i sprawdź najnowsze dane przed kolejną próbą.");
  expect(screen.queryByText(/SQLITE_BUSY/)).toBeNull();
});

it("updates field errors when the open settings change language", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: "Validation failed", fieldErrors: { petsCount: ["Too small"] } });
  function SwitchLanguage() {
    const { setLanguage } = useLanguage();
    return <button onClick={() => setLanguage("pl")}>Polski</button>;
  }
  render(<LanguageProvider><SwitchLanguage /><SettingsModal isOpen onClose={() => {}} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Enter a whole number of pets, zero or more.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Polski" }));
  expect(screen.getByText("Wpisz liczbę zwierząt: zero lub dodatnią liczbę całkowitą.")).toBeTruthy();
  expect(screen.getByText("Sprawdź pola wskazane w komunikatach o błędach.")).toBeTruthy();
});
