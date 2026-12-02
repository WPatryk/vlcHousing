// @vitest-environment jsdom
import React from "react";
import { expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { addShoppingItemAction } from "@/app/shopping_actions";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { ALREADY_ON_LIST } from "@/lib/shopping/items";
import { AddShoppingItemDialog, enqueue, flushQueue } from "./ShoppingList";

vi.mock("@/app/shopping_actions", () => ({ addShoppingItemAction: vi.fn(), listShoppingAction: vi.fn().mockResolvedValue({ success: false, error: "offline" }) }));
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.open = true; };

const queued = () => JSON.parse(localStorage.getItem("casita.shopping.queue") ?? "[]");

it("keeps a queued item when the server fails for an unknown reason, and drops it once the server refuses it for good", async () => {
  vi.mocked(addShoppingItemAction).mockResolvedValue({ success: false, error: "SQLITE_BUSY: database is locked" });
  enqueue({ type: "add", item: { id: "4b1f6c2e-8d3a-4e5f-9a1b-2c3d4e5f6a7b", name: "Mleko", amount: "", shop: "" } });
  await flushQueue();
  expect(queued()).toHaveLength(1);

  vi.mocked(addShoppingItemAction).mockResolvedValue({ success: false, error: ALREADY_ON_LIST });
  await flushQueue();
  expect(queued()).toEqual([]);
});

it("asks before Esc throws away a name typed into the add-to-list dialog", () => {
  const onClose = vi.fn();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<LanguageProvider initialLanguage="pl"><AddShoppingItemDialog onClose={onClose} onAdded={vi.fn()} /></LanguageProvider>);
  const name = screen.getByRole("textbox", { name: "Nazwa" });

  fireEvent.change(name, { target: { value: "Mleko" } });
  fireEvent.keyDown(name, { key: "Escape" });

  expect(confirm).toHaveBeenCalledWith("Odrzucić zmiany?");
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog", { name: "Dodaj do listy zakupów" })).toBeTruthy();
});
