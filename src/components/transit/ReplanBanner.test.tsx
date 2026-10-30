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
import { cancelOvernightStayAction, saveTripSettingsAction, upsertOvernightStayAction } from "@/app/actions";
import { ReplanBanner } from "./ReplanBanner";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({
  saveTripSettingsAction: vi.fn(async () => ({ success: true, data: {} })),
  upsertOvernightStayAction: vi.fn(async () => ({ success: true, data: {} })),
  cancelOvernightStayAction: vi.fn(async () => ({ success: true, data: {} })),
}));

const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
const settings = { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T07:00:00+01:00" };
const at = "2026-11-04T10:00:00+01:00";
const replans = (node: string, lockedStays: { nightIndex: number; nodeId: string }[] = []) =>
  suggestReplans({ route, settings, position: { kmFromStart: kmFromStart(route, node), at }, now: at, lockedStays, daylight: getDaylight });

function renderBanner(options: ReturnType<typeof replans>) {
  return render(<LanguageProvider initialLanguage="en"><ReplanBanner options={options} current={{ settings, heldStays: [] }} route={route} isAhead={false} /></LanguageProvider>);
}

beforeEach(() => { vi.clearAllMocks(); resetToastStore(); });
afterEach(cleanup);

it("applies a plain driving change with one tap, as a held stop that can be undone", async () => {
  const extend = replans("pl-wroclaw").find(option => option.kind === "extend_today")!;
  renderBanner([extend]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  await waitFor(() => expect(upsertOvernightStayAction).toHaveBeenCalledWith(expect.objectContaining(extend.suggestedStays[0])));
  expect(saveTripSettingsAction).not.toHaveBeenCalled();
  await waitFor(() => expect(getToasts()).toHaveLength(1));
  await getToasts()[0].action!.onClick();
  expect(cancelOvernightStayAction).toHaveBeenCalledWith({ nightIndex: extend.suggestedStays[0].nightIndex });
});

it("saves a moved arrival only after the confirmation shows the old and new arrival", async () => {
  const addNight = replans("pl-sieradz").find(option => option.kind === "add_night")!;
  renderBanner([addNight]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByTestId("replan-confirm-arrival").textContent).toContain("Fri 6 Nov, 15:00 → Sat 7 Nov, 15:00");
  expect(saveTripSettingsAction).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Move arrival" }));
  await waitFor(() => expect(saveTripSettingsAction).toHaveBeenCalledWith(expect.objectContaining({ days: 5, arrivalAt: "2026-11-07T15:00:00+01:00", expectedRouteId: expect.any(String), expectedEntryLeg: "PL_S8_A4" })));
});

it("leaves everything unchanged when the confirmation is cancelled", () => {
  const addNight = replans("pl-sieradz").find(option => option.kind === "add_night")!;
  renderBanner([addNight]);
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(saveTripSettingsAction).not.toHaveBeenCalled();
});

it("offers no way to apply an option that would move a locked hotel", () => {
  const blocked = replans("pl-sieradz", [{ nightIndex: 3, nodeId: "fr-beziers" }]).filter(option => option.requiresUnlock);
  expect(blocked.length).toBeGreaterThan(0);
  renderBanner(blocked);
  expect(screen.getAllByText("Unlock first")).toHaveLength(blocked.length);
  expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
});
