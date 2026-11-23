// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "@/lib/i18n/LanguageContext";
import { ValenciaLandingWorkspace } from "@/components/workspaces/ValenciaLandingWorkspace";
import { SpanishTaxSimulatorCard } from "./SpanishTaxSimulatorCard";

afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });

function SwitchLanguage() {
  const { setLanguage } = useLanguage();
  return <><button onClick={() => setLanguage("pl")}>Polski</button><button onClick={() => setLanguage("en")}>English</button></>;
}

function renderLanding() {
  render(<LanguageProvider initialLanguage="pl"><SwitchLanguage /><ValenciaLandingWorkspace selectedPartner="all" /></LanguageProvider>);
}

it("shows the paperwork steps in Polish and keeps a chosen status after switching language", () => {
  renderLanding();
  const telecom = screen.getByRole("combobox", { name: "Status: Hiszpańska karta SIM i światłowód w domu" });
  expect(screen.getByText("⏱️ Dni 1–3 po przyjeździe")).toBeTruthy();
  expect(screen.queryByText(/Post-Arrival/)).toBeNull();

  fireEvent.change(telecom, { target: { value: "completed" } });
  fireEvent.click(screen.getByRole("button", { name: "English" }));

  const english = screen.getByRole("combobox", { name: "Status: Spanish mobile SIM and home fibre internet" }) as HTMLSelectElement;
  expect(english.value).toBe("completed");
  expect(screen.getByText("1 of 7 (14%)")).toBeTruthy();
});

it("explains the Tasa 790 fee and the bank steps in Polish", () => {
  renderLanding();
  fireEvent.click(screen.getByRole("button", { name: "Wizyty i formularze" }));
  const dialog = screen.getByRole("dialog", { name: "Wizyty i formularze: zameldowanie i NIE Verde" });
  fireEvent.click(within(dialog).getByRole("button", { name: "3. Opłata Tasa 790-012" }));

  expect(within(dialog).getByText("Opłata: 12,00 € za osobę, razem 24,00 € (osoby: 2)")).toBeTruthy();
  expect(within(dialog).getByText("Zapłać opłatę w oddziale banku lub w bankomacie")).toBeTruthy();
  expect(within(dialog).getByText(/^Zapłać 12,00 € za osobę gotówką lub kartą/)).toBeTruthy();
  expect(within(dialog).queryByText(/Generar|total para|Authorized/)).toBeNull();
  expect(within(dialog).getByRole("button", { name: "Zamknij" })).toBeTruthy();
});

it("guides the SIP health card steps and health centre details in Polish", () => {
  renderLanding();
  fireEvent.click(screen.getByRole("button", { name: "Karta zdrowia SIP" }));
  const dialog = screen.getByRole("dialog", { name: "Karta zdrowia SIP: przychodnia i lekarz rodzinny" });

  expect(within(dialog).getByText("Zaświadczenie o zameldowaniu w Walencji (Certificado de Empadronamiento), wymagane")).toBeTruthy();
  expect(within(dialog).getByText("Uzyskaj numer ubezpieczenia społecznego (NAF)")).toBeTruthy();

  fireEvent.click(within(dialog).getByRole("button", { name: "Dalej: przychodnia i lekarz" }));
  expect(within(dialog).getByText("Od poniedziałku do piątku: 08:00–21:00")).toBeTruthy();
  expect(within(dialog).getAllByText("Rano").length).toBeGreaterThan(0);
  expect(within(dialog).queryByText(/Horario|Citas previas|Mañana|Proceed|Col:|Titular/)).toBeNull();
});

it("explains the RIVIA deadline, fees and vet steps in Polish", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-24T12:00:00Z"));
  renderLanding();
  fireEvent.click(screen.getByRole("button", { name: "Rejestr zwierząt RIVIA" }));
  const dialog = screen.getByRole("dialog", { name: "Rejestr zwierząt RIVIA (2 koty)" });

  expect(within(dialog).getByText("Zostało bardzo mało czasu: zarejestruj zwierzę u uprawnionego weterynarza. Pozostało dni: 5.")).toBeTruthy();
  expect(within(dialog).getByText("25,00 €")).toBeTruthy();
  expect(within(dialog).getByText("39,43 €")).toBeTruthy();
  expect(within(dialog).queryByText(/Días|Plazo|Llegada|Progreso|Trámite|Chapa|€25|Critical/)).toBeNull();

  fireEvent.click(within(dialog).getByRole("button", { name: "Kroki u weterynarza" }));
  expect(within(dialog).getByText("Weterynarz odczytuje mikroczip")).toBeTruthy();
  expect(within(dialog).getByText(/^Brak zaświadczenia o zameldowaniu/)).toBeTruthy();
});

it("explains IBAN mistakes and lists the bills to move in Polish", () => {
  renderLanding();
  fireEvent.click(screen.getByRole("button", { name: "Bank i polecenia zapłaty" }));
  const dialog = screen.getByRole("dialog", { name: "Bank w Hiszpanii i polecenia zapłaty (SEPA)" });

  fireEvent.change(within(dialog).getByLabelText("Numer konta w hiszpańskim banku (IBAN)"), { target: { value: "ES91 2100" } });
  expect(within(dialog).getByText("Hiszpański IBAN ma dokładnie 24 znaki (wpisano: 8).")).toBeTruthy();

  fireEvent.click(within(dialog).getByRole("button", { name: /^2\. / }));
  expect(within(dialog).getByText("Prąd i gaz")).toBeTruthy();
  expect(within(dialog).getByText("przeniesiono 0 z 6")).toBeTruthy();
  expect(within(dialog).queryByText(/migrated|Monthly|Pending routing|Secured|€\d/)).toBeNull();
});

it("shows official fees in the selected money format and says when there is no fee", () => {
  renderLanding();
  expect(screen.getByText("💶 Opłata: 12,00 €")).toBeTruthy();
  expect(screen.getAllByText("💶 Opłata: brak").length).toBeGreaterThan(0);
  expect(screen.queryByText(/€12/)).toBeNull();
});

it("explains the car registration steps and the 60-day Modelo 06 deadline in Polish", () => {
  renderLanding();
  fireEvent.click(screen.getByRole("button", { name: "Rejestracja auta (DGT)" }));
  const dialog = screen.getByRole("dialog", { name: "Rejestracja auta w Hiszpanii (DGT)" });

  expect(within(dialog).getByRole("button", { name: "Podgląd A4" })).toBeTruthy();
  expect(within(dialog).getByRole("button", { name: "Drukuj lub zapisz jako PDF" })).toBeTruthy();
  expect(within(dialog).getByText("Krok 4: Złóż Modelo 06, aby nie płacić podatku rejestracyjnego")).toBeTruthy();
  const firstStep = within(dialog).getByRole("button", { name: "Krok 1: oznacz jako zrobiony" });
  fireEvent.click(firstStep);
  expect(firstStep.getAttribute("aria-pressed")).toBe("true");
  expect(within(dialog).getByText("Kroki: 1 z 8")).toBeTruthy();

  fireEvent.click(within(dialog).getByRole("button", { name: "Termin 60 dni na Modelo 06" }));
  fireEvent.change(within(dialog).getByRole("slider", { name: "Dni od zameldowania (padrón)" }), { target: { value: "75" } });
  expect(within(dialog).getByText("Termin minął: obowiązuje podatek rejestracyjny (IEDMT) w wysokości 2730,00 €")).toBeTruthy();
  expect(within(dialog).queryByText(/100%|Days Left|Statutory|Exempt|Step \d/)).toBeNull();
});

it("uses a Polish decimal mark in the displayed tax percentage", () => {
  render(<LanguageProvider initialLanguage="pl"><SpanishTaxSimulatorCard initialGrossMonthly={3500} /></LanguageProvider>);
  expect(screen.getByText("27,1%")).toBeTruthy();
});
