// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { saveSetupCoreAction } from "@/app/actions";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";
import { SetupWizardModal } from "./SetupWizardModal";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ saveSetupCoreAction: vi.fn() }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it.each(["en", "pl"] as const)("explains offline setup without sending a save in %s", async language => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  const onClose = vi.fn();
  render(<LanguageProvider initialLanguage={language}><SetupWizardModal isOpen onClose={onClose} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: language === "pl" ? "Zaplanuj przeprowadzkę" : "Set up your move" }));
  expect((await screen.findByRole("alert")).textContent).toBe(translations[language].tripSave.offline);
  expect(saveSetupCoreAction).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
});
