// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "@/lib/i18n/LanguageContext";
import { HandoverMeterSection } from "./HandoverMeterSection";
import { HandoverKeySection } from "./HandoverKeySection";
import { HandoverItemModal } from "./HandoverItemModal";
import { dismissAllToasts, getToasts } from "@/lib/ui/toast_store";
import { HandoverProtocolModal } from "./HandoverProtocolModal";

afterEach(() => { cleanup(); localStorage.clear(); dismissAllToasts(); });

function SwitchLanguage() {
  const { setLanguage } = useLanguage();
  return <button onClick={() => setLanguage("en")}>English</button>;
}

it("explains an invalid reading in the selected language, including after switching", () => {
  render(<LanguageProvider initialLanguage="pl"><SwitchLanguage /><HandoverMeterSection
    meters={[{ id: "custom", namePl: "Mój licznik", meterNumber: "ABC", location: "Moje miejsce", unit: "m³", initialReading: "-1" }]}
    onChangeMeters={vi.fn()}
  /></LanguageProvider>);
  expect(screen.getByText("Wpisz odczyt początkowy: liczbę równą zero lub większą.")).toBeTruthy();
  expect(screen.getByText("Mój licznik")).toBeTruthy();
  fireEvent.click(screen.getByText("English"));
  expect(screen.getByText("Enter an initial reading of zero or more.")).toBeTruthy();
  expect(screen.getByText("Moje miejsce")).toBeTruthy();
});

it("explains invalid item quantities and keeps an uncertain save open", async () => {
  const onSave = vi.fn().mockRejectedValue(new Error("internal failure"));
  const onClose = vi.fn();
  render(<LanguageProvider initialLanguage="pl"><HandoverItemModal isOpen editingItem={null} onClose={onClose} onSave={onSave} /></LanguageProvider>);
  fireEvent.change(screen.getByRole("textbox", { name: "Nazwa i marka przedmiotu" }), { target: { value: "My chair" } });
  fireEvent.change(screen.getByRole("spinbutton", { name: "Liczba sztuk" }), { target: { value: "0" } });
  fireEvent.click(screen.getByRole("button", { name: "Zapisz zmiany" }));
  expect(screen.getByText("Wpisz całkowitą liczbę sztuk, co najmniej 1.")).toBeTruthy();
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole("spinbutton", { name: "Liczba sztuk" }), { target: { value: "2" } });
  fireEvent.click(screen.getByRole("button", { name: "Zapisz zmiany" }));
  expect(await screen.findByText("Nie udało się potwierdzić zmiany. Odśwież stronę i sprawdź spis przed ponowną próbą.")).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
  expect(getToasts().some(toast => toast.type === "success")).toBe(false);
});

it("names the key quantity buttons in Polish and keeps the saved count", () => {
  const onChangeKeys = vi.fn();
  render(<LanguageProvider initialLanguage="pl"><HandoverKeySection
    keys={[{ id: "custom", namePl: "Moje $& klucze", quantity: 2 }]} onChangeKeys={onChangeKeys}
  /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Zwiększ liczbę: Moje $& klucze" }));
  expect(onChangeKeys).toHaveBeenCalledWith([{ id: "custom", namePl: "Moje $& klucze", quantity: 3 }]);
  expect(screen.getByRole("button", { name: "Zmniejsz liczbę: Moje $& klucze" })).toBeTruthy();
});

it("offers printing when copying the handover document fails", async () => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
  render(<LanguageProvider initialLanguage="pl"><HandoverProtocolModal isOpen onClose={vi.fn()} onChangeDetails={vi.fn()} items={[]}
    details={{ propertyAddress: "My address", handoverDate: "2026-11-01", landlordName: "Anna", tenantName: "Piotr" }}
  /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Kopiuj treść dokumentu" }));
  expect(await screen.findByText("Nie udało się skopiować tekstu. Spróbuj ponownie lub wybierz Drukuj dokument.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Drukuj dokument (A4)" })).toBeTruthy();
});
