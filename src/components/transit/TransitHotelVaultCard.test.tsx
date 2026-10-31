// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { getTripStateAction } from "@/app/actions";
import { computeSavedTrip } from "@/lib/calculators/trip_settings";
import { LEGACY_TRIP_SETTINGS as DEFAULT_TRIP_SETTINGS } from "@/tests/fixtures/trip";
import { TransitHotelVaultCard } from "./TransitHotelVaultCard";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ getTripStateAction: vi.fn(), saveOvernightBookingAction: vi.fn(), lockOvernightStayAction: vi.fn(), cancelOvernightStayAction: vi.fn() }));
afterEach(cleanup);

it("lists the daylight itinerary's nights while the saved schedule remains daylight-free", async () => {
  const saved = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, pinnedAnchors: ["departure", "arrival"],
    departureAt: "2026-11-03T10:00:00+01:00", arrivalAt: "2026-11-08T18:00:00+01:00", earliestStartLocalTime: "10:00", darkness: "forbid" }, []);
  vi.mocked(getTripStateAction).mockResolvedValue({ success: true, data: { plan: { ...saved, speedCapKmh: saved.speedCapKmh ?? null,
    id: 1, planVersion: 0, previousPlan: null, pinnedAnchors: saved.pinnedAnchors.join(","), updatedAt: "2026-10-26T12:00:00Z", updatedBy: null }, stays: [], checkins: [] } });
  render(<TransitHotelVaultCard />);
  // Real-provider capture in vault-capture.txt: five daylight nights versus three saved-plan nights.
  expect((await screen.findByTestId("overnight-1")).textContent).toContain("Wrocław");
  expect(await screen.findByTestId("overnight-5")).toBeDefined();
  expect(screen.queryByTestId("overnight-6")).toBeNull();
});
