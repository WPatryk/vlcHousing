// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { getToasts, resetToastStore } from "@/lib/ui/toast_store";
import { BillSettings } from "./BillSettings";

vi.mock("@/app/money_actions", async () => {
  const { IMPORTED_MONTH } = await import("@/lib/money/expense_rules");
  return { addBillAction: vi.fn().mockResolvedValue({ success: false, error: IMPORTED_MONTH }) };
});
afterEach(() => { cleanup(); resetToastStore(); });

const category = (id: number, name: string, parentId: number | null) => ({ id, name, parentId, sortOrder: id, isHidden: false });

it("explains in Polish that a bill cannot start in a month imported from Excel", async () => {
  render(
    <LanguageProvider initialLanguage="pl">
      <BillSettings bills={[]} categories={[category(1, "Dom", null), category(11, "Prąd", 1)]} today="2026-11-25" />
    </LanguageProvider>,
  );

  fireEvent.change(screen.getByRole("textbox", { name: "Nazwa" }), { target: { value: "Prąd" } });
  fireEvent.click(screen.getByRole("button", { name: "Dodaj rachunek" }));

  await vi.waitFor(() => expect(getToasts()).toHaveLength(1));
  const [toast] = getToasts();
  expect(typeof toast.message === "function" ? toast.message("pl") : toast.message)
    .toBe("Ten miesiąc pochodzi z Excela i nie przyjmuje nowych wydatków. Wybierz inną datę.");
});
