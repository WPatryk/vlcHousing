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

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/ui/toast_store", () => ({ showToast: vi.fn() }));
vi.mock("@/app/actions", () => ({ addCargoBoxAction: vi.fn(), updateCargoBoxAction: vi.fn(), updateCargoStatusAction: vi.fn(), deleteCargoBoxAction: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const box = { ...buildMockCargoBox(), id: 7, boxNumber: "Box #07", channel: "Car Trunk", title: "Kitchen", status: "packing", placement: "trunk" };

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
