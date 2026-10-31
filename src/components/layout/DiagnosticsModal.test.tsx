// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { DiagnosticsModal } from "./DiagnosticsModal";

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

it("offers a Polish retry after a failed status check without claiming a local database is healthy", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Network error")));
  render(<LanguageProvider initialLanguage="pl"><DiagnosticsModal isOpen onClose={() => {}} /></LanguageProvider>);
  expect((await screen.findByRole("alert")).textContent).toBe("Nie udało się sprawdzić aplikacji. Sprawdź połączenie i spróbuj ponownie.");
  expect(screen.queryByText("Ten komputer (SQLite)")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Sprawdź ponownie" }));
  expect(fetch).toHaveBeenCalledTimes(2);
});
