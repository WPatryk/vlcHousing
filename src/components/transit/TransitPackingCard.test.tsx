// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { TransitPackingCard } from "./TransitPackingCard";

afterEach(cleanup);

it("ticks an item once when its row is tapped anywhere", () => {
  render(<LanguageProvider initialLanguage="en"><TransitPackingCard /></LanguageProvider>);
  const [first] = screen.getAllByRole("checkbox") as HTMLInputElement[];
  const initial = first.checked;
  fireEvent.click(first.closest("label")!.querySelector("span.font-medium")!);
  expect(first.checked).toBe(!initial);
  fireEvent.click(first);
  expect(first.checked).toBe(initial);
});
