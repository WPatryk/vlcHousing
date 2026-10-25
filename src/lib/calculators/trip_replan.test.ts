import { describe, expect, it } from "vitest";
import { composeRoute } from "../routes/route_catalog";
import { DEFAULT_TRIP_SETTINGS } from "./trip_settings";
import { suggestReplans } from "./trip_replan";

const route = composeRoute("R1", "PL_S8_A4");
const now = "2026-11-05T20:00:00+01:00";
const input = { route, settings: DEFAULT_TRIP_SETTINGS, position: { kmFromStart: 1000, at: now }, now, lockedStays: [] };

describe("re-plan suggestions", () => {
  it("offers an explicitly moved arrival when the check-in is late", () => {
    const options = suggestReplans(input);
    expect(options.find(option => option.kind === "shift_arrival")).toMatchObject({ movesPinnedArrival: true });
  });
});
