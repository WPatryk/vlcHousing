// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { addExpenseAction } from "@/app/money_actions";
import { ExpenseSheet, type MoneyData } from "./ExpenseSheet";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/money_actions", async () => {
  const { IMPORTED_MONTH } = await import("@/lib/money/expense_rules");
  return { addExpenseAction: vi.fn().mockResolvedValue({ success: false, error: IMPORTED_MONTH }) };
});
vi.mock("@/app/receipt_actions", () => ({ scanReceiptAction: vi.fn() }));
// The real button shrinks the photo on a canvas, which jsdom lacks; this one keeps the callback from the click, as the real one does while the scan runs.
const scanning = vi.hoisted(() => ({ finish: () => {} }));
vi.mock("./ReceiptScan", () => ({
  ReceiptScanButton: ({ onScanned }: { onScanned: (scan: object) => void }) =>
    <button type="button" aria-label="Zeskanuj paragon" onClick={() => { scanning.finish = () => onScanned({ shop: "Mercadona", date: null, totalCents: 0, lines: [], partner: "Patryk" }); }} />,
  ReceiptReview: () => <h2>Sprawdź paragon</h2>,
}));
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.open = true; };
afterEach(cleanup);

const category = (id: number, name: string, parentId: number | null) => ({ id, name, parentId, sortOrder: id, isHidden: false });
const MONEY: MoneyData = {
  today: "2026-11-24", month: "2026-11", plan: [], expenses: [], changes: [], quickCategoryIds: [11], bills: [], billReminders: [], plannedThingsCents: 0,
  categories: [category(1, "Jedzenie", null), category(11, "Zakupy spożywcze", 1)],
};

it("explains in Polish that a month imported from Excel takes no new expenses", async () => {
  render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={MONEY} onClose={vi.fn()} /></LanguageProvider>);

  fireEvent.change(screen.getByRole("textbox", { name: "Kwota" }), { target: { value: "12,50" } });
  fireEvent.click(screen.getByRole("button", { name: "Zapisz wydatek" }));

  expect((await screen.findByRole("alert")).textContent).toBe("Ten miesiąc pochodzi z Excela i nie przyjmuje nowych wydatków. Wybierz inną datę.");
});

it("starts from the thing's price and name, and reports the saved expense only after it is saved", async () => {
  vi.mocked(addExpenseAction).mockResolvedValue({ success: true, data: 42 });
  const onSaved = vi.fn().mockResolvedValue({ success: true, data: undefined });
  render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={MONEY} draft={{ note: "Lampa", amountCents: 4_999 }} onSaved={onSaved} onClose={vi.fn()} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Zakupy spożywcze" }));

  expect(screen.getByRole("textbox", { name: "Kwota" })).toHaveProperty("value", "49,99");
  expect(onSaved).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Zapisz wydatek" }));

  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(42));
  expect(addExpenseAction).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 4_999, note: "Lampa" }));
});

it("reports nothing when the sheet is closed or the save fails", async () => {
  vi.mocked(addExpenseAction).mockResolvedValue({ success: false, error: "boom" });
  const onSaved = vi.fn();
  render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={MONEY} draft={{ note: "Lampa", amountCents: 4_999 }} onSaved={onSaved} onClose={vi.fn()} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Zakupy spożywcze" }));

  fireEvent.click(screen.getByRole("button", { name: "Zapisz wydatek" }));
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Zamknij" }));

  expect(onSaved).not.toHaveBeenCalled();
});

it("stays open when the thing could not be marked bought, and saves the same expense again on the next press", async () => {
  vi.mocked(addExpenseAction).mockClear();
  vi.mocked(addExpenseAction).mockResolvedValue({ success: true, data: 42 });
  const onSaved = vi.fn().mockResolvedValueOnce({ success: false, error: "boom" }).mockResolvedValueOnce({ success: true, data: undefined });
  const onClose = vi.fn();
  const clientRequestId = "00000007-0000-4000-8000-000000000000";
  render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={MONEY} draft={{ note: "Lampa", amountCents: 4_999, clientRequestId }} onSaved={onSaved} onClose={onClose} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Zakupy spożywcze" }));

  fireEvent.click(screen.getByRole("button", { name: "Zapisz wydatek" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Wydatek jest zapisany, ale rzecz nie jest oznaczona jako kupiona. Naciśnij Zapisz wydatek jeszcze raz.");
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Zapisz wydatek" }));

  await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(vi.mocked(addExpenseAction).mock.calls.map(([input]) => (input as { clientRequestId: string }).clientRequestId)).toEqual([clientRequestId, clientRequestId]);
});

it("says the expense may be saved when no answer came, keeps the typed amount and sends the same request id on the next press", async () => {
  vi.mocked(addExpenseAction).mockClear();
  vi.mocked(addExpenseAction).mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce({ success: true, data: 42 });
  const onClose = vi.fn();
  const clientRequestId = "00000008-0000-4000-8000-000000000000";
  render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={MONEY} draft={{ note: "Lampa", amountCents: 4_999, clientRequestId }} onClose={onClose} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Zakupy spożywcze" }));

  fireEvent.click(screen.getByRole("button", { name: "Zapisz wydatek" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Brak odpowiedzi. Mogło się zapisać: sprawdź listę. Jeśli wpisu nie ma, naciśnij Zapisz jeszcze raz (nie doda się podwójnie).");
  expect(screen.getByRole("textbox", { name: "Kwota" })).toHaveProperty("value", "49,99");
  fireEvent.click(screen.getByRole("button", { name: "Zapisz wydatek" }));

  await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(vi.mocked(addExpenseAction).mock.calls.map(([input]) => (input as { clientRequestId: string }).clientRequestId)).toEqual([clientRequestId, clientRequestId]);
});

it("offers receipt scanning only on a new expense and only when the server has a Gemini key", () => {
  const { rerender } = render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={MONEY} onClose={vi.fn()} /></LanguageProvider>);
  expect(screen.queryByLabelText("Zeskanuj paragon")).toBeNull();

  rerender(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={{ ...MONEY, canScanReceipts: true }} onClose={vi.fn()} /></LanguageProvider>);
  expect(screen.getByLabelText("Zeskanuj paragon")).toBeTruthy();

  rerender(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={{ ...MONEY, canScanReceipts: true }} draft={{ note: "Lampa" }} onClose={vi.fn()} /></LanguageProvider>);
  expect(screen.queryByLabelText("Zeskanuj paragon")).toBeNull();
});

it("asks before a scan replaces an amount typed while it ran, and keeps it when the answer is no", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  try {
    render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={{ ...MONEY, canScanReceipts: true }} onClose={vi.fn()} /></LanguageProvider>);
    fireEvent.click(screen.getByLabelText("Zeskanuj paragon"));
    fireEvent.change(screen.getByRole("textbox", { name: "Kwota" }), { target: { value: "12,50" } });

    act(() => scanning.finish());

    expect(confirm).toHaveBeenCalledWith("Odrzucić zmiany?");
    expect(screen.getByRole("textbox", { name: "Kwota" })).toHaveProperty("value", "12,50");
    expect(screen.queryByRole("heading", { name: "Sprawdź paragon" })).toBeNull();
  } finally {
    confirm.mockRestore();
  }
});

it("asks before a scan replaces an expense whose date was changed while it ran", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  try {
    const { container } = render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={{ ...MONEY, canScanReceipts: true }} onClose={vi.fn()} /></LanguageProvider>);
    fireEvent.click(screen.getByLabelText("Zeskanuj paragon"));
    fireEvent.change(container.querySelector("input[name=spentOn]")!, { target: { value: "2026-11-20" } });

    act(() => scanning.finish());

    expect(confirm).toHaveBeenCalledWith("Odrzucić zmiany?");
    expect(screen.queryByRole("heading", { name: "Sprawdź paragon" })).toBeNull();
  } finally {
    confirm.mockRestore();
  }
});

it("drops a scan that finishes while the typed expense is being saved", async () => {
  vi.mocked(addExpenseAction).mockReturnValue(new Promise(() => {}));
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  try {
    render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={{ ...MONEY, canScanReceipts: true }} onClose={vi.fn()} /></LanguageProvider>);
    fireEvent.click(screen.getByLabelText("Zeskanuj paragon"));
    fireEvent.change(screen.getByRole("textbox", { name: "Kwota" }), { target: { value: "12,50" } });
    fireEvent.click(screen.getByRole("button", { name: "Zapisz wydatek" }));
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Zapisz wydatek" })).toHaveProperty("disabled", true));

    act(() => scanning.finish());

    expect(screen.queryByRole("heading", { name: "Sprawdź paragon" })).toBeNull();
    expect(screen.getByRole("textbox", { name: "Kwota" })).toHaveProperty("value", "12,50");
  } finally {
    confirm.mockRestore();
  }
});

it("opens the review straight away when nothing was typed", () => {
  const confirm = vi.spyOn(window, "confirm");
  try {
    render(<LanguageProvider initialLanguage="pl"><ExpenseSheet money={{ ...MONEY, canScanReceipts: true }} onClose={vi.fn()} /></LanguageProvider>);

    fireEvent.click(screen.getByLabelText("Zeskanuj paragon"));
    act(() => scanning.finish());

    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Sprawdź paragon" })).toBeTruthy();
  } finally {
    confirm.mockRestore();
  }
});
