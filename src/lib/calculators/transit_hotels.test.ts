import { getDefaultTransitHotels } from "@/tests/fixtures/legacy_transit";
import { describe, it, expect } from "vitest";
import {
  calculateHotelVaultBudget,
  generateNavigationDeepLink,
  generateHotelCheckinPass,
  updateHotelBookingRef,
  TransitHotel,
} from "./transit_hotels";

describe("Ticket #25.2: Overnight Transit Hotel Vault & Check-in Pass", () => {
  describe("calculateHotelVaultBudget", () => {
    it("calculates base cost and parking fees correctly", () => {
      const hotels = getDefaultTransitHotels();
      const summary = calculateHotelVaultBudget(hotels);

      expect(summary.totalNights).toBe(3);
      expect(summary.totalBaseCostEur).toBe(330); // 105 + 115 + 110
      expect(summary.totalParkingFeesEur).toBe(25); // 0 + 10 + 15
      expect(summary.grandTotalHotelCostEur).toBe(355);
      expect(summary.allSecureParkingVerified).toBe(true);
    });

    it("handles empty hotel list gracefully", () => {
      const summary = calculateHotelVaultBudget([]);

      expect(summary.totalNights).toBe(0);
      expect(summary.confirmedNights).toBe(0);
      expect(summary.grandTotalHotelCostEur).toBe(0);
      expect(summary.allSecureParkingVerified).toBe(true);
    });
  });

  describe("generateNavigationDeepLink", () => {
    it("generates correct Google Maps, Apple Maps, and Waze URLs with coordinates and address fallback", () => {
      const testAddr = "217 Avenue de Provence, 26000 Valence, France";
      const lat = 44.9125;
      const lng = 4.8856;

      const googleCoordUrl = generateNavigationDeepLink({
        address: testAddr,
        lat,
        lng,
        provider: "google",
      });
      const googleAddrUrl = generateNavigationDeepLink({
        address: testAddr,
        provider: "google",
      });
      const appleUrl = generateNavigationDeepLink({
        address: testAddr,
        lat,
        lng,
        provider: "apple",
      });
      const wazeUrl = generateNavigationDeepLink({
        address: testAddr,
        lat,
        lng,
        provider: "waze",
      });

      expect(googleCoordUrl).toContain("44.9125,4.8856");
      expect(googleAddrUrl).toContain("217%20Avenue%20de%20Provence");
      expect(appleUrl).toContain(
        "https://maps.apple.com/?daddr=44.9125,4.8856",
      );
      expect(wazeUrl).toContain("https://waze.com/ul?ll=44.9125,4.8856");
    });
  });

  describe("generateHotelCheckinPass", () => {
    it("builds a structured check-in pass and QR payload", () => {
      const hotels = getDefaultTransitHotels();
      const valenceHotel = hotels[1];

      const pass = generateHotelCheckinPass({
        hotel: valenceHotel,
        guestNames: "Patryk & Marlena",
        vehiclePlate: "WI 9928X",
      });

      expect(pass.passId).toContain("PASS-NIGHT-2");
      expect(pass.hotelName).toBe("Novotel Valence Sud");
      expect(pass.guestNames).toBe("Patryk & Marlena");
      expect(JSON.parse(pass.qrPayload)).not.toHaveProperty("dog");
      expect(pass.vehiclePlate).toBe("WI 9928X");
      expect(pass.qrPayload).toContain("ACCOR-VAL-8831");
      expect(pass.qrPayload).toContain("WI 9928X");
    });
  });

  describe("updateHotelBookingRef", () => {
    it("updates hotel booking confirmation reference and status", () => {
      const hotels = getDefaultTransitHotels();
      const updated = updateHotelBookingRef(
        hotels,
        hotels[0].id,
        "CONF-NEW-9988",
        "locked",
      );

      expect(updated[0].bookingConfirmationRef).toBe("CONF-NEW-9988");
      expect(updated[0].status).toBe("locked");
      expect(updated[1].bookingConfirmationRef).toBe(
        hotels[1].bookingConfirmationRef,
      );
    });
  });
});
