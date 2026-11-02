// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { updatePropertyStatusAction, updateRelocationProfileAction } from "@/app/actions";
import { LanguageProvider, useLanguage } from "@/lib/i18n/LanguageContext";
import { getToasts, resetToastStore } from "@/lib/ui/toast_store";
import { PropertyIngestionModal } from "@/components/housing/PropertyIngestionModal";
import { ScheduleViewingModal } from "@/components/housing/ScheduleViewingModal";
import { HousingEditModal } from "./HousingEditModal";
import { useHousingWorkspace } from "./useHousingWorkspace";
import { buildMockProperty } from "../../../../tests/fixtures/factories";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/actions", () => ({
  addPropertyAction: vi.fn(),
  updatePropertyStatusAction: vi.fn(),
  updatePropertyAction: vi.fn(),
  deletePropertyAction: vi.fn(),
  deletePropertiesBulkAction: vi.fn(),
  schedulePropertyViewingAction: vi.fn(),
  updateRelocationProfileAction: vi.fn(),
}));
afterEach(() => { cleanup(); resetToastStore(); localStorage.clear(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

function SwitchToEnglish() {
  const { setLanguage } = useLanguage();
  return <button onClick={() => setLanguage("en")}>English</button>;
}

const property = buildMockProperty({ id: 7, title: "Piso luminoso en Ruzafa", status: "interested" });

it("explains an invalid rent in the selected language and follows a language switch", () => {
  render(<LanguageProvider initialLanguage="pl"><SwitchToEnglish />
    <HousingEditModal property={property} isOpen onClose={() => {}} onSave={() => {}} onDelete={() => {}} />
  </LanguageProvider>);
  fireEvent.change(screen.getByLabelText(/^Czynsz \(€ miesięcznie\)/), { target: { value: "0" } });
  fireEvent.submit(screen.getByRole("button", { name: "Zapisz zmiany" }).closest("form")!);
  expect(screen.getByText("Wpisz czynsz miesięczny większy niż 0 €.")).toBeTruthy();
  expect(screen.queryByText("Monthly rent must be greater than €0")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "English" }));
  expect(screen.getByText("Enter a monthly rent above €0.")).toBeTruthy();
});

function renderWorkspace(language: "en" | "pl") {
  const wrapper = ({ children }: { children: React.ReactNode }) => <LanguageProvider initialLanguage={language}>{children}</LanguageProvider>;
  return renderHook(() => useHousingWorkspace({ properties: [property], selectedPartner: "all" }), { wrapper });
}

it("announces a status change after the save with the translated status and Undo", async () => {
  vi.mocked(updatePropertyStatusAction).mockResolvedValue({ success: true });
  const { result } = renderWorkspace("pl");
  await act(async () => { result.current.viewProps.onStatusChange(7, "visited"); });
  const [toast] = getToasts();
  const message = typeof toast.message === "function" ? toast.message("pl") : toast.message;
  const undo = toast.action?.label;
  expect(message).toBe("„Piso luminoso en Ruzafa”: Obejrzane");
  expect(typeof undo === "function" ? undo("pl") : undo).toBe("Cofnij");
});

it("reports a failed status change instead of confirming it", async () => {
  vi.mocked(updatePropertyStatusAction).mockRejectedValue(new Error("network down"));
  const { result } = renderWorkspace("en");
  await act(async () => { result.current.viewProps.onStatusChange(7, "applied"); });
  const messages = getToasts().map((toast) => typeof toast.message === "function" ? toast.message("en") : toast.message);
  expect(messages).toEqual(["Could not confirm the save. Reload and check the latest details before trying again."]);
});

it("explains in Polish that a listing link from an unsupported site was refused", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ success: false, error: "Use an HTTPS URL from a supported property portal" }) }));
  render(<LanguageProvider initialLanguage="pl">
    <PropertyIngestionModal isOpen onClose={() => {}} onSaveProperty={async () => {}} initialUrl="https://www.example.com/piso/1" />
  </LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Wczytaj link" }));
  expect(await screen.findByText("Użyj linku https z serwisu Idealista, Fotocasa, Habitaclia, Pisos.com lub Spotahome.")).toBeTruthy();
  expect(screen.queryByText(/supported property portal/)).toBeNull();
});

it("confirms a viewing only after it is saved and explains a failed save", async () => {
  const onSchedule = vi.fn().mockRejectedValue(new Error("offline"));
  render(<LanguageProvider initialLanguage="pl">
    <ScheduleViewingModal property={property} isOpen onClose={() => {}} onSchedule={onSchedule} isPending={false} />
  </LanguageProvider>);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Zapisz oglądanie" })); });
  expect(onSchedule).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("alert").textContent).toBe("Nie udało się potwierdzić zapisu. Odśwież i sprawdź najnowsze dane przed kolejną próbą.");
  expect(getToasts().filter((toast) => toast.type === "success")).toEqual([]);
});

it("keeps a refused housing calculator save as a code for translated recovery", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: "TRIP_REQUIRES_CONNECTION" });
  const { result } = renderWorkspace("pl");
  await act(async () => { result.current.statsProps.onWarsawGrossPlnChange(3100); });
  expect(result.current.simulatorSaveProblem).toBe("TRIP_REQUIRES_CONNECTION");
});
