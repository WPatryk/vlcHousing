// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Pet, PetTransitStep } from "@/db/schema";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { addPetAction, deletePetTransitStepAction, editPetAction } from "@/app/actions";
import { getDefaultRiviaDossier } from "@/lib/calculators/rivia_registry";
import { RiviaTransferRequestPrintView } from "../landing/RiviaTransferRequestPrintView";
import { PetTransitWorkspace } from "./PetTransitWorkspace";

HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.open = true; };
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({
  togglePetStepStatusAction: vi.fn(), updatePetTransitStepAction: vi.fn(), addPetTransitStepAction: vi.fn(), deletePetTransitStepAction: vi.fn(),
  savePetTravelAction: vi.fn(), addPetAction: vi.fn(), editPetAction: vi.fn().mockResolvedValue({ success: true }), deletePetAction: vi.fn(),
}));
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.clearAllMocks(); vi.useRealTimers(); });

const STEP: PetTransitStep = { id: 7, stepCode: "rabies", title: "Rabies booster / Szczepienie", description: null, targetDate: "2026-11-20", completedDate: null, status: "in_progress", assignedTo: "Both", complianceRule: null, notes: null, sortOrder: 0, daysFromFlight: null, updatedAt: "" };
const TRAVEL = { flightOn: "2026-12-30", updatedAt: "2026-11-25T10:00:00.000Z" };
const CAT: Pet = { id: 1, name: "Kot", chipNumber: "616093900000001", chipOn: "2026-10-01", rabiesOn: "2026-12-10", rabiesValidUntil: "2027-12-10", isRabiesBooster: false, createdBy: "Marlena", createdAt: "", updatedAt: "" };

function renderPets(petSteps: PetTransitStep[], pets: Pet[] = []) {
  return render(<LanguageProvider initialLanguage="pl"><PetTransitWorkspace petSteps={petSteps} pets={pets} travel={TRAVEL} /></LanguageProvider>);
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

it("asks before Esc throws away a changed pet step, and closes an untouched new step at once", () => {
  renderPets([STEP]);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: "Edytuj: Rabies booster / Szczepienie" }));
  const title = within(screen.getByRole("dialog", { name: "Edytuj krok: Rabies booster / Szczepienie" })).getByLabelText("Nazwa kroku (wymagana)");

  fireEvent.change(title, { target: { value: "Szczepienie" } });
  fireEvent.keyDown(title, { key: "Escape" });

  expect(confirm).toHaveBeenCalledWith("Odrzucić zmiany?");
  expect(screen.getByRole("dialog", { name: "Edytuj krok: Rabies booster / Szczepienie" })).toBeTruthy();

  confirm.mockClear();
  fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));
  fireEvent.click(screen.getByRole("button", { name: "Dodaj krok" }));
  fireEvent.keyDown(screen.getByRole("dialog", { name: "Dodaj krok dla zwierząt" }), { key: "Escape" });

  expect(confirm).not.toHaveBeenCalled();
  expect(screen.queryByRole("dialog", { name: "Dodaj krok dla zwierząt" })).toBeNull();
});

it("says there are no pet steps yet instead of showing an empty list", () => {
  renderPets([]);
  expect(screen.getByText("Nie ma jeszcze kroków. Dodaj pierwszy.")).toBeTruthy();
});

it("dates a seeded step from the flight and says why the cat's rabies vaccine is not valid yet", () => {
  renderPets([{ ...STEP, targetDate: null, daysFromFlight: -2 }], [CAT]);

  expect(screen.getByText("Termin: pon., 28 gru")).toBeTruthy();
  expect(screen.getByText("ważne dopiero od czw., 31 gru (21 dni po pierwszym szczepieniu)")).toBeTruthy();
});

it("explains the RIVIA deadline, fees and vet steps in Polish, counted from the flight", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-24T12:00:00Z"));
  renderPets([]);
  fireEvent.click(screen.getByRole("button", { name: "Rejestr zwierząt RIVIA" }));
  const dialog = screen.getByRole("dialog", { name: "Rejestr zwierząt RIVIA" });

  expect(within(dialog).getByText("Zostało bardzo mało czasu: zarejestruj zwierzę u uprawnionego weterynarza. Pozostało dni: 5.")).toBeTruthy();
  expect(within(dialog).getAllByText("25,00 €")).toHaveLength(2);
  expect(within(dialog).queryByText(/14,43|39,43|Censo|psa/)).toBeNull();
  expect(within(dialog).queryByText(/Días|Plazo|Llegada|Progreso|Trámite|Chapa|€25|Critical/)).toBeNull();

  fireEvent.click(within(dialog).getByRole("button", { name: "Kroki u weterynarza" }));
  expect(within(dialog).getByText("Weterynarz odczytuje mikroczip")).toBeTruthy();
  expect(within(dialog).getByText(/^Zabierz do weterynarza zaświadczenie o zameldowaniu/)).toBeTruthy();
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
  render(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("2026-12-30")} />);

  expect(screen.queryByText(/Sin esterilizar|Esterilizado|\(\)/)).toBeNull();
});

it("prints blank owner lines on the RIVIA printout instead of an invented name, ID, phone or address", () => {
  render(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("2026-12-30")} />);

  expect(screen.queryByText(/EK4829104|611 234 567|Salvador Abril|example\.com|Ruzafa - |Marlena/)).toBeNull();
  expect(screen.getByText("Fdo.: __________")).toBeTruthy();
});

it("prints the booster line only when the vaccine covers the arrival date", () => {
  const booster = { ...CAT, isRabiesBooster: true };
  const { rerender } = render(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("2026-12-30", { ...booster, rabiesOn: null, rabiesValidUntil: null })} />);
  expect(screen.queryByText("Booster Activo en Vigor")).toBeNull();

  rerender(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("2026-12-30", { ...booster, rabiesOn: "2025-12-10", rabiesValidUntil: "2026-12-29" })} />);
  expect(screen.queryByText("Booster Activo en Vigor")).toBeNull();

  rerender(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("", booster)} />);
  expect(screen.queryByText("Booster Activo en Vigor")).toBeNull();
});

it("saves a pet with the version its sheet opened with, so a change made meanwhile is refused", () => {
  const { rerender } = renderPets([], [CAT]);
  fireEvent.click(screen.getByRole("button", { name: "Dane zwierzęcia: Kot" }));
  rerender(<LanguageProvider initialLanguage="pl"><PetTransitWorkspace petSteps={[]} pets={[{ ...CAT, updatedAt: "2026-11-25T11:00:00Z" }]} travel={TRAVEL} /></LanguageProvider>);

  fireEvent.click(within(screen.getByRole("dialog", { name: "Edytuj: Kot" })).getByRole("button", { name: "Zapisz zmiany" }));

  expect(editPetAction).toHaveBeenCalledWith(expect.objectContaining({ id: 1, updatedAt: "" }));
});

it("keeps editing the opened pet when the other partner deletes it meanwhile, so the save is refused instead of adding a copy", () => {
  const { rerender } = renderPets([], [CAT]);
  fireEvent.click(screen.getByRole("button", { name: "Dane zwierzęcia: Kot" }));
  rerender(<LanguageProvider initialLanguage="pl"><PetTransitWorkspace petSteps={[]} pets={[]} travel={TRAVEL} /></LanguageProvider>);

  fireEvent.click(within(screen.getByRole("dialog", { name: "Edytuj: Kot" })).getByRole("button", { name: "Zapisz zmiany" }));

  expect(editPetAction).toHaveBeenCalledWith(expect.objectContaining({ id: 1, updatedAt: "" }));
  expect(addPetAction).not.toHaveBeenCalled();
});

it("prints the arrival date picked in the RIVIA window, and a blank line once it is cleared", () => {
  renderPets([]);
  fireEvent.click(screen.getByRole("button", { name: "Rejestr zwierząt RIVIA" }));
  const dialog = screen.getByRole("dialog", { name: "Rejestr zwierząt RIVIA" });
  fireEvent.change(within(dialog).getByLabelText(/Przyjazd do Walencji/), { target: { value: "2027-01-10" } });

  fireEvent.click(within(dialog).getByRole("button", { name: "Wniosek RIVIA (A4)" }));
  expect(within(dialog).getByText("Llegada: 2027-01-10")).toBeTruthy();

  fireEvent.click(within(dialog).getByRole("button", { name: "Termin 30 dni" }));
  fireEvent.change(within(dialog).getByLabelText(/Przyjazd do Walencji/), { target: { value: "" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Wniosek RIVIA (A4)" }));
  expect(within(dialog).getByText("Llegada: __________")).toBeTruthy();

  fireEvent.click(within(dialog).getByRole("button", { name: "Podgląd A4" }));
  expect(screen.getAllByText("Llegada: __________")).toHaveLength(2);
});

it("states the chip order and booster on the RIVIA printout only when the cat's dates show them", () => {
  const { rerender } = render(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("2026-12-30")} />);
  expect(screen.queryByText(/Conforme|Booster Activo/)).toBeNull();

  rerender(<RiviaTransferRequestPrintView data={getDefaultRiviaDossier("2026-12-30", { ...CAT, isRabiesBooster: true })} />);
  expect(screen.getByText("Posterior a Microchip (Conforme)")).toBeTruthy();
  expect(screen.getByText("Booster Activo en Vigor")).toBeTruthy();
});
