// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { editIdeaAction } from "@/app/idea_actions";
import type { Idea } from "@/db/schema";
import { IdeaSheet } from "./Ideas";

vi.mock("@/app/idea_actions", async () => {
  const { EXPENSE_CHANGED } = await import("@/lib/money/expense_rules");
  return { editIdeaAction: vi.fn().mockResolvedValue({ success: false, error: EXPENSE_CHANGED }) };
});
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.open = true; };
afterEach(cleanup);

const idea: Idea = {
  id: 7, title: "Albufera", type: "wycieczka", timing: null, place: null, note: null, link: null, doneOn: null, plannedOn: null, plannedTime: null,
  createdBy: "Marlena", createdAt: "2026-11-20T10:00:00Z", updatedAt: "2026-11-20T10:00:00Z",
};

const sheet = (ideas: Idea[]) => (
  <LanguageProvider initialLanguage="en">
    <IdeaSheet data={{ ideas, restaurants: [], films: [] }} view="ideas" id={7} onViewChange={vi.fn()} onClose={vi.fn()} />
  </LanguageProvider>
);

it("keeps the version the form was filled from when a refresh brings the other partner's edit, so the save is refused", async () => {
  const { rerender } = render(sheet([idea]));
  rerender(sheet([{ ...idea, title: "Albufera o zachodzie", updatedAt: "2026-11-25T08:00:00Z" }]));

  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await vi.waitFor(() => expect(editIdeaAction).toHaveBeenCalledWith(expect.objectContaining({ title: "Albufera", updatedAt: "2026-11-20T10:00:00Z" })));
});

it("stays an edit sheet without the Idea / Restaurant / Film switch when the idea disappears in a refresh", () => {
  const { rerender } = render(sheet([idea]));
  rerender(sheet([]));

  expect(screen.getByRole("heading", { name: "Edit idea" })).toBeTruthy();
  expect(screen.queryByRole("group", { name: "What are you adding?" })).toBeNull();
});
