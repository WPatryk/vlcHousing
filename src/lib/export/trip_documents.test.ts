import { describe, expect, it } from "vitest";
import { buildTripDocuments } from "./trip_documents";
import { computeSavedTrip } from "../calculators/trip_settings";
import { LEGACY_TRIP_SETTINGS as DEFAULT_TRIP_SETTINGS } from "@/tests/fixtures/trip";
import type { TripOvernightStay } from "@/db/schema";

function savedTrip(routeId: "R1" | "R3") {
  const settings = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, activeRouteId: routeId }, []);
  return { ...settings, pinnedAnchors: settings.pinnedAnchors.join(","), speedCapKmh: settings.speedCapKmh ?? null, id: 1 as const, planVersion: 0, previousPlan: null, updatedBy: null, updatedAt: "2026-10-26T10:00:00Z" };
}

describe("saved trip documents", () => {
  it("keeps the default trip's predawn warnings in the printed itinerary", () => {
    const trip = buildTripDocuments({ plan: savedTrip("R1"), stays: [] });
    expect(trip.itinerary.map(day => day.warnings.filter(warning => warning.code === "AFTER_DARK"))).toEqual([
      [], [{ code: "AFTER_DARK", atKm: 647.2, minutesBeforeSunrise: 3 }],
      [{ code: "AFTER_DARK", atKm: 1409.1, minutesBeforeSunrise: 21 }],
      [{ code: "AFTER_DARK", atKm: 2151, minutesBeforeSunrise: 29 }],
    ]);
  });
  it("keeps held and cancelled hotel details out of booked contacts", () => {
    const stay: TripOvernightStay = { nightIndex: 1, nodeId: "de-dresden", status: "suggested", hotelName: "Held hotel", address: "Held address", phone: "123", bookingUrl: null, bookingRef: "HELD-REF",
      nightRateEur: null, parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null, updatedBy: "Patryk", updatedAt: "2026-10-26T10:00:00Z" };
    const held = buildTripDocuments({ plan: savedTrip("R1"), stays: [stay] });
    expect(held.pocket.panel4_hotels.stops).toHaveLength(0);
    expect(held.itinerary[0].state).toBe("held");
    const locked = buildTripDocuments({ plan: savedTrip("R1"), stays: [{ ...stay, status: "locked", hotelName: null, phone: null }] });
    expect(locked.itinerary[0].state).toBe("locked");
    expect(locked.pocket.panel4_hotels.stops[0].hotelName).toBe("");
    expect(locked.pocket.panel4_hotels.stops[0].phone).toBe("");
    expect(locked.pocket.panel4_hotels.stops[0].bookingRef).toBe("");
    expect(locked.itinerary[0].stay?.bookingRef).toBe("HELD-REF");
    const cancelled = buildTripDocuments({ plan: savedTrip("R1"), stays: [{ ...stay, status: "cancelled" }] });
    expect(cancelled.itinerary[0].state).toBe("suggested");
    expect(cancelled.pocket.panel4_hotels.stops).toHaveLength(0);
  });
  it("includes Swiss emergency numbers and vignette only on the Swiss route", () => {
    const swiss = buildTripDocuments({ plan: savedTrip("R3"), stays: [] });
    expect(swiss.contacts.find(contact => contact.country === "CH")?.phone).toBe("112 / 117 / 118 / 144");
    expect(swiss.notes.join(" ")).toContain("CHF 40");
    expect(swiss.notes.join(" ")).toContain("valid 1 Dec 2025 – 31 Jan 2027");
    const french = buildTripDocuments({ plan: savedTrip("R1"), stays: [] });
    expect(french.countries).toEqual(["PL", "DE", "FR", "ES"]);
    expect(french.contacts.some(contact => contact.country === "CH")).toBe(false);
    expect(french.notes.join(" ")).not.toContain("CHF 40");
    expect(french.notes).toContain("France: toll prices are incomplete and not checked.");
    expect(french.targetArrivalAt).toBe("2026-11-06T15:00:00+01:00");
    expect(french.scheduledArrivalAt).not.toBe(french.targetArrivalAt);
    expect(french.pocket.panel3_pet.microchipNumber).toBe("616093900012345");
  });
});
