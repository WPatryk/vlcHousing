import { expect, it } from "vitest";
import { findTonightStops } from "./tonight_stop";
import { DEFAULT_TRIP_SETTINGS, type TripSettings } from "./trip_settings";
import { getDaylight } from "./daylight";
import { generateHotelSearchLink } from "./transit_hotels";

const settings: TripSettings = { ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"] };
const input = { settings, stays: [], now: "2026-11-01T10:00:00+01:00", daylight: getDaylight };

it("offers the planned stop with a complete remaining-trip preview", () => {
  const result = findTonightStops(input);
  expect(result.choices.map(choice => ({ node: choice.node.id, driving: choice.drivingMinutes, arrival: choice.active.plan.days.at(-1)?.endAt }))).toEqual([
    { node: "de-dresden", driving: 370, arrival: "2026-11-06T14:22:00+01:00" },
    { node: "de-nuernberg", driving: 544, arrival: "2026-11-05T17:50:00+01:00" },
    { node: "de-hof", driving: 470, arrival: "2026-11-06T14:22:00+01:00" },
  ]);
});

it("offers no invented town when no listed overnight is within one minute", () => {
  expect(findTonightStops({ ...input, remainingDrivingMinutes: 1 }).choices).toEqual([]);
});

it("uses the current recorded position and counts only the driving still ahead", () => {
  const result = findTonightStops({ ...input, position: { kmFromStart: 600, at: "2026-11-03T18:00:00+01:00" }, now: "2026-11-03T18:00:00+01:00", remainingDrivingMinutes: 60 });
  expect(result.choices.map(choice => ({ id: choice.node.id, start: choice.day.startKm, driving: choice.drivingMinutes }))).toEqual([{ id: "de-dresden", start: 600, driving: 27 }]);
});

it("keeps a booked night fixed instead of offering another town", () => {
  const stay = { nightIndex: 1, nodeId: "de-dresden", status: "locked", hotelName: "Booked", address: null, phone: null, bookingRef: null, bookingUrl: null,
    nightRateEur: null, parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null, updatedBy: "Patryk", updatedAt: "2026-10-31T00:00:00Z" } as const;
  expect(findTonightStops({ ...input, stays: [stay] }).choices.map(choice => choice.node.id)).toEqual(["de-dresden"]);
  expect(findTonightStops({ ...input, stays: [stay], remainingDrivingMinutes: 1 }).choices).toEqual([]);
});

it("honours today's driving rule and tomorrow's departure exception", () => {
  const result = findTonightStops({ ...input, settings: { ...settings, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 360 }], dayDepartureTimes: [{ date: "2026-11-04", time: "09:30" }] } });
  expect(result.choices.map(choice => choice.node.id)).toEqual(["pl-wroclaw", "pl-de-zgorzelec-gorlitz", "pl-sieradz"]);
  expect(result.choices[0]?.active.plan.days[1].startAt).toBe("2026-11-04T09:30:00+01:00");
});

it("does not offer Dresden when today's late driving is forbidden", () => {
  const result = findTonightStops({ ...input, settings: { ...settings, darkness: "forbid" } });
  // The observed normal preview reaches Dresden 185 minutes after sunset.
  expect(result.choices.map(choice => choice.node.id)).not.toContain("de-dresden");
});

it("does not offer towns from the origin when the recorded position cannot be planned", () => {
  const BEYOND_ROUTE_KM = 10_000;
  expect(findTonightStops({ ...input, position: { kmFromStart: BEYOND_ROUTE_KM, at: "2026-11-03T18:00:00+01:00" }, now: "2026-11-03T18:00:00+01:00" }).choices).toEqual([]);
});

it.each([
  ["Łódź", "https://www.google.com/maps/search/?api=1&query=hotels%20%C5%81%C3%B3d%C5%BA%20PL", "PL"],
  ["Peñíscola", "https://www.google.com/maps/search/?api=1&query=hotels%20Pe%C3%B1%C3%ADscola%20ES", "ES"],
])("encodes a hotel search in %s", (town, expected, country) => {
  expect(generateHotelSearchLink({ town, country })).toBe(expected);
});
