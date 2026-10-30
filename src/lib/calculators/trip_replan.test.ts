import { describe, expect, it } from "vitest";
import { composeRoute } from "../routes/route_catalog";
import { LEGACY_TRIP_SETTINGS as DEFAULT_TRIP_SETTINGS } from "@/tests/fixtures/trip";
import { type TripSettings } from "./trip_settings";
import { suggestReplans } from "./trip_replan";

const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
const now = "2026-11-05T20:00:00+01:00";
const input = { route, settings: DEFAULT_TRIP_SETTINGS, position: { kmFromStart: 1000, at: now }, now, lockedStays: [] };

const TOO_LOW_GARAGE_M = 2.0;
const VEHICLE_HEIGHT_M = 2.05;
const lowOrange = { ...route, nodes: route.nodes.map(node => node.id === "fr-orange" ? { ...node, overnight: { notes: "", ...node.overnight, typicalGarageHeightM: TOO_LOW_GARAGE_M } } : node) };
const stayNodes = (options: ReturnType<typeof suggestReplans>) => options.filter(option => option.kind === "change_unlocked_stay" || option.kind === "extend_today").flatMap(option => option.suggestedStays.map(stay => stay.nodeId));

describe("re-plan suggestions", () => {
  it("offers adjustments from recorded progress when the desired arrival is on a later date", () => {
    const options = suggestReplans({
      ...input, settings: { ...DEFAULT_TRIP_SETTINGS, pinnedAnchors: ["departure", "arrival"],
        departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-08T15:00:00+01:00" },
      position: { kmFromStart: 1000, at: "2026-11-04T09:00:00+01:00" }, now: "2026-11-04T10:00:00+01:00",
    });
    expect(options.map(option => option.kind)).toContain("longer_break");
    expect(options.find(option => option.kind === "longer_break")?.plan.days[0])
      .toMatchObject({ startKm: 1000, startAt: "2026-11-04T10:00:00+01:00" });
  });

  it.each<TripSettings["pinnedAnchors"]>([["departure", "arrival"], ["departure", "days"], ["arrival", "days"]])(
    "starts suggested plans after midnight from actual progress with %s and %s selected", (...pinnedAnchors) => {
      const options = suggestReplans({
        ...input, settings: { ...DEFAULT_TRIP_SETTINGS, pinnedAnchors, departureAt: "2026-11-03T07:00:00+01:00" },
        position: { kmFromStart: 1000, at: "2026-11-04T23:55:00+01:00" }, now: "2026-11-05T00:05:00+01:00",
      });
      expect(options.length).toBeGreaterThan(0);
      for (const option of options) {
        expect(option.plan.days[0]).toMatchObject({ startKm: 1000, startAt: "2026-11-05T00:05:00+01:00" });
      }
    },
  );

  it("never proposes a garage too low for the vehicle but keeps unknown heights", () => {
    expect(stayNodes(suggestReplans({ ...input, route: lowOrange }))).toContain("fr-orange");
    const nodes = stayNodes(suggestReplans({ ...input, route: lowOrange, vehicleHeightM: VEHICLE_HEIGHT_M }));
    expect(nodes).not.toContain("fr-orange");
    expect(nodes.length).toBeGreaterThan(0);
  });

  it("offers an explicitly moved arrival when the check-in is late", () => {
    const options = suggestReplans(input);
    expect(options.find(option => option.kind === "shift_arrival")).toMatchObject({ movesPinnedArrival: true });
  });

  it("offers all five behind-schedule choices with deterministic ranking", () => {
    const options = suggestReplans(input);
    expect(options.slice(0, 5).map(option => option.kind)).toEqual([
      "add_night", "shift_arrival", "change_unlocked_stay", "extend_today", "start_earlier_tomorrow",
    ]);
    expect(suggestReplans(input)).toEqual(options);
  });

  it("adds one night for EUR100 and asks before moving the arrival", () => {
    expect(suggestReplans(input).find(option => option.kind === "add_night")).toMatchObject({
      movesPinnedArrival: true, requiresUnlock: false, costDeltaEur: 100,
      settings: { arrivalAt: "2026-11-07T15:00:00+01:00", days: 5 },
      summary: { days: 5, arrivalAt: "2026-11-07T14:22:00+01:00", slackMinutes: 38 },
    });
  });

  it("keeps the arrival pin for driving, early-start and hotel alternatives", () => {
    const options = suggestReplans(input).filter(option => ["extend_today", "start_earlier_tomorrow", "change_unlocked_stay"].includes(option.kind));
    expect(options.length).toBeGreaterThan(0);
    expect(options.every(option => !option.movesPinnedArrival && option.settings.arrivalAt === "2026-11-06T15:00:00+01:00")).toBe(true);
  });

  it("extends today's suggested stop within the remaining hard cap", () => {
    expect(suggestReplans(input).find(option => option.kind === "extend_today")).toMatchObject({
      requiresUnlock: false, suggestedStays: [{ nightIndex: 3, nodeId: "fr-orange" }],
      plan: { days: [expect.objectContaining({ overnightNodeId: "fr-orange", lockedStay: false }), expect.anything()] },
    });
  });

  it("starts tomorrow at 05:30 and never changes the current check-in", () => {
    const option = suggestReplans(input).find(option => option.kind === "start_earlier_tomorrow")!;
    expect(option.plan.days.map(day => day.startAt)).toEqual(["2026-11-05T20:00:00+01:00", "2026-11-06T05:30:00+01:00"]);
  });

  it("does not offer an earlier start when already at the 05:30 floor", () => {
    const options = suggestReplans({ ...input, settings: { ...input.settings, earliestStartLocalTime: "05:30" } });
    expect(options.map(option => option.kind)).not.toContain("start_earlier_tomorrow");
  });

  it("offers both ahead-of-schedule choices", () => {
    const now = "2026-11-05T15:00:00+01:00";
    const options = suggestReplans({ ...input, now, position: { kmFromStart: 1800, at: now } });
    expect(options.map(option => option.kind)).toEqual(["longer_break", "finish_earlier"]);
    expect(options.find(option => option.kind === "finish_earlier")).toMatchObject({ movesPinnedArrival: true, settings: { arrivalAt: "2026-11-06T12:42:00+01:00" } });
    expect(options.find(option => option.kind === "longer_break")).toMatchObject({ movesPinnedArrival: false, summary: { slackMinutes: 69 } });
  });

  it("does not show proposals while on schedule", () => {
    const now = "2026-11-05T15:00:00+01:00";
    expect(suggestReplans({ ...input, now, position: { kmFromStart: 1600, at: now } })).toEqual([]);
  });

  it("never marks an unbooked suggested hotel as requiring an unlock", () => {
    expect(suggestReplans(input).every(option => !option.requiresUnlock)).toBe(true);
  });

  it("preserves bookings and marks unreachable booked nights as requiring unlock", () => {
    const options = suggestReplans({ ...input, lockedStays: [{ nightIndex: 3, nodeId: "de-dresden" }] });
    expect(options.length).toBeGreaterThan(0);
    expect(options.every(option => option.requiresUnlock)).toBe(true);
    expect(options.every(option => !option.suggestedStays.some(stay => stay.nightIndex === 3))).toBe(true);
  });

  it("keeps a reachable booking on its original night", () => {
    const options = suggestReplans({ ...input, lockedStays: [{ nightIndex: 3, nodeId: "fr-lyon" }] });
    expect(options.length).toBeGreaterThan(0);
    expect(options.filter(option => !option.requiresUnlock).every(option => option.plan.days[0].overnightNodeId === "fr-lyon")).toBe(true);
  });

  it("does not mutate caller data", () => {
    const before = JSON.stringify(input);
    suggestReplans(input);
    expect(JSON.stringify(input)).toBe(before);
  });

  it("holds the last known km until now and rejects time travel", () => {
    expect(() => suggestReplans({ ...input, now: "2026-11-05T19:00:00+01:00" })).toThrow("now cannot precede");
    const options = suggestReplans({ ...input, position: { kmFromStart: 1000, at: "2026-11-05T18:00:00+01:00" } });
    expect(options[0].plan.days[0].startAt).toBe("2026-11-05T20:00:00+01:00");
  });

  it("uses the configured nightly price without treating unknown French tolls as free", () => {
    const option = suggestReplans({ ...input, settings: { ...input.settings, hotelNightRateEur: 250 } }).find(option => option.kind === "add_night");
    expect(option?.costDeltaEur).toBe(250);
  });

  it("never offers today's extension past the daily or block cap", () => {
    const options = suggestReplans(input).filter(option => option.kind === "extend_today");
    expect(options.length).toBeGreaterThan(0);
    expect(options.every(option => !option.plan.days[0].warnings.some(warning => ["DAILY_CAP_EXCEEDED", "LOCKED_STAY_UNREACHABLE"].includes(warning.code)))).toBe(true);
  });

  it("keeps unknown hotel constraints out of the booking warnings", () => {
    const options = suggestReplans(input);
    expect(options.every(option => !option.plan.warnings.some(warning => warning.code === "LOCKED_STAY_UNREACHABLE"))).toBe(true);
  });

  it("treats forbidden darkness as a broken limit even with positive slack", () => {
    const now = "2026-11-05T15:00:00+01:00";
    const options = suggestReplans({ ...input, now, position: { kmFromStart: 1800, at: now },
      settings: { ...input.settings, darkness: "forbid" },
      daylight: date => ({ sunrise: `${date}T00:00:00+01:00`, sunset: `${date}T00:01:00+01:00` }) });
    expect(options.map(option => option.kind)).toContain("add_night");
    expect(options.map(option => option.kind)).not.toContain("finish_earlier");
  });
});
