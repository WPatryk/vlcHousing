// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { calculateReadinessIndex } from "@/lib/calculators/readiness_index";
import { RelocationReadinessCard } from "./RelocationReadinessCard";

afterEach(() => { cleanup(); localStorage.clear(); });

it("shows the Polish breakdown without claiming that unverified requirements are met", () => {
  render(<LanguageProvider initialLanguage="pl"><RelocationReadinessCard
    readiness={calculateReadinessIndex({})} onNavigateTab={vi.fn()}
  /></LanguageProvider>);
  fireEvent.click(screen.getByTestId("toggle-readiness-breakdown"));
  expect(screen.getAllByText("Wyjazd z Warszawy").length).toBe(2);
  expect(screen.getByText(/ten wynik nie potwierdza|Zostało kilka spraw|Część przygotowań/)).toBeTruthy();
  expect(screen.queryByText(/LAU Ley 12\/2023 €0 fee compliance verified/)).toBeNull();
});
