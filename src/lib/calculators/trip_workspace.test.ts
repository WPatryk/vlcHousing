import { describe, expect, it } from "vitest";
import type { TripOvernightStay } from "@/db/schema";
import { composeRoute, kmFromStart } from "../routes/route_catalog";
import { getDaylight } from "./daylight";
import { suggestReplans, type ReplanOption } from "./trip_replan";
import { LEGACY_TRIP_SETTINGS as DEFAULT_TRIP_SETTINGS } from "@/tests/fixtures/trip";
import { type TripSettings } from "./trip_settings";
import {
  buildActivePlan, classifyApplication, classifySlack, findBanner, findStayLockState, optionTarget, planTransition, planningStays,
  selectBannerOptions,
} from "./trip_workspace";

const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
const settings = { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T07:00:00+01:00" };
const delayedAt = "2026-11-04T10:00:00+01:00";
const wroclaw = { kmFromStart: kmFromStart(route, "pl-wroclaw"), at: delayedAt };

function stay(overrides: Partial<TripOvernightStay>): TripOvernightStay {
  return { nightIndex: 1, nodeId: "de-dresden", status: "suggested", hotelName: null, address: null, phone: null, bookingUrl: null, bookingRef: null, nightRateEur: null,
    parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null, updatedBy: "Patryk", updatedAt: "2026-11-01T10:00:00Z", ...overrides };
}
const replans = (position = wroclaw, lockedStays: { nightIndex: number; nodeId: string }[] = []) =>
  suggestReplans({ route, settings, position, now: position.at, lockedStays, daylight: getDaylight });
const optionOfKind = (options: ReplanOption[], kind: ReplanOption["kind"]) => options.find(option => option.kind === kind)!;

describe("slack badge", () => {
  it.each([
    [-45, { kind: "behind", minutes: 45 }],
    [0, { kind: "on_track", minutes: 0 }],
    [38, { kind: "on_track", minutes: 38 }],
    [90, { kind: "on_track", minutes: 90 }],
    [91, { kind: "ahead", minutes: 91 }],
  ])("classifies %i minutes of slack", (slackMinutes, expected) => {
    expect(classifySlack(slackMinutes)).toEqual(expected);
  });
});

describe("applying a re-plan option", () => {
  it("applies a plain driving change with one tap", () => {
    expect(classifyApplication(optionOfKind(replans(), "extend_today"))).toBe("one_tap");
  });

  it("asks before moving the pinned arrival", () => {
    expect(classifyApplication(optionOfKind(replans(), "add_night"))).toBe("needs_confirmation");
    expect(classifyApplication(optionOfKind(replans(), "shift_arrival"))).toBe("needs_confirmation");
  });

  it("never applies an option that would move a locked stay", () => {
    const sieradz = { kmFromStart: kmFromStart(route, "pl-sieradz"), at: delayedAt };
    const options = replans(sieradz, [{ nightIndex: 3, nodeId: "fr-beziers" }]);
    const locked = options.filter(option => option.requiresUnlock);
    expect(locked.length).toBeGreaterThan(0);
    expect(locked.map(classifyApplication)).toEqual(locked.map(() => "needs_unlock"));
  });

  it("keeps an unlock veto even when the option is otherwise a plain change", () => {
    const option = { ...optionOfKind(replans(), "extend_today"), requiresUnlock: true };
    expect(classifyApplication(option)).toBe("needs_unlock");
  });

  it("does not offer a one-tap apply for an option over a hard limit or arriving late", () => {
    const option = optionOfKind(replans(), "extend_today");
    const capped = { ...option, plan: { ...option.plan, warnings: [{ code: "DAILY_CAP_EXCEEDED" as const }] } };
    const late = { ...option, summary: { ...option.summary, slackMinutes: -1 } };
    expect(classifyApplication(capped)).toBe("not_applicable");
    expect(classifyApplication(late)).toBe("not_applicable");
  });
});

describe("persisted re-plan state transitions", () => {
  const base = { settings, heldStays: [] };

  it("replays a suggested overnight as a held stop without touching the settings", () => {
    const option = optionOfKind(replans(), "extend_today");
    const transition = planTransition(base, optionTarget(option));
    expect(transition.isSettingsChanged).toBe(false);
    expect(transition.upserts).toEqual(option.suggestedStays);
    expect(transition.upserts.length).toBeGreaterThan(0);
    expect(transition.cancelNights).toEqual([]);
  });

  it("saves the new arrival pin and releases held stops that the option does not keep", () => {
    const option = optionOfKind(replans(), "add_night");
    const transition = planTransition({ settings, heldStays: [{ nightIndex: 2, nodeId: "fr-orange" }] }, optionTarget(option));
    expect(transition.isSettingsChanged).toBe(true);
    expect(transition.cancelNights).toEqual([2]);
    expect(transition.upserts).toEqual([]);
  });

  it("moves a held stop on the same night with one upsert and no cancel", () => {
    const transition = planTransition({ settings, heldStays: [{ nightIndex: 2, nodeId: "fr-orange" }] },
      { settings, heldStays: [{ nightIndex: 2, nodeId: "fr-lyon" }] });
    expect(transition).toMatchObject({ upserts: [{ nightIndex: 2, nodeId: "fr-lyon" }], cancelNights: [], isNoOp: false });
  });

  it("undoes an applied option by returning to the previous settings and held stops", () => {
    const option = optionOfKind(replans(), "add_night");
    const applied = optionTarget(option);
    const undo = planTransition(applied, { settings, heldStays: [{ nightIndex: 2, nodeId: "fr-orange" }] });
    expect(undo).toMatchObject({ isSettingsChanged: true, upserts: [{ nightIndex: 2, nodeId: "fr-orange" }], cancelNights: [] });
  });

  it("recognises an option that is already in effect", () => {
    const option = optionOfKind(replans(), "extend_today");
    expect(planTransition(optionTarget(option), optionTarget(option)).isNoOp).toBe(true);
  });
});

describe("re-plan banner options", () => {
  it("shows at most the top three ranked options", () => {
    const options = replans();
    expect(options.length).toBeGreaterThan(3);
    expect(selectBannerOptions(options, { settings, heldStays: [] }).map(option => option.id)).toEqual(options.slice(0, 3).map(option => option.id));
  });

  it("hides an option that has already been applied", () => {
    const options = replans();
    const applied = optionTarget(optionOfKind(options, "extend_today"));
    expect(selectBannerOptions(options, applied).some(option => option.kind === "extend_today")).toBe(false);
  });
});

describe("overnight stay constraints", () => {
  it("keeps locked and held stays as planning constraints and ignores cancelled ones", () => {
    const stays = [stay({ nightIndex: 1, status: "locked" }), stay({ nightIndex: 2, nodeId: "fr-orange", status: "suggested" }),
      stay({ nightIndex: 3, nodeId: "fr-beziers", status: "cancelled" })];
    expect(planningStays(stays)).toEqual({ locked: [{ nightIndex: 1, nodeId: "de-dresden" }], held: [{ nightIndex: 2, nodeId: "fr-orange" }] });
  });

  it("reports the lock state of a planned night from the saved rows", () => {
    const stays = [stay({ nightIndex: 1, status: "locked" }), stay({ nightIndex: 2, nodeId: "fr-orange" })];
    expect(findStayLockState(stays, 1, "de-dresden")).toBe("locked");
    expect(findStayLockState(stays, 2, "fr-orange")).toBe("held");
    expect(findStayLockState(stays, 2, "fr-lyon")).toBe("suggested");
    expect(findStayLockState(stays, 3, "fr-beziers")).toBe("suggested");
  });
});

describe("active trip plan", () => {
  const overnights = (plan: ReturnType<typeof buildActivePlan>["plan"]) => plan.days.map(day => day.overnightNodeId);

  it("derives the four-day plan for arrival on Friday 6 November", () => {
    const { plan, isFromPosition } = buildActivePlan({ settings, stays: [], daylight: getDaylight });
    expect(isFromPosition).toBe(false);
    expect(plan.derived).toMatchObject({ departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-06T15:00:00+01:00", days: 4 });
    expect(overnights(plan)).toEqual(["de-dresden", "fr-mulhouse", "fr-beziers", undefined]);
  });

  it("reports minutes after sunset when a daylight provider is supplied", () => {
    const { plan } = buildActivePlan({ settings, stays: [], daylight: getDaylight });
    const dark = plan.days.flatMap(day => day.warnings).filter(warning => warning.code === "AFTER_DARK");
    expect(dark.length).toBeGreaterThan(0);
    expect(dark.some(warning => warning.minutesAfterSunset !== undefined || warning.minutesBeforeSunrise !== undefined)).toBe(true);
  });

  it("follows a held overnight stop", () => {
    const { plan } = buildActivePlan({ settings, stays: [stay({ nightIndex: 1, nodeId: "de-nuernberg" })] });
    expect(overnights(plan)[0]).toBe("de-nuernberg");
  });

  it("drops a held stop that can no longer be reached instead of failing the plan", () => {
    const result = buildActivePlan({ settings, stays: [stay({ nightIndex: 1, nodeId: "fr-orange" })] });
    expect(result.isHeldDropped).toBe(true);
    expect(overnights(result.plan)[0]).toBe("de-dresden");
  });

  it("re-plans from the latest check-in once the trip has started", () => {
    const result = buildActivePlan({ settings, stays: [], position: wroclaw, now: delayedAt, daylight: getDaylight });
    expect(result.isFromPosition).toBe(true);
    expect(result.plan.days[0].startKm).toBe(wroclaw.kmFromStart);
  });

  it("keeps recorded progress when the scheduled finish is earlier than the desired arrival date", () => {
    const result = buildActivePlan({
      settings: { ...settings, pinnedAnchors: ["departure", "arrival"], arrivalAt: "2026-11-08T15:00:00+01:00" },
      stays: [], position: { kmFromStart: 1000, at: "2026-11-04T09:00:00+01:00" }, now: "2026-11-04T10:00:00+01:00",
    });
    expect(result.isFromPosition).toBe(true);
    expect(result.plan.days[0]).toMatchObject({ startKm: 1000, startAt: "2026-11-04T10:00:00+01:00" });
  });

  it.each<TripSettings["pinnedAnchors"]>([["departure", "arrival"], ["departure", "days"], ["arrival", "days"]])(
    "uses the recorded position after midnight with %s and %s selected", (...pinnedAnchors) => {
      const tripSettings: TripSettings = { ...settings, pinnedAnchors, days: 4 };
      const position = { kmFromStart: 1000, at: "2026-11-04T23:55:00+01:00" };
      const result = buildActivePlan({ settings: tripSettings, stays: [], position, now: "2026-11-05T00:05:00+01:00" });
      expect(result.isFromPosition).toBe(true);
      expect(result.plan.days[0]).toMatchObject({ startKm: 1000, startAt: "2026-11-05T00:05:00+01:00" });
    },
  );

  it.each(["warn", "forbid", "ignore"] as const)("keeps future held and booked nights with departure and arrival selected in %s mode", darkness => {
    const result = buildActivePlan({
      settings: { ...settings, pinnedAnchors: ["departure", "arrival"], arrivalAt: "2026-11-08T15:00:00+01:00", darkness },
      stays: [stay({ nightIndex: 2, nodeId: "fr-mulhouse", status: "locked" }), stay({ nightIndex: 3, nodeId: "fr-beziers" })],
      position: { kmFromStart: 1000, at: "2026-11-04T10:00:00+01:00" }, now: "2026-11-04T10:00:00+01:00", daylight: getDaylight,
    });
    expect(result.isFromPosition).toBe(true);
    expect(result.plan.days[0]).toMatchObject({ startKm: 1000, overnightNodeId: "fr-mulhouse", lockedStay: true });
    expect(result.plan.days[1].overnightNodeId).toBe("fr-beziers");
    expect(result.isHeldDropped).toBe(false);
  });

  it("ignores check-ins made before the departure", () => {
    const early = { kmFromStart: wroclaw.kmFromStart, at: "2026-10-25T09:00:00+01:00" };
    const result = buildActivePlan({ settings, stays: [], position: early, now: "2026-10-25T10:00:00+01:00" });
    expect(result.isFromPosition).toBe(false);
    expect(result.plan.days).toHaveLength(4);
  });

  describe("already driven today", () => {
    const noonSettings: TripSettings = { ...settings, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"] };
    const evening = { kmFromStart: 1100, at: "2026-11-03T23:30:00+01:00", source: "tap" as const };
    const defaultRule: TripSettings["dayDrivingAllowances"] = [{ date: "2026-11-04", scope: "remaining", minutes: 600 }];
    const plan = (dayDrivingAllowances: TripSettings["dayDrivingAllowances"], position: typeof evening, checkins: typeof evening[], now: string) =>
      buildActivePlan({ settings: { ...noonSettings, dayDrivingAllowances }, stays: [], position, checkins, now, daylight: getDaylight }).plan;

    it("gives no driving credit for a check-in recorded on an earlier date", () => {
      const now = "2026-11-04T08:00:00+01:00";
      expect(plan(defaultRule, evening, [evening], now)).toEqual(plan(undefined, evening, [evening], now));
    });

    it("measures today's driving from the last check-in before today", () => {
      const morning = { kmFromStart: 1150, at: "2026-11-04T08:45:00+01:00", source: "tap" as const };
      expect(plan(defaultRule, morning, [evening, morning], morning.at).days[0]).toMatchObject({ startKm: 1150, overnightNodeId: "fr-bourg-en-bresse" });
    });
  });

  describe("today's departure time", () => {
    const noonSettings: TripSettings = { ...settings, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"],
      dayDepartureTimes: [{ date: "2026-11-04", time: "09:30" }] };
    const overnight = { kmFromStart: kmFromStart(route, "de-dresden"), at: "2026-11-03T19:45:00+01:00", source: "tap" as const };

    it("waits for today's chosen departure when no check-in was made today", () => {
      const result = buildActivePlan({ settings: noonSettings, stays: [], position: overnight, checkins: [overnight], now: "2026-11-04T07:30:00+01:00", daylight: getDaylight });
      expect(result.plan.days[0]).toMatchObject({ date: "2026-11-04", startKm: overnight.kmFromStart, startAt: "2026-11-04T09:30:00+01:00" });
    });

    it("does not hold back a day that has already started with a check-in", () => {
      const morning = { kmFromStart: overnight.kmFromStart + 20, at: "2026-11-04T08:00:00+01:00", source: "tap" as const };
      const result = buildActivePlan({ settings: noonSettings, stays: [], position: morning, checkins: [overnight, morning], now: "2026-11-04T08:10:00+01:00", daylight: getDaylight });
      expect(result.plan.days[0].startAt).toBe("2026-11-04T08:10:00+01:00");
    });
  });

  it("tolerates a partner's phone clock running behind the check-in", () => {
    const result = buildActivePlan({ settings, stays: [], position: wroclaw, now: "2026-11-04T09:58:00+01:00" });
    expect(result.isFromPosition).toBe(true);
  });
});

describe("re-plan banner gating", () => {
  const onTrack = { kmFromStart: kmFromStart(route, "pl-sieradz"), at: "2026-11-03T09:00:00+01:00" };
  const bannerFor = (position: { kmFromStart: number; at: string } | undefined, stays: TripOvernightStay[] = []) => {
    const active = buildActivePlan({ settings, stays, position, now: position?.at, daylight: getDaylight });
    return findBanner({ settings, stays, active, position, now: position?.at, daylight: getDaylight });
  };

  it("offers stretched-block adjustments even when an early final start meets the target", () => {
    const active = buildActivePlan({ settings, stays: [], position: wroclaw, now: delayedAt, daylight: getDaylight });
    expect(classifySlack(active.plan.slackMinutes)).toEqual({ kind: "on_track", minutes: 0 });
    expect(active.plan.days.at(-1)?.startAt).toBe("2026-11-06T06:04:00+01:00");
    expect(active.plan.warnings.map(warning => warning.code)).toContain("BLOCK_STRETCHED");
    const banner = bannerFor(wroclaw);
    expect(banner.options).toHaveLength(3);
    expect(banner.options.map(option => option.kind)).toContain("change_unlocked_stay");
    expect(banner.isAhead).toBe(false);
  });

  it("stays quiet before any check-in and when the check-in is on schedule", () => {
    expect(bannerFor(undefined).options).toEqual([]);
    expect(bannerFor(onTrack).options).toEqual([]);
  });

  it("stops proposing a stop that is already held", () => {
    expect(bannerFor(wroclaw).options.flatMap(option => option.suggestedStays))
      .toContainEqual({ nightIndex: 2, nodeId: "fr-mulhouse" });
    const held = [stay({ nightIndex: 2, nodeId: "fr-mulhouse" })];
    expect(bannerFor(wroclaw, held).options.flatMap(option => option.suggestedStays))
      .not.toContainEqual({ nightIndex: 2, nodeId: "fr-mulhouse" });
  });
});
