// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { getDefaultSipDossier } from "@/lib/calculators/sip_healthcare";
import { A4DocumentPreviewModal } from "@/components/export/A4DocumentPreviewModal";
import { MasterDossierModal } from "./MasterDossierModal";

vi.mock("@/app/actions", () => ({ getTripStateAction: vi.fn(() => new Promise(() => {})) }));
afterEach(() => { cleanup(); localStorage.clear(); });

it("lists documents in Polish with their document language and readable trip dates", () => {
  render(<LanguageProvider initialLanguage="pl"><MasterDossierModal isOpen onClose={() => {}} /></LanguageProvider>);
  const binder = screen.getByRole("dialog");
  const text = binder.textContent ?? "";
  for (const hardcodedEnglish of ["Bundle Ref", "Ready", "Ref:", "Jur:"]) expect(text).not.toContain(hardcodedEnglish);
  expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
  expect(within(binder).getAllByRole("button", { name: "Zamknij" })).toHaveLength(2);
  const sepaRow = within(binder).getByText("Polecenie zapłaty SEPA (Orden de Domiciliación)").closest("li");
  expect(sepaRow?.textContent).toContain("Język dokumentu: hiszpański (tytuł także po angielsku)");
});

it("opens a preview titled with the chosen document and Polish controls", () => {
  render(<LanguageProvider initialLanguage="pl"><MasterDossierModal isOpen onClose={() => {}} /></LanguageProvider>);
  const padronRow = screen.getByText("Wniosek o zameldowanie (padrón, Ajuntament de València)").closest("li") as HTMLElement;
  fireEvent.click(within(padronRow).getByRole("button", { name: "Podgląd A4" }));
  const preview = screen.getByRole("dialog", { name: "Podgląd dokumentu" });
  expect(within(preview).getByRole("heading", { level: 3 }).textContent).toBe("Wniosek o zameldowanie (padrón, Ajuntament de València)");
});

it.each([
  ["Wniosek o zameldowanie (padrón, Ajuntament de València)", "Sol·licitud d'Inscripció en el Padró Municipal d'Habitants"],
  ["Zaświadczenie o rejestracji obywatela UE i NIE (formularz EX-18)", "Certificado de Registro de Ciudadano de la Unión (NIE Verde)"],
  ["Karta zdrowia SIP i lekarz rodzinny", "Sol·licitud d'Alta en el Sistema d'Informació Poblacional (SIP)"],
])("previews the document named in the row: %s", (rowTitle, printedHeading) => {
  render(<LanguageProvider initialLanguage="pl"><MasterDossierModal isOpen onClose={() => {}} /></LanguageProvider>);
  const row = screen.getByText(rowTitle).closest("li") as HTMLElement;
  fireEvent.click(within(row).getByRole("button", { name: "Podgląd A4" }));
  const preview = screen.getByRole("dialog", { name: "Podgląd dokumentu" });
  expect(preview.textContent).toContain(printedHeading);
  expect(preview.textContent).not.toContain("Preparado por los solicitantes para el arrendador");
  expect(within(preview).getByRole("button", { name: "Wymagane dane uzupełnione" })).toBeTruthy();
});

it("explains missing details in Polish inside the A4 preview", () => {
  const defaults = getDefaultSipDossier("Patryk", "alta_autonomo");
  const sipData = { ...defaults, isPadronCompleted: true, assignedDoctor: {}, applicant: { ...defaults.applicant, docNumber: "" } };
  render(<LanguageProvider initialLanguage="pl"><A4DocumentPreviewModal isOpen onClose={() => {}} dossierType="sip_healthcare" data={sipData}><p>A4</p></A4DocumentPreviewModal></LanguageProvider>);
  const preview = screen.getByRole("dialog", { name: "Podgląd dokumentu" });
  expect(preview.textContent).not.toMatch(/\bFit\b|\bPrint\b/);
  fireEvent.click(within(preview).getByRole("button", { name: "Brakujące dane: 2" }));
  expect(within(preview).getByText("Wpisz imię i nazwisko oraz numer paszportu lub NIE.")).toBeTruthy();
  expect(within(preview).getByText("Lekarz rodzinny (Médico de Cabecera)")).toBeTruthy();
  expect(within(preview).getByText("Wybierz lekarza rodzinnego z listy.")).toBeTruthy();
});
