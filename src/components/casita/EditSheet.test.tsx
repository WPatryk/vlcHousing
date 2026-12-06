// @vitest-environment jsdom
import React, { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { EditSheet } from "./EditSheet";

HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.open = true; };
const PANEL_RECT = { left: 500, right: 1000, top: 0, bottom: 800 } as DOMRect;
beforeEach(() => { vi.spyOn(HTMLDialogElement.prototype, "getBoundingClientRect").mockReturnValue(PANEL_RECT); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Sheet({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState("idea");
  return (
    <LanguageProvider initialLanguage="pl">
      <EditSheet labelledBy="sheet-title" onClose={onClose}>
        <h2 id="sheet-title">Edycja</h2>
        <button type="button" onClick={() => setKind("film")}>Film</button>
        <form key={kind}><label>Nazwa<input name="title" defaultValue={kind} /></label><select aria-label="Grupa" defaultValue="a"><option>a</option><option>b</option></select></form>
        <label>Pozycja listy<input defaultValue="poza formularzem" /></label>
      </EditSheet>
    </LanguageProvider>
  );
}

const sheet = () => screen.getByRole("dialog", { name: "Edycja" });
const clickOutside = () => {
  fireEvent.pointerDown(sheet(), { clientX: 100, clientY: 300 });
  fireEvent.click(sheet(), { clientX: 100, clientY: 300 });
};
const pressEsc = () => fireEvent(sheet(), new Event("cancel", { cancelable: true }));

it("stays open on a click outside it and on Esc while a form in it is saving", () => {
  const onClose = vi.fn();
  render(
    <LanguageProvider initialLanguage="pl">
      <EditSheet labelledBy="sheet-title" onClose={onClose}><h2 id="sheet-title">Edycja</h2><form aria-busy="true"><input name="title" /></form></EditSheet>
    </LanguageProvider>,
  );

  clickOutside();
  pressEsc();
  // A second Esc or Android back may skip cancel and close the dialog directly.
  fireEvent(sheet(), new Event("close"));

  expect(onClose).not.toHaveBeenCalled();
  expect(sheet()).toHaveProperty("open", true);
});

it("closes an unchanged panel at once on a click outside it and on Esc", () => {
  const onClose = vi.fn();
  const confirm = vi.spyOn(window, "confirm");
  render(<Sheet onClose={onClose} />);

  clickOutside();
  pressEsc();

  expect(onClose).toHaveBeenCalledTimes(2);
  expect(confirm).not.toHaveBeenCalled();
});

it("stays open on a click on blank space inside the panel", () => {
  const onClose = vi.fn();
  render(<Sheet onClose={onClose} />);

  fireEvent.click(sheet(), { clientX: 700, clientY: 790 });

  expect(onClose).not.toHaveBeenCalled();
});

it("stays open when a text selection started inside the panel is released beside it", () => {
  const onClose = vi.fn();
  render(<Sheet onClose={onClose} />);

  fireEvent.pointerDown(screen.getByRole("textbox", { name: "Nazwa" }), { clientX: 700, clientY: 300 });
  fireEvent.click(sheet(), { clientX: 100, clientY: 300 });

  expect(onClose).not.toHaveBeenCalled();
});

it("asks in Polish before closing a changed panel, and keeps the typed text on no", () => {
  const onClose = vi.fn();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<Sheet onClose={onClose} />);

  fireEvent.change(screen.getByRole("textbox", { name: "Nazwa" }), { target: { value: "Kino letnie" } });
  clickOutside();
  pressEsc();

  expect(confirm).toHaveBeenCalledWith("Odrzucić zmiany?");
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole("textbox", { name: "Nazwa" })).toHaveProperty("value", "Kino letnie");
});

it("handles every Esc key press itself, so the browser cannot close a changed panel on the second Esc without asking", () => {
  const onClose = vi.fn();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<Sheet onClose={onClose} />);

  fireEvent.change(screen.getByRole("textbox", { name: "Nazwa" }), { target: { value: "Kino letnie" } });
  const isFirstEscLeftToBrowser = fireEvent.keyDown(screen.getByRole("textbox", { name: "Nazwa" }), { key: "Escape" });
  const isSecondEscLeftToBrowser = fireEvent.keyDown(screen.getByRole("textbox", { name: "Nazwa" }), { key: "Escape" });

  expect([isFirstEscLeftToBrowser, isSecondEscLeftToBrowser]).toEqual([false, false]);
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(onClose).not.toHaveBeenCalled();
});

it("closes a changed panel when the change is discarded", () => {
  const onClose = vi.fn();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<Sheet onClose={onClose} />);

  fireEvent.change(screen.getByRole("combobox", { name: "Grupa" }), { target: { value: "b" } });
  pressEsc();

  expect(onClose).toHaveBeenCalledTimes(1);
});

it("counts neither a switched form nor fields outside a form as changed", () => {
  const onClose = vi.fn();
  const confirm = vi.spyOn(window, "confirm");
  render(<Sheet onClose={onClose} />);

  fireEvent.click(screen.getByRole("button", { name: "Film" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Pozycja listy" }), { target: { value: "zapisane od razu" } });
  clickOutside();

  expect(confirm).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("saves a focused checklist rename outside the form before Esc closes the panel", () => {
  const onClose = vi.fn();
  const onRenameBlur = vi.fn();
  render(
    <LanguageProvider initialLanguage="pl">
      <EditSheet labelledBy="sheet-title" onClose={onClose}>
        <h2 id="sheet-title">Edycja</h2>
        <label>Pozycja listy<input defaultValue="Paszport" onBlur={onRenameBlur} /></label>
      </EditSheet>
    </LanguageProvider>,
  );
  screen.getByRole("textbox", { name: "Pozycja listy" }).focus();

  fireEvent.keyDown(screen.getByRole("textbox", { name: "Pozycja listy" }), { key: "Escape" });

  expect(onRenameBlur).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("keeps focus in a changed panel the person chose to keep, so the next Esc still asks", () => {
  vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<Sheet onClose={vi.fn()} />);
  const title = screen.getByRole("textbox", { name: "Nazwa" });
  fireEvent.change(title, { target: { value: "zmienione" } });
  title.focus();

  fireEvent.keyDown(title, { key: "Escape" });

  expect(document.activeElement).toBe(title);
});
