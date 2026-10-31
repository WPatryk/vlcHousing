// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { addCargoBoxAction, updateCargoStatusAction } from "@/app/actions";
import { showToast } from "@/lib/ui/toast_store";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { ROOF_BOX_NOT_FITTED_ERROR } from "@/lib/calculators/cargo_budget";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { buildMockCargoBox } from "../../../../tests/fixtures/factories";
import { CargoWorkspace } from "../CargoWorkspace";
import { CargoBoxCard } from "./CargoBoxCard";
import { CargoBoxFormModal } from "./CargoBoxFormModal";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/ui/toast_store", () => ({ showToast: vi.fn() }));
vi.mock("@/app/actions", () => ({ addCargoBoxAction: vi.fn(), updateCargoBoxAction: vi.fn(), updateCargoStatusAction: vi.fn(), deleteCargoBoxAction: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const box = { ...buildMockCargoBox(), id: 7, boxNumber: "Box #07", channel: "Car Trunk", title: "Kitchen", status: "packing", placement: "trunk" };

it.each([
  { language: "en" as const, carrierName: "Other", expectedName: "Other courier" },
  { language: "pl" as const, carrierName: "Other", expectedName: "Inny przewoźnik" },
  { language: "pl" as const, carrierName: "DPD", expectedName: "DPD" },
])("shows $expectedName on a heavy parcel and its weight-limit hint", ({ language, carrierName, expectedName }) => {
  const parcel = { ...box, channel: "Courier Freight", carrierName, weightKg: 32, trackingCode: "PARCEL-07", trackingUrl: "https://example.com/parcel/07" };
  const card = render(<LanguageProvider initialLanguage={language}><CargoBoxCard box={parcel} onStatusChange={vi.fn()} onInspect={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} /></LanguageProvider>);
  expect(screen.getByText(expectedName, { selector: "span" })).toBeTruthy();
  expect(screen.getByText(`>31.5kg (${expectedName})`)).toBeTruthy();
  expect(screen.getByRole("link", { name: expectedName }).getAttribute("href")).toBe("https://example.com/parcel/07");
  card.unmount();
  render(<LanguageProvider initialLanguage={language}><CargoBoxFormModal isOpen editingBox={parcel} onClose={vi.fn()} onSubmit={vi.fn()} isRoofBoxFitted /></LanguageProvider>);
  expect(screen.getByText(language === "pl"
    ? `Limit wagi dla wybranego przewoźnika: 31.5 kg (${expectedName})`
    : `Max weight limit for selected carrier: 31.5 kg (${expectedName})`)).toBeTruthy();
});

it("announces a box status change and its undo in Polish", async () => {
  vi.mocked(updateCargoStatusAction).mockResolvedValue({ success: true } as never);
  render(<LanguageProvider initialLanguage="pl"><CargoWorkspace cargoBoxes={[box]} selectedPartner="all" profile={DEFAULT_RELOCATION_PROFILE} /></LanguageProvider>);
  const status = screen.getAllByRole("combobox").find(select => (select as HTMLSelectElement).value === "packing")!;
  fireEvent.change(status, { target: { value: "packed" } });
  expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ message: "Box #07: zmieniono status na „Spakowany”.", action: expect.objectContaining({ label: "Cofnij" }) }));
});

it("explains a refused roof-box placement in Polish and does not claim the box was added", async () => {
  vi.mocked(addCargoBoxAction).mockResolvedValue({ success: false, error: ROOF_BOX_NOT_FITTED_ERROR });
  const view = render(<LanguageProvider initialLanguage="pl"><CargoWorkspace cargoBoxes={[]} selectedPartner="all" profile={DEFAULT_RELOCATION_PROFILE} /></LanguageProvider>);
  fireEvent.click(screen.getAllByRole("button", { name: /Dodaj karton/i })[0]);
  const form = view.container.querySelector("form")!;
  fireEvent.change(form.querySelector("input[name=boxNumber]")!, { target: { value: "Box #08" } });
  fireEvent.change(form.querySelector("input[name=title]")!, { target: { value: "Coats" } });
  fireEvent.change(form.querySelector("select[name=placement]")!, { target: { value: "roof_box" } });
  fireEvent.submit(form);
  await waitFor(() => expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ type: "error",
    message: "Box dachowy nie jest zamontowany, więc karton nie może trafić na dach. Wybierz bagażnik lub kabinę. Niczego nie zapisano." })));
  expect(showToast).not.toHaveBeenCalledWith(expect.objectContaining({ type: "success" }));
});
