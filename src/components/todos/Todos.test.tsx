// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { editTodoAction } from "@/app/todo_actions";
import { TodoSheet, type Todo } from "./Todos";

vi.mock("@/app/todo_actions", async () => {
  const { EXPENSE_CHANGED } = await import("@/lib/money/expense_rules");
  return { editTodoAction: vi.fn().mockResolvedValue({ success: false, error: EXPENSE_CHANGED }) };
});
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.open = true; };
afterEach(cleanup);

const todo: Todo = {
  id: 4, title: "Call the landlord", assignedTo: "Both", dueOn: null, repeat: null, repeatAnchorOn: null, note: null, doneAt: null,
  createdBy: "Marlena", createdAt: "2026-11-20T10:00:00Z", updatedAt: "2026-11-20T10:00:00Z",
};

const sheet = (todos: Todo[]) => (
  <LanguageProvider initialLanguage="en">
    <TodoSheet data={{ today: "2026-11-25", todos, items: [] }} todoId={4} onClose={vi.fn()} />
  </LanguageProvider>
);

it("keeps the version the form was filled from when a refresh brings the other partner's edit, so the save is refused", async () => {
  const { rerender } = render(sheet([todo]));
  rerender(sheet([{ ...todo, title: "Call the landlord today", updatedAt: "2026-11-25T08:00:00Z" }]));

  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await vi.waitFor(() => expect(editTodoAction).toHaveBeenCalledWith(expect.objectContaining({ title: "Call the landlord", updatedAt: "2026-11-20T10:00:00Z" })));
});
