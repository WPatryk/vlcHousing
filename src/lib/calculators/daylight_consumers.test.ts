import { describe, expect, it } from "vitest";
import { getDaylight } from "./daylight";
import { buildActivePlan, classifyApplication, findBanner } from "./trip_workspace";
import { compareRoute } from "./route_comparison";
import { suggestReplans } from "./trip_replan";
import { computeSavedTrip, DEFAULT_TRIP_SETTINGS } from "./trip_settings";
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
  it("does not flag an on-time evening arrival at the planned hotel as a delay", () => {
    const saved = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" }, []);
    const settings = { ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" as const, departureAt: saved.departureAt };
    const position = { kmFromStart: 647.2, at: "2026-11-03T21:00:00+01:00" };
    const input = { settings, stays: [], position, now: position.at, daylight: getDaylight };
    const active = buildActivePlan(input);
    expect(active.plan.feasible).toBe(true);
    expect(active.plan.warnings.filter(warning => warning.code === "DAY_TOO_LONG")).toEqual([]);
    expect(findBanner({ ...input, active }).options).toEqual([]);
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
    const documents = buildTripDocuments({ plan: { ...settings, id: 1, pinnedAnchors: settings.pinnedAnchors.join(","), speedCapKmh: settings.speedCapKmh ?? null,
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

  it("keeps nighttime mid-trip proposals daylight-only and infeasible proposals out of one-tap apply", () => {
    const settings = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, darkness: "forbid" }, []);
    const position = { kmFromStart: 647.2, at: "2026-11-04T01:00:00+01:00" };
    const active = buildActivePlan({ settings, stays: [], position, now: position.at, daylight: getDaylight });
    expect(active.isFromPosition).toBe(true);
    expect(active.plan.feasible).toBe(true);
    expect(active.plan.days[0].blocks[0].startAt).toBe("2026-11-04T07:02:38.170+01:00");
    const proposals = suggestReplans({ route: active.route, settings: { ...DEFAULT_TRIP_SETTINGS, darkness: "forbid", departureAt: settings.departureAt }, position, now: position.at, lockedStays: [], daylight: getDaylight });
    expect(proposals.length).toBeGreaterThan(0);
    for (const proposal of proposals) {
      if (proposal.plan.feasible) expect(proposal.plan.warnings.filter(warning => warning.code === "AFTER_DARK")).toEqual([]);
      if (!proposal.plan.feasible) expect(classifyApplication(proposal)).not.toBe("one_tap");
      if (proposal.requiresUnlock) expect(classifyApplication(proposal)).toBe("needs_unlock");
      if (proposal.movesPinnedArrival && proposal.plan.feasible && !proposal.requiresUnlock) expect(classifyApplication(proposal)).toBe("needs_confirmation");
    }
    const plain = proposals.find(proposal => !proposal.requiresUnlock)!;
    expect(classifyApplication({ ...plain, plan: { ...plain.plan, feasible: false }, summary: { ...plain.summary, slackMinutes: 0 } })).toBe("not_applicable");
  });
});
