// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "@/lib/i18n/LanguageContext";
import { CalendarSubscriptionModal } from "./CalendarSubscriptionModal";

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

function SwitchLanguage() {
  const { setLanguage } = useLanguage();
  return <button onClick={() => setLanguage("en")}>English</button>;
}

it("explains how to copy the calendar link when clipboard access is refused", async () => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
  const onClose = vi.fn();
  function Calendar() {
    useLanguage();
    return <CalendarSubscriptionModal isOpen onClose={() => onClose()} />;
  }
  render(<LanguageProvider initialLanguage="pl"><SwitchLanguage /><Calendar /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Kopiuj/ }));
  expect(await screen.findByText("Nie udało się skopiować. Zaznacz link i skopiuj go ręcznie.")).toBeTruthy();
  expect(screen.getByRole("img", { name: "Kod QR do subskrypcji kalendarza" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "English" }));
  expect(screen.getByRole("alert").textContent).toBe("Could not copy. Select the link and copy it yourself.");
  expect(screen.getByRole("alert").hidden).toBe(false);
});

it("puts the calendar key into the link Google Calendar subscribes to", () => {
  render(<LanguageProvider initialLanguage="pl"><CalendarSubscriptionModal isOpen onClose={vi.fn()} token="feed-key-123" /></LanguageProvider>);
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toContain("token=feed-key-123");
});
