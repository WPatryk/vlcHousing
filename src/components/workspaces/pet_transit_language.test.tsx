// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Pet, PetTransitStep } from "@/db/schema";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { deletePetTransitStepAction } from "@/app/actions";
import { getDefaultRiviaDossier } from "@/lib/calculators/rivia_registry";
import { RiviaTransferRequestPrintView } from "../landing/RiviaTransferRequestPrintView";
import { PetTransitWorkspace } from "./PetTransitWorkspace";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({
  togglePetStepStatusAction: vi.fn(), updatePetTransitStepAction: vi.fn(), addPetTransitStepAction: vi.fn(), deletePetTransitStepAction: vi.fn(),
  savePetTravelAction: vi.fn(), addPetAction: vi.fn(), editPetAction: vi.fn(), deletePetAction: vi.fn(),
}));
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.useRealTimers(); });

const STEP: PetTransitStep = { id: 7, stepCode: "rabies", title: "Rabies booster / Szczepienie", description: null, targetDate: "2026-11-20", completedDate: null, status: "in_progress", assignedTo: "Both", complianceRule: null, notes: null, sortOrder: 0, daysFromFlight: null, updatedAt: "" };
const TRAVEL = { flightOn: "2026-12-30", updatedAt: "2026-11-25T10:00:00.000Z" };
const CAT: Pet = { id: 1, name: "Kot", chipNumber: "616093900000001", chipOn: "2026-10-01", rabiesOn: "2026-12-10", rabiesValidUntil: "2027-12-10", isRabiesBooster: false, createdBy: "Marlena", createdAt: "", updatedAt: "" };

function renderPets(petSteps: PetTransitStep[], pets: Pet[] = []) {
  render(<LanguageProvider initialLanguage="pl"><PetTransitWorkspace petSteps={petSteps} pets={pets} travel={TRAVEL} /></LanguageProvider>);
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

it("dates a seeded step from the flight and says why the cat's rabies vaccine is not valid yet", () => {
  renderPets([{ ...STEP, targetDate: null, daysFromFlight: -2 }], [CAT]);

  expect(screen.getByText("Termin: pon., 28 gru")).toBeTruthy();
  expect(screen.getByText("Ważna dopiero od czw., 31 gru (21 dni po pierwszym szczepieniu)")).toBeTruthy();
});

it("explains the RIVIA deadline, fees and vet steps in Polish, counted from the flight", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-24T12:00:00Z"));
  renderPets([]);
  fireEvent.click(screen.getByRole("button", { name: "Rejestr zwierząt RIVIA" }));
  const dialog = screen.getByRole("dialog", { name: "Rejestr zwierząt RIVIA" });

  expect(within(dialog).getByText("Zostało bardzo mało czasu: zarejestruj zwierzę u uprawnionego weterynarza. Pozostało dni: 5.")).toBeTruthy();
  expect(within(dialog).getByText("25,00 €")).toBeTruthy();
  expect(within(dialog).getByText("39,43 €")).toBeTruthy();
  expect(within(dialog).queryByText(/Días|Plazo|Llegada|Progreso|Trámite|Chapa|€25|Critical/)).toBeNull();

  fireEvent.click(within(dialog).getByRole("button", { name: "Kroki u weterynarza" }));
  expect(within(dialog).getByText("Weterynarz odczytuje mikroczip")).toBeTruthy();
  expect(within(dialog).getByText(/^Brak zaświadczenia o zameldowaniu/)).toBeTruthy();
});

it("asks for the arrival date instead of crashing when it is cleared in the RIVIA window", () => {
  renderPets([]);
  fireEvent.click(screen.getByRole("button", { name: "Rejestr zwierząt RIVIA" }));
  const dialog = screen.getByRole("dialog", { name: "Rejestr zwierząt RIVIA" });

  fireEvent.change(within(dialog).getByLabelText(/Przyjazd do Walencji/), { target: { value: "" } });

  expect(within(dialog).getByText("Wybierz datę przylotu")).toBeTruthy();
});

it("names the cat in the RIVIA window when no pet is added yet", () => {
  renderPets([]);
  fireEvent.click(screen.getByRole("button", { name: "Rejestr zwierząt RIVIA" }));
  const dialog = screen.getByRole("dialog", { name: "Rejestr zwierząt RIVIA" });

  expect(within(dialog).getByText("Cały proces dla: Twój kot")).toBeTruthy();
});

it("leaves unknown pet fields blank on the RIVIA printout instead of stating them", () => {
  render(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("Marlena", "2026-12-30")} />);

  expect(screen.queryByText(/Sin esterilizar|Esterilizado|\(\)/)).toBeNull();
});
