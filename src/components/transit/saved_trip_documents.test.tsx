// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { getTripStateAction } from "@/app/actions";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "@/lib/calculators/trip_settings";
import { TransitPocketCardModal } from "./TransitPocketCardModal";

vi.mock("@/app/actions", () => ({ getTripStateAction: vi.fn() }));
afterEach(cleanup);

function result(routeId: "R1" | "R3") {
  const plan = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, activeRouteId: routeId }, []);
  return { success: true as const, data: { plan: { ...plan, speedCapKmh: plan.speedCapKmh ?? null, id: 1 as const, planVersion: 0, previousPlan: null, pinnedAnchors: plan.pinnedAnchors.join(","), updatedAt: "2026-10-26T10:00:00Z", updatedBy: null }, stays: [], checkins: [] } };
}

it("reloads saved route content on reopening and never falls back to demo data on failure", async () => {
  vi.mocked(getTripStateAction).mockResolvedValue(result("R1"));
  const onClose = vi.fn();
  const view = render(<TransitPocketCardModal isOpen onClose={onClose} />);
  await waitFor(() => expect(screen.getByRole("dialog").textContent).toContain("PL_S8_A4"));
  expect(screen.getByRole("dialog").textContent).not.toContain("CHF 40");
  view.rerender(<TransitPocketCardModal isOpen={false} onClose={onClose} />);
  vi.mocked(getTripStateAction).mockResolvedValue(result("R3"));
  view.rerender(<TransitPocketCardModal isOpen onClose={onClose} />);
  await waitFor(() => expect(screen.getByRole("dialog").textContent).toContain("CHF 40"));
  expect(screen.getByRole("dialog").textContent).toContain("112 / 117 / 118 / 144");
  expect(screen.getByRole("dialog").textContent).not.toContain("WI 9928X");
  view.rerender(<TransitPocketCardModal isOpen={false} onClose={onClose} />);
  vi.mocked(getTripStateAction).mockRejectedValue(new Error("offline"));
  view.rerender(<TransitPocketCardModal isOpen onClose={onClose} />);
  expect((await screen.findByRole("alert")).textContent).toContain("Could not load saved trip");
  expect(screen.queryByText("CHF 40", { exact: false })).toBeNull();
});
