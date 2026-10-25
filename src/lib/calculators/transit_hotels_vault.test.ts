import { describe, expect, it } from "vitest";
import { buildHotelVault } from "./transit_hotels";
import { compareRoute } from "./route_comparison";
import { DEFAULT_TRIP_SETTINGS } from "./trip_settings";
import type { TripOvernightStay } from "@/db/schema";

const comparison = compareRoute({ ...DEFAULT_TRIP_SETTINGS, days: 7 }, "R1", { consumptionLPer100Km: 8.5 }, [], 4.3);

describe("saved overnight vault", () => {
  it("supports six nights with the configured default rate", () => {
    const hotels = buildHotelVault({ ...comparison, stays: [], hotelNightRateEur: 125 });
    expect(hotels).toHaveLength(6);
    expect(hotels[5]).toMatchObject({ nightIndex: 6, baseNightRateEur: 125, status: "suggested", name: "" });
  });
  it("has no hotel cards for a plan without overnight nodes", () => {
    expect(buildHotelVault({ ...comparison, plan: { ...comparison.plan, days: [] }, stays: [], hotelNightRateEur: 100 })).toEqual([]);
  });
  it("keeps saved booking details and zero rates, and drops cancelled or displaced details", () => {
    const nodeId = comparison.plan.days[0].overnightNodeId!;
    const stay: TripOvernightStay = { nightIndex: 1, nodeId, status: "locked", hotelName: "Household hotel", address: "Booked address", phone: null, bookingRef: "VLC-612", nightRateEur: 0, parkingFeeEur: 12, garageHeightLimitM: 2.2, parkingSecurityType: null, notes: null, updatedBy: "Patryk", updatedAt: "2026-10-25T12:00:00Z" };
    const input = { ...comparison, stays: [stay], hotelNightRateEur: 100 };
    expect(buildHotelVault(input)[0]).toMatchObject({ name: "Household hotel", bookingConfirmationRef: "VLC-612", baseNightRateEur: 0, status: "locked", parkingSecurity: { parkingFeeEur: 12, heightLimitMeters: 2.2 } });
    expect(buildHotelVault({ ...input, stays: [{ ...stay, status: "cancelled" }] })[0]).toMatchObject({ name: "", status: "suggested", baseNightRateEur: 100 });
    expect(buildHotelVault({ ...input, stays: [{ ...stay, nodeId: "es-valencia" }] })[0]).toMatchObject({ name: "", status: "suggested" });
  });
});
