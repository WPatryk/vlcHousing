// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { composeRoute, kmFromStart } from "@/lib/routes/route_catalog";
import { getDaylight } from "@/lib/calculators/daylight";
import { suggestReplans } from "@/lib/calculators/trip_replan";
import { LEGACY_TRIP_SETTINGS as DEFAULT_TRIP_SETTINGS } from "@/tests/fixtures/trip";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { getToasts, resetToastStore } from "@/lib/ui/toast_store";
import { saveCompleteTripAction } from "@/app/actions";
import { ReplanBanner } from "./ReplanBanner";
import { PLAN_CHANGED_ERROR } from "@/lib/actions/trip_validation";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({
  saveCompleteTripAction: vi.fn(async () => ({ success: true, data: { planVersion: 1 } })),
}));

const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
const settings = { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T07:00:00+01:00" };
const at = "2026-11-04T10:00:00+01:00";
const replans = (node: string, lockedStays: { nightIndex: number; nodeId: string }[] = []) =>
  suggestReplans({ route, settings, position: { kmFromStart: kmFromStart(route, node), at }, now: at, lockedStays, daylight: getDaylight });

function renderBanner(options: ReturnType<typeof replans>) {
  return render(<LanguageProvider initialLanguage="en"><ReplanBanner options={options} current={{ settings, heldStays: [] }} route={route} isAhead={false} /></LanguageProvider>);
}

beforeEach(() => { vi.resetAllMocks(); resetToastStore(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("applies a plain driving change with one tap, as a held stop that can be undone", async () => {
  const extend = replans("pl-wroclaw").find(option => option.kind === "extend_today")!;
  renderBanner([extend]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  await waitFor(() => expect(saveCompleteTripAction).toHaveBeenCalledWith(expect.objectContaining({ upserts: expect.arrayContaining([expect.objectContaining(extend.suggestedStays[0])]), expectedPlanVersion: 0 })));
  await waitFor(() => expect(getToasts()).toHaveLength(1));
  await getToasts()[0].action!.onClick();
  expect(saveCompleteTripAction).toHaveBeenLastCalledWith(expect.objectContaining({ cancelNights: expect.arrayContaining([extend.suggestedStays[0].nightIndex]), expectedPlanVersion: 1 }));
});

it("saves a moved arrival only after the confirmation shows the old and new arrival", async () => {
  const addNight = replans("pl-sieradz").find(option => option.kind === "add_night")!;
  renderBanner([addNight]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByTestId("replan-confirm-arrival").textContent).toContain("Fri 6 Nov, 15:00 → Sat 7 Nov, 15:00");
  expect(saveCompleteTripAction).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Move arrival" }));
  await waitFor(() => expect(saveCompleteTripAction).toHaveBeenCalledWith(expect.objectContaining({ days: 5, arrivalAt: "2026-11-07T15:00:00+01:00", expectedRouteId: expect.any(String), expectedEntryLeg: "PL_S8_A4" })));
});

it("leaves everything unchanged when the confirmation is cancelled", () => {
  const addNight = replans("pl-sieradz").find(option => option.kind === "add_night")!;
  renderBanner([addNight]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(saveCompleteTripAction).not.toHaveBeenCalled();
});

it("offers no way to apply an option that would move a locked hotel", () => {
  const blocked = replans("pl-sieradz", [{ nightIndex: 3, nodeId: "fr-beziers" }]).filter(option => option.requiresUnlock);
  expect(blocked.length).toBeGreaterThan(0);
  renderBanner(blocked);
  expect(screen.getAllByText("Unlock first")).toHaveLength(blocked.length);
  expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
});

it("explains an outdated apply without attempting a reversal or claiming success", async () => {
  vi.mocked(saveCompleteTripAction).mockResolvedValue({ success: false, error: PLAN_CHANGED_ERROR });
  renderBanner([replans("pl-wroclaw").find(option => option.kind === "extend_today")!]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect((await screen.findByRole("alert")).textContent).toBe("The trip was changed on another screen. Reload to see the latest plan before saving.");
  expect(screen.getByRole("button", { name: "Reload latest plan" })).toBeDefined();
  expect(saveCompleteTripAction).toHaveBeenCalledTimes(1);
  expect(getToasts()).toEqual([]);
});

it("does not send or queue an offline adjustment", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  renderBanner([replans("pl-wroclaw").find(option => option.kind === "extend_today")!]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Trip changes need an internet connection. Nothing was saved or queued.");
  expect(saveCompleteTripAction).not.toHaveBeenCalled();
  expect(getToasts()).toEqual([]);
});

it("offers a reload from the undo notification when a newer plan prevents undo", async () => {
  renderBanner([replans("pl-wroclaw").find(option => option.kind === "extend_today")!]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  await waitFor(() => expect(getToasts()).toHaveLength(1));
  vi.mocked(saveCompleteTripAction).mockResolvedValue({ success: false, error: PLAN_CHANGED_ERROR });
  await getToasts()[0].action!.onClick();
  expect(getToasts().at(-1)).toMatchObject({ type: "error", message: "The trip was changed on another screen. Reload to see the latest plan before saving.", action: { label: "Reload latest plan" } });
});
