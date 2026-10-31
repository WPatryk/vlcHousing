import { expect, it } from "vitest";
import { previewPreviousPlan } from "./previous_plan";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "./trip_settings";
import { getDaylight } from "./daylight";

const computed = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"] }, []);
const settings = { ...DEFAULT_TRIP_SETTINGS, ...computed };
const previous = { settings, stays: [] };

it("refuses to replay an expired trip from its old departure when no progress was recorded", () => {
  const preview = previewPreviousPlan({ settings, stays: [], previous, now: "2026-11-07T12:00:00+01:00", daylight: getDaylight });
  expect(preview.canSave).toBe(false);
});

it("starts a restore at the current time when the trip has started without a check-in", () => {
  const preview = previewPreviousPlan({ settings, stays: [], previous, now: "2026-11-03T14:00:00+01:00", daylight: getDaylight });
  expect(preview.active.isFromPosition).toBe(true);
  expect(preview.active.plan.days[0].startAt).toBe("2026-11-03T14:00:00+01:00");
});

it("previews remaining kilometres from a newer check-in without changing its position", () => {
  const position = { kmFromStart: 500, at: "2026-11-04T10:00:00+01:00" };
  const preview = previewPreviousPlan({ settings, stays: [], previous, position, now: "2026-11-04T10:00:00+01:00", daylight: getDaylight });
  expect(preview.active.isFromPosition).toBe(true);
  expect(preview.active.plan.days[0].startKm).toBe(500);
  expect(preview.active.plan.days[0].startAt).toBe("2026-11-04T10:00:00+01:00");
});

it("cannot hide recorded driving behind a future departure when the server clock is earlier than the check-in", () => {
  const preview = previewPreviousPlan({ settings, stays: [], previous: { settings: { ...settings, departureAt: "2026-11-03T20:00:00+01:00" }, stays: [] },
    position: { kmFromStart: 500, at: "2026-11-03T18:00:00+01:00" }, now: "2026-11-01T10:00:00+01:00" });
  expect(preview.canSave).toBe(false);
});
