// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "@/lib/i18n/LanguageContext";
import { TimelineWorkspace } from "@/components/workspaces/TimelineWorkspace";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { dismissAllToasts } from "@/lib/ui/toast_store";
import { toggleMilestoneStatusAction } from "@/app/actions";
import { buildMockTask } from "../../../tests/fixtures/factories";
import { AddMilestoneModal } from "./MilestoneModals";
import { MissionControlWorkspace } from "@/components/workspaces/MissionControlWorkspace";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ toggleMilestoneStatusAction: vi.fn(), addMilestoneAction: vi.fn(), updateMilestoneAction: vi.fn(), deleteMilestoneAction: vi.fn() }));
afterEach(() => { cleanup(); dismissAllToasts(); localStorage.clear(); vi.resetAllMocks(); });

function SwitchLanguage() {
  const { setLanguage } = useLanguage();
  return <button onClick={() => setLanguage("en")}>English</button>;
}

it("confirms a saved task in Polish and keeps the title and undo when language changes", async () => {
  vi.mocked(toggleMilestoneStatusAction).mockResolvedValue({ success: true, newStatus: "completed" });
  render(<LanguageProvider initialLanguage="pl"><SwitchLanguage /><ToastContainer /><TimelineWorkspace
    milestones={[buildMockTask({ id: 82, title: "Call $& Anna / Zadzwoń", phaseId: 2 })]} selectedPartner="all"
  /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Oznacz jako zrobione: Call $& Anna / Zadzwoń" }));
  await screen.findByText("Zrobione: „Call $& Anna / Zadzwoń”.");
  fireEvent.click(screen.getByText("English"));
  expect(screen.getByText("Completed: “Call $& Anna / Zadzwoń”.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(toggleMilestoneStatusAction).toHaveBeenLastCalledWith(82, "completed"));
});

it("shows recovery guidance instead of claiming completion when saving is uncertain", async () => {
  vi.mocked(toggleMilestoneStatusAction).mockRejectedValue(new Error("private database detail"));
  render(<LanguageProvider initialLanguage="pl"><ToastContainer /><TimelineWorkspace
    milestones={[buildMockTask({ id: 82, title: "Call Anna", phaseId: 2 })]} selectedPartner="all"
  /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Oznacz jako zrobione: Call Anna" }));
  await screen.findByText("Nie udało się potwierdzić zmiany. Odśwież stronę i sprawdź zadanie przed ponowną próbą.");
  expect(screen.queryByText(/private database detail/)).toBeNull();
  expect(screen.queryByRole("button", { name: "Cofnij" })).toBeNull();
});

it("offers Polish task fields while sending the saved stage and owner values unchanged", async () => {
  const onAdd = vi.fn().mockResolvedValue(undefined);
  render(<LanguageProvider initialLanguage="pl"><AddMilestoneModal isOpen onClose={vi.fn()}
    activePhaseId={2} isPending={false} onAdd={onAdd}
  /></LanguageProvider>);
  fireEvent.change(screen.getByRole("textbox", { name: "Nazwa zadania" }), { target: { value: "Call Anna" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Kto się tym zajmie?" }), { target: { value: "Marlena" } });
  fireEvent.click(screen.getByRole("button", { name: "Dodaj zadanie" }));
  await waitFor(() => expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ title: "Call Anna", phaseId: 2, assignedTo: "Marlena" })));
});

it("asks for a task title and date in Polish instead of silently ignoring a blank title", () => {
  const onAdd = vi.fn();
  render(<LanguageProvider initialLanguage="pl"><AddMilestoneModal isOpen onClose={vi.fn()} activePhaseId={2} isPending={false} onAdd={onAdd} /></LanguageProvider>);
  fireEvent.change(screen.getByRole("textbox", { name: "Nazwa zadania" }), { target: { value: "   " } });
  fireEvent.click(screen.getByRole("button", { name: "Dodaj zadanie" }));
  expect(screen.getByText("Wpisz nazwę zadania i wybierz termin.")).toBeTruthy();
  expect(onAdd).not.toHaveBeenCalled();
});

it("opens the housing section through the overview card's accessible button", () => {
  const onNavigateTab = vi.fn();
  render(<LanguageProvider initialLanguage="pl"><MissionControlWorkspace properties={[]} cargoBoxes={[]} milestones={[]} expenses={[]} selectedPartner="all" onNavigateTab={onNavigateTab} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Szukanie mieszkania Mieszkania: 0/ }));
  expect(onNavigateTab).toHaveBeenCalledWith("housing");
});

