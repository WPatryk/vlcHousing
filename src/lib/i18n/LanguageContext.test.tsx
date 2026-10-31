// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "./LanguageContext";

function Preference() {
  const { language, setLanguage } = useLanguage();
  return <button onClick={() => setLanguage(language === "en" ? "pl" : "en")}>{language}</button>;
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); document.cookie = "vlc_lang=; max-age=0"; });

it("keeps the page language and stored preference together after switching and reopening", () => {
  const view = render(<LanguageProvider><Preference /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "en" }));
  expect(document.documentElement.lang).toBe("pl");
  expect(document.title).toBe("Valencia Atelier · Nasza przeprowadzka");
  expect(document.cookie).toContain("vlc_lang=pl");
  view.unmount();
  render(<LanguageProvider><Preference /></LanguageProvider>);
  expect(screen.getByRole("button", { name: "pl" })).toBeTruthy();
  expect(document.documentElement.lang).toBe("pl");
});

it("uses the server preference when browser storage is unavailable", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Storage unavailable"); });
  render(<LanguageProvider initialLanguage="pl"><Preference /></LanguageProvider>);
  expect(document.documentElement.lang).toBe("pl");
});
