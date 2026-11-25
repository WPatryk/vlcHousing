// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { addPaperAction, editPaperAction } from "@/app/papers_actions";
import { PapersView, type Paper, type PaperData } from "./Papers";

HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.open = true; };
vi.mock("@/app/papers_actions", () => ({ editPaperAction: vi.fn().mockResolvedValue({ success: true }), addPaperAction: vi.fn().mockResolvedValue({ success: true }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const LOADED_AT = "2026-11-25T10:00:00Z";
const PADRON: Paper = {
  id: 1, kind: "padron", title: "Padrón", assignedTo: "Patryk", doneAt: null, deadlineOn: null, appointmentOn: null, appointmentTime: null, appointmentAddress: null,
  appointmentLink: null, note: null, createdBy: "Patryk", createdAt: LOADED_AT, updatedAt: LOADED_AT,
};
const data = (paper: Paper): PaperData => ({ today: "2026-11-25", papers: [paper], items: [] });
const view = (paper: Paper) => <LanguageProvider initialLanguage="pl"><PapersView data={data(paper)} partner="all" /></LanguageProvider>;

it("saves with the version the sheet opened with, so a change made meanwhile by the other partner is refused", () => {
  const { rerender } = render(view(PADRON));
  fireEvent.click(screen.getByRole("button", { name: "Otwórz: Padrón" }));
  rerender(view({ ...PADRON, note: "Marlena's note", updatedAt: "2026-11-25T11:00:00Z" }));

  fireEvent.click(within(screen.getByRole("dialog", { name: "Edytuj sprawę" })).getByRole("button", { name: "Zapisz" }));

  expect(editPaperAction).toHaveBeenCalledWith(expect.objectContaining({ id: 1, updatedAt: LOADED_AT }));
});

it("keeps editing the opened row when the other partner deletes it meanwhile, so the save is refused instead of adding a copy", () => {
  const { rerender } = render(view(PADRON));
  fireEvent.click(screen.getByRole("button", { name: "Otwórz: Padrón" }));
  rerender(<LanguageProvider initialLanguage="pl"><PapersView data={{ today: "2026-11-25", papers: [], items: [] }} partner="all" /></LanguageProvider>);

  fireEvent.click(within(screen.getByRole("dialog", { name: "Edytuj sprawę" })).getByRole("button", { name: "Zapisz" }));

  expect(editPaperAction).toHaveBeenCalledWith(expect.objectContaining({ id: 1, updatedAt: LOADED_AT }));
  expect(addPaperAction).not.toHaveBeenCalled();
});

it("links only an http(s) appointment link", () => {
  render(view({ ...PADRON, appointmentLink: "javascript:alert(1)" }));
  fireEvent.click(screen.getByRole("button", { name: "Otwórz: Padrón" }));

  expect(within(screen.getByRole("dialog", { name: "Edytuj sprawę" })).queryByRole("link", { name: "Otwórz link" })).toBeNull();
});

it("asks for the appointment date once a time is typed", () => {
  render(view(PADRON));
  fireEvent.click(screen.getByRole("button", { name: "Otwórz: Padrón" }));
  const dialog = screen.getByRole("dialog", { name: "Edytuj sprawę" });
  const date = within(dialog).getByLabelText("Data") as HTMLInputElement;
  expect(date.required).toBe(false);

  fireEvent.change(within(dialog).getByLabelText("Godzina (opcjonalnie)"), { target: { value: "10:30" } });

  expect(date.required).toBe(true);
});

it("keeps the health centre picked in Marlena's SIP printout after it is closed and opened again", () => {
  render(view({ ...PADRON, id: 2, kind: "sip", title: "SIP", assignedTo: "Marlena" }));
  fireEvent.click(screen.getByRole("button", { name: "Wydruk A4: SIP" }));
  fireEvent.click(screen.getByRole("button", { name: "2. Przychodnia i lekarz" }));
  fireEvent.change(screen.getByLabelText("Wybierz przychodnię (Centro de Salud)"), { target: { value: "cs-benimaclet" } });
  fireEvent.click(within(screen.getByRole("dialog", { name: "Karta zdrowia SIP: przychodnia i lekarz rodzinny" })).getAllByRole("button", { name: "Zamknij" })[0]);

  fireEvent.click(screen.getByRole("button", { name: "Wydruk A4: SIP" }));

  expect((screen.getByLabelText("Wybierz przychodnię (Centro de Salud)") as HTMLSelectElement).value).toBe("cs-benimaclet");
});

it("asks for Marlena's own padrón before her NIE printout, not Patryk's", () => {
  const patrykPadron: Paper = { ...PADRON, doneAt: LOADED_AT };
  const marlenaNie: Paper = { ...PADRON, id: 2, kind: "nie", title: "NIE", assignedTo: "Marlena" };
  const papersView = (papers: Paper[]) => <LanguageProvider initialLanguage="pl"><PapersView data={{ today: "2026-11-25", papers, items: [] }} partner="all" /></LanguageProvider>;
  const { rerender } = render(papersView([patrykPadron, marlenaNie]));
  fireEvent.click(screen.getByRole("button", { name: "Wydruk A4: NIE" }));
  expect(screen.queryByText("Najpierw potrzebne zameldowanie")).not.toBeNull();

  rerender(papersView([patrykPadron, marlenaNie, { ...PADRON, id: 3, assignedTo: "Marlena", doneAt: LOADED_AT }]));

  expect(screen.queryByText("Najpierw potrzebne zameldowanie")).toBeNull();
});

it("opens a padrón printout on the padrón tab even after another tab was picked last time", () => {
  render(view(PADRON));
  fireEvent.click(screen.getByRole("button", { name: "Wydruk A4: Padrón" }));
  fireEvent.click(screen.getByRole("button", { name: "3. Opłata Tasa 790-012" }));
  expect(screen.getByText("Opłata: 12,00 € za osobę, razem 24,00 € (osoby: 2)")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Zamknij" }));

  fireEvent.click(screen.getByRole("button", { name: "Wydruk A4: Padrón" }));

  expect(screen.queryByText("Opłata: 12,00 € za osobę, razem 24,00 € (osoby: 2)")).toBeNull();
});
