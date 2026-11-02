// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { PetTransitStep } from "@/db/schema";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { deletePetTransitStepAction } from "@/app/actions";
import { PetTransitWorkspace } from "./PetTransitWorkspace";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ togglePetStepStatusAction: vi.fn(), updatePetTransitStepAction: vi.fn(), addPetTransitStepAction: vi.fn(), deletePetTransitStepAction: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

const STEP: PetTransitStep = { id: 7, stepCode: "rabies", title: "Rabies booster / Szczepienie", description: null, targetDate: "2026-11-20", completedDate: null, status: "in_progress", assignedTo: "Both", complianceRule: null, notes: null, sortOrder: 0 };

function renderPets(petSteps: PetTransitStep[]) {
  render(<LanguageProvider initialLanguage="pl"><PetTransitWorkspace petSteps={petSteps} selectedPartner="all" /></LanguageProvider>);
}

it("shows a pet step, its status and the travel rules in Polish and asks before deleting it", () => {
  renderPets([STEP]);
  expect(screen.getByRole("button", { name: "Oznacz jako zrobione: Rabies booster / Szczepienie" }).getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByText("W toku")).toBeTruthy();
  expect(screen.getByText("Termin: pt., 20 lis")).toBeTruthy();
  expect(screen.getByText("👤 Razem")).toBeTruthy();
  expect(screen.getByText(/^Zwierzęta do 10 kg/)).toBeTruthy();
  expect(screen.queryByText(/\\le|In Progress|Carrier Flight|Owner:|Target:/)).toBeNull();

  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: "Usuń: Rabies booster / Szczepienie" }));
  expect(confirm).toHaveBeenCalledWith("Usunąć „Rabies booster / Szczepienie”?");
  expect(deletePetTransitStepAction).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Dodaj krok" }));
  const dialog = screen.getByRole("dialog", { name: "Dodaj krok dla zwierząt" });
  expect(within(dialog).getByLabelText("Nazwa kroku (wymagana)")).toBeTruthy();
});

it("says there are no pet steps yet instead of showing an empty list", () => {
  renderPets([]);
  expect(screen.getByText("Nie ma jeszcze kroków. Dodaj pierwszy.")).toBeTruthy();
});
