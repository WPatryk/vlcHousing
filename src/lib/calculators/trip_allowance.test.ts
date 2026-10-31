import { describe, expect, it } from "vitest";
import type { TripOvernightStay } from "@/db/schema";
import { previewDepartureException, previewDrivingAllowance } from "./trip_allowance";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip, type TripSettings } from "./trip_settings";
import { composeRoute, kmFromStart } from "../routes/route_catalog";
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
  const saved = { ...computed, id: 1 as const, planVersion: 1, previousPlan: null, pinnedAnchors: computed.pinnedAnchors.join(","), speedCapKmh: computed.speedCapKmh ?? null, updatedAt: "2026-10-31T00:00:00Z", updatedBy: null };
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
    stays: [{ nightIndex: 1, nodeId: "de-dresden", status: "suggested", hotelName: "Keep this stop", address: null, phone: null, bookingUrl: null, bookingRef: null, nightRateEur: null,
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

describe("departure exception preview", () => {
  const saved: TripSettings = { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"] };
  const withTime = (date: string, time: string): TripSettings => ({ ...saved, dayDepartureTimes: [{ date, time }] });
  const overnight = { kmFromStart: kmFromStart(composeRoute("R1", "PL_S8_A4", "a72"), "de-dresden"), at: "2026-11-03T19:45:00+01:00", source: "tap" as const };
  const stay = (overrides: Partial<TripOvernightStay>): TripOvernightStay => ({ nightIndex: 2, nodeId: "fr-mulhouse", status: "locked", hotelName: "Keep this hotel",
    address: null, phone: null, bookingUrl: null, bookingRef: null, nightRateEur: null, parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null,
    updatedBy: "Patryk", updatedAt: "2026-10-31T00:00:00Z", ...overrides });
  const preview = (settings: TripSettings, extra: Partial<Parameters<typeof previewDepartureException>[0]> = {}) => previewDepartureException({ settings, saved,
    previousDepartureAt: saved.departureAt!, stays: [], now: "2026-11-01T10:00:00+01:00", daylight: getDaylight, ...extra });

  it("previews a later start for a future date and keeps the arrival when it still fits", () => {
    const result = preview(withTime("2026-11-04", "09:30"));
    expect(result.canSave).toBe(true);
    expect(result.active.plan.days[1]).toMatchObject({ date: "2026-11-04", startAt: "2026-11-04T09:30:00+01:00", overnightNodeId: "fr-mulhouse" });
    expect(result.active.plan.days.at(-1)?.endAt).toBe("2026-11-06T14:22:00+01:00");
  });

  it.each([
    ["an earlier trip date", "2026-11-03"],
    ["today", "2026-11-04"],
  ])("refuses %s once the trip is under way", (_name, date) => {
    const result = preview(withTime(date, "09:30"), { position: overnight, checkins: [overnight], now: "2026-11-04T07:30:00+01:00" });
    expect(result.isDateRefused).toBe(true);
    expect(result.canSave).toBe(false);
  });

  it("refuses a date that a check-in has already reached even when this phone's clock is earlier", () => {
    const reached = { ...overnight, at: "2026-11-04T08:00:00+01:00" };
    const result = preview(withTime("2026-11-04", "09:30"), { position: reached, checkins: [reached], now: "2026-11-03T22:00:00+01:00" });
    expect(result.isDateRefused).toBe(true);
    expect(result.canSave).toBe(false);
  });

  it("allows tomorrow once the trip is under way", () => {
    expect(preview(withTime("2026-11-05", "11:00"), { position: overnight, checkins: [overnight], now: "2026-11-04T07:30:00+01:00" }).canSave).toBe(true);
  });

  it("refuses the first trip date while the departure itself is pinned, but moves a derived departure", () => {
    expect(preview(withTime("2026-11-03", "09:30")).isDateRefused).toBe(true);
    const derived = { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T07:00:00+01:00" };
    const result = previewDepartureException({ settings: { ...derived, dayDepartureTimes: [{ date: "2026-11-03", time: "12:00" }] }, saved: derived,
      previousDepartureAt: derived.departureAt, stays: [], now: "2026-11-01T10:00:00+01:00", daylight: getDaylight });
    expect(result.isDateRefused).toBe(false);
    expect(result.active.plan.derived.departureAt).toBe("2026-11-03T12:00:00+01:00");
  });

  it("refuses clearing a past date's departure time", () => {
    const result = previewDepartureException({ settings: saved, saved: withTime("2026-11-04", "09:30"), previousDepartureAt: saved.departureAt!,
      stays: [], position: overnight, checkins: [overnight], now: "2026-11-05T07:30:00+01:00", daylight: getDaylight });
    expect(result.isDateRefused).toBe(true);
  });

  it("lists a booked night the change would make unreachable and refuses saving", () => {
    const booked = [stay({}), stay({ nightIndex: 3, nodeId: "fr-beziers" })];
    const result = preview(withTime("2026-11-05", "23:00"), { stays: booked });
    expect(result.conflicts).toEqual([booked[1]]);
    expect(result.canSave).toBe(false);
    expect(preview(withTime("2026-11-05", "20:00"), { stays: booked })).toMatchObject({ conflicts: [], canSave: true });
  });

  it("lists a held stop the change would drop and refuses saving", () => {
    const held = stay({ nightIndex: 3, nodeId: "fr-beziers", status: "suggested" });
    const result = preview(withTime("2026-11-06", "13:00"), { stays: [held] });
    expect(result.conflicts).toEqual([held]);
    expect(result.canSave).toBe(false);
    expect(preview(withTime("2026-11-04", "09:30"), { stays: [held] })).toMatchObject({ conflicts: [], canSave: true });
  });

  it("keeps a booked night and shows a late Valencia arrival as unsaveable until the target arrival moves", () => {
    const booked = [stay({ nightIndex: 3, nodeId: "fr-beziers" })];
    expect(preview(withTime("2026-11-06", "13:00"), { stays: booked }).canSave).toBe(false);
    const moved = preview({ ...withTime("2026-11-06", "13:00"), arrivalAt: "2026-11-06T22:00:00+01:00" }, { stays: booked });
    expect(moved.canSave).toBe(true);
    expect(moved.active.plan.days.at(-1)).toMatchObject({ startAt: "2026-11-06T13:00:00+01:00", endAt: "2026-11-06T20:22:00+01:00" });
  });

  it("uses the saved departure time in reopened documents and the shared budget projection", () => {
    const computed = computeSavedTrip(withTime("2026-11-04", "09:30"), []);
    const row = { ...computed, id: 1 as const, planVersion: 1, previousPlan: null, pinnedAnchors: computed.pinnedAnchors.join(","), speedCapKmh: computed.speedCapKmh ?? null, updatedAt: "2026-10-31T00:00:00Z", updatedBy: null };
    const documents = buildTripDocuments({ plan: row, stays: [] });
    const budget = compareRoute(computed, "R1", { consumptionLPer100Km: 8.5 }, [], 4.3);
    expect(computed.dayDepartureTimes).toEqual([{ date: "2026-11-04", time: "09:30" }]);
    expect(documents.plan.days[1].startAt).toBe("2026-11-04T09:30:00+01:00");
    expect(budget.plan.days[1].startAt).toBe("2026-11-04T09:30:00+01:00");
    expect(budget.costs.tolls.totalEur).toBeNaN();
  });
});
