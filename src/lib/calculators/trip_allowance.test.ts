import { expect, it } from "vitest";
import { previewDrivingAllowance } from "./trip_allowance";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "./trip_settings";
import { getDaylight } from "./daylight";
import { buildTripDocuments } from "../export/trip_documents";
import { compareRoute } from "./route_comparison";
import { buildRouteMap } from "../maps/active_route_map";

it("shows an infeasible remaining-route preview without moving recorded progress", () => {
  const preview = previewDrivingAllowance({ settings: { ...DEFAULT_TRIP_SETTINGS,
    departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"],
    dayDrivingAllowances: [{ date: "2026-11-04", scope: "remaining", minutes: 1 }] }, previousDepartureAt: "2026-11-03T12:00:00+01:00", stays: [],
    position: { kmFromStart: 300, at: "2026-11-04T00:15:00+01:00" }, now: "2026-11-04T00:15:00+01:00", daylight: getDaylight });
  expect(preview.canSave).toBe(false);
  expect(preview.active.plan.days[0].startKm).toBe(300);
});

it("uses the saved allowance in reopened documents and the shared budget projection", () => {
  const computed = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"],
    dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 360 }] }, []);
  const saved = { ...computed, id: 1 as const, planVersion: 1, pinnedAnchors: computed.pinnedAnchors.join(","), speedCapKmh: computed.speedCapKmh ?? null, updatedAt: "2026-10-31T00:00:00Z", updatedBy: null };
  const documents = buildTripDocuments({ plan: saved, stays: [] });
  const budget = compareRoute(computed, "R1", { consumptionLPer100Km: 8.5 }, [], 4.3);
  const map = buildRouteMap({ route: documents.route, plan: documents.plan, stays: [] });
  expect(documents.itinerary[0]).toMatchObject({ overnightNodeId: "pl-wroclaw", endKm: 373.7 });
  expect(budget.plan.days[0]).toMatchObject({ overnightNodeId: "pl-wroclaw", endKm: 373.7 });
  expect(documents.scheduledArrivalAt).toBe("2026-11-06T14:22:00+01:00");
  expect(budget.costs.tolls.totalEur).toBeNaN();
  expect(map.markers.find(marker => marker.night === 1)).toMatchObject({ id: "pl-wroclaw", state: "suggested" });
  expect(map.position).toBeUndefined();
});

it("does not reinterpret a held stop as a different calendar night when departure changes", () => {
  const preview = previewDrivingAllowance({ settings: { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-04T12:00:00+01:00",
    arrivalAt: "2026-11-07T15:00:00+01:00", pinnedAnchors: ["departure", "arrival"],
    dayDrivingAllowances: [{ date: "2026-11-04", scope: "today", minutes: 720 }] },
    previousDepartureAt: "2026-11-03T12:00:00+01:00",
    stays: [{ nightIndex: 1, nodeId: "de-dresden", status: "suggested", hotelName: "Keep this stop", address: null, phone: null, bookingRef: null, nightRateEur: null,
      parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null, updatedBy: "Patryk", updatedAt: "2026-10-31T00:00:00Z" }],
    now: "2026-11-03T11:00:00+01:00", daylight: getDaylight });
  expect(preview.canSave).toBe(false);
});

it.each([
  { kmFromStart: 0, at: "2026-11-01T09:00:00+01:00" },
  { kmFromStart: 5, at: "2026-11-03T11:00:00+01:00" },
])("can save a feasible allowance when the latest check-in is before departure (km $kmFromStart)", position => {
  const preview = previewDrivingAllowance({ settings: { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"],
    dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 360 }] }, previousDepartureAt: "2026-11-03T12:00:00+01:00", stays: [],
    position, now: position.at, daylight: getDaylight });
  expect(preview.active.plan.feasible).toBe(true);
  expect(preview.canSave).toBe(true);
});
