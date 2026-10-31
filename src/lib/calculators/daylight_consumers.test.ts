import { describe, expect, it } from "vitest";
import type { TripOvernightStay } from "@/db/schema";
import { getDaylight } from "./daylight";
import { buildActivePlan, classifyApplication, findBanner } from "./trip_workspace";
import { compareRoute } from "./route_comparison";
import { suggestReplans } from "./trip_replan";
import { LEGACY_TRIP_SETTINGS as DEFAULT_TRIP_SETTINGS } from "@/tests/fixtures/trip";
import { computeSavedTrip } from "./trip_settings";
import { buildTripDocuments } from "../export/trip_documents";

describe("daylight plan consumers", () => {
  it("prices the additional daylight nights instead of the saved minimum-night schedule", () => {
    const settings = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, pinnedAnchors: ["departure", "arrival"],
      departureAt: "2026-11-03T10:00:00+01:00", arrivalAt: "2026-11-08T18:00:00+01:00", earliestStartLocalTime: "10:00", darkness: "forbid" }, []);
    const compared = compareRoute(settings, "R1", { consumptionLPer100Km: 8.5 }, [], 4.3);
    expect(compared.plan.feasible).toBe(true);
    expect(compared.costs.hotels).toEqual({ nights: 5, totalEur: 500 });
    expect(compared.costs.isComplete).toBe(false);
  });
  it.each(["2026-11-03T21:00:00+01:00", "2026-11-03T23:59:00+01:00", "2026-11-04T00:01:00+01:00", "2026-11-04T01:00:00+01:00", "2026-11-04T05:30:00+01:00"])("does not flag an on-time hotel arrival as a delay when reopened at %s", now => {
    const saved = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" }, []);
    const settings = { ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" as const, departureAt: saved.departureAt };
    const position = { kmFromStart: 647.2, at: "2026-11-03T21:00:00+01:00" };
    const input = { settings, stays: [], position, now, daylight: getDaylight };
    const active = buildActivePlan(input);
    expect(active.plan.feasible).toBe(true);
    expect(active.plan.warnings.filter(warning => warning.code === "DAY_TOO_LONG")).toEqual([]);
    expect(findBanner({ ...input, active }).options).toEqual([]);
  });
  it.each([
    [647.2, "2026-11-04T01:00:00+01:00"], [1409.1, "2026-11-05T01:00:00+01:00"], [2151, "2026-11-06T01:00:00+01:00"],
  ] as const)("does not flag an after-midnight check-in at km %s with or without booked nights", (kmFromStart, at) => {
    const saved = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" }, []);
    const settings = { ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" as const, departureAt: saved.departureAt };
    const position = { kmFromStart, at };
    const bookings = ["de-dresden", "fr-mulhouse", "fr-beziers"].map((nodeId, index): TripOvernightStay => ({ nightIndex: index + 1, nodeId, status: "locked",
      hotelName: null, address: null, phone: null, bookingUrl: null, bookingRef: null, nightRateEur: null, parkingFeeEur: null, garageHeightLimitM: null,
      parkingSecurityType: null, notes: null, updatedBy: "Patryk", updatedAt: "2026-10-26T12:00:00Z" }));
    for (const stays of [[], bookings]) {
      const input = { settings, stays, position, now: at, daylight: getDaylight };
      const active = buildActivePlan(input);
      expect(active.plan.feasible).toBe(true);
      expect(active.plan.warnings.filter(warning => warning.code === "DAY_TOO_LONG")).toEqual([]);
      expect(findBanner({ ...input, active }).options).toEqual([]);
    }
  });
  it("keeps progress recorded after the saved departure while the derived daylight departure is still waiting", () => {
    const saved = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, darkness: "forbid", earliestStartLocalTime: "06:00" }, []);
    const position = { kmFromStart: 225, at: "2026-11-03T06:10:00+01:00" };
    const active = buildActivePlan({ settings: saved, stays: [], position, now: position.at, daylight: getDaylight });
    expect(active.isFromPosition).toBe(true);
    expect(active.plan.days[0].startKm).toBe(225);
    expect(active.plan.derived.departureAt).toBe("2026-11-03T06:00:00+01:00");
    expect(active.plan.warnings.filter(warning => warning.code === "AFTER_DARK")).toEqual([]);
  });
  it("shares the corrected itinerary while keeping daylight-free saved arrival and target separate", () => {
    const settings = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" }, []);
    const active = buildActivePlan({ settings, stays: [], daylight: getDaylight });
    const compared = compareRoute(settings, "R1", { consumptionLPer100Km: 8.5 }, [], 4.3);
    const documents = buildTripDocuments({ plan: { ...settings, id: 1, planVersion: 0, previousPlan: null, pinnedAnchors: settings.pinnedAnchors.join(","), speedCapKmh: settings.speedCapKmh ?? null,
      updatedBy: null, updatedAt: "2026-10-26T12:00:00Z" }, stays: [] });
    // Captured with the real provider in real-forbid-capture.json after the red/green slices.
    expect(active.plan.days.at(-1)?.endAt).toBe("2026-11-06T14:50:26.296+01:00");
    expect(active.plan.slackMinutes).toBe(9);
    expect(compared.plan).toEqual(active.plan);
    expect(documents.plan).toEqual(active.plan);
    expect(documents.scheduledArrivalAt).toBe("2026-11-06T14:22:00+01:00");
    expect(documents.targetArrivalAt).toBe("2026-11-06T15:00:00+01:00");
    expect(compared.costs.hotels).toEqual({ nights: 3, totalEur: 300 });
    expect(compared.costs.isComplete).toBe(false);
    expect(Number.isNaN(compared.costs.tolls.byCountry.FR)).toBe(true);
  });

  it("keeps an on-time after-midnight check-in daylight-only without proposing changes", () => {
    const settings = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" }, []);
    const position = { kmFromStart: 647.2, at: "2026-11-04T01:00:00+01:00" };
    const active = buildActivePlan({ settings, stays: [], position, now: position.at, daylight: getDaylight });
    expect(active.isFromPosition).toBe(true);
    expect(active.plan.feasible).toBe(true);
    expect(active.plan.days[0].blocks[0].startAt).toBe("2026-11-04T07:02:38.170+01:00");
    const proposals = suggestReplans({ route: active.route, settings: { ...DEFAULT_TRIP_SETTINGS, darkness: "forbid", departureAt: settings.departureAt }, position, now: position.at, lockedStays: [], daylight: getDaylight });
    expect(active.plan.warnings.filter(warning => warning.code === "DAY_TOO_LONG")).toEqual([]);
    expect(findBanner({ settings: { ...DEFAULT_TRIP_SETTINGS, darkness: "forbid", departureAt: settings.departureAt }, stays: [], position, now: position.at, daylight: getDaylight, active }).options).toEqual([]);
    expect(proposals).toEqual([]);
  });

  it("keeps an infeasible proposal out of apply even without a named hard warning", () => {
    const settings = { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T07:00:00+01:00" };
    const active = buildActivePlan({ settings, stays: [] });
    const position = { kmFromStart: 225, at: "2026-11-04T10:00:00+01:00" };
    const proposals = suggestReplans({ route: active.route, settings, position, now: position.at, lockedStays: [] });
    const plain = proposals.find(proposal => !proposal.requiresUnlock && proposal.plan.feasible)!;
    expect(classifyApplication({ ...plain, plan: { ...plain.plan, feasible: false, warnings: [] }, summary: { ...plain.summary, slackMinutes: 0 } })).toBe("not_applicable");
  });
});
