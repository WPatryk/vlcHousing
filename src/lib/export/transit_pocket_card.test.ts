import { describe, it, expect } from "vitest";
import {
  generateTransitPocketCardData,
  validateTransitPocketCard,
  TransitPocketCardData,
} from "./transit_pocket_card";

describe("Ticket #26.2: Mobile Offline Transit Pocket Card & Road Dossier", () => {
  describe("generateTransitPocketCardData", () => {
    it("generates complete 4-panel structured dataset for foldable A4 pocket card", () => {
      const data = generateTransitPocketCardData();

      expect(data.serialCode).toContain("VLC-POCKET-");
      expect(data.travelers).toBe("Patryk & Marlena");

      // Panel 1: Emergency Hotlines
      expect(data.panel1_emergency.contacts.length).toBeGreaterThanOrEqual(4);
      const hotline112 = data.panel1_emergency.contacts.find((c) => c.phone === "112");
      expect(hotline112).toBeDefined();

      // Panel 2: Vehicle & Toll Credentials
      expect(data.panel2_vehicle.licensePlate).toBe("WI 9928X");
      expect(data.panel2_vehicle.vin).toBeDefined();
      expect(data.panel2_vehicle.insurancePolicyNumber).toBeDefined();
      expect(data.panel2_vehicle.tollBadges.length).toBeGreaterThanOrEqual(2);

      // Panel 3: Pet Health & Vet
      expect(data.panel3_pet.dogName).toBe("Baron");
      expect(data.panel3_pet.microchipNumber).toHaveLength(15);
      expect(data.panel3_pet.passportNumber).toBeDefined();
      expect(data.panel3_pet.rabiesValidUntil).toBeDefined();
      expect(data.panel3_pet.emergencyVet24hPhone).toBeDefined();

      // Panel 4: Overnight Hotels
      expect(data.panel4_hotels.stops).toHaveLength(3);
      expect(data.panel4_hotels.stops[0].bookingRef).toBeDefined();
      expect(data.panel4_hotels.stops[1].bookingRef).toBeDefined();
      expect(data.panel4_hotels.stops[2].bookingRef).toBeDefined();
    });

    it("allows custom overrides for vehicle plate or booking refs", () => {
      const customData = generateTransitPocketCardData({
        travelers: "Patryk, Marlena & Baron",
        panel2_vehicle: {
          model: "Volvo V60 Cross Country",
          licensePlate: "WI 12345",
          vin: "YV1CUSTOM12345678",
          insuranceProvider: "Warta",
          insurancePolicyNumber: "WAR-9900",
          greenCardNumber: "GC-PL-8899",
          tollBadges: ["Fulli Nomade+"],
          modelo06Status: "Exempt Art. 66.1.d",
        },
      });

      expect(customData.travelers).toBe("Patryk, Marlena & Baron");
      expect(customData.panel2_vehicle.licensePlate).toBe("WI 12345");
      expect(customData.panel2_vehicle.insuranceProvider).toBe("Warta");
    });
  });

  describe("validateTransitPocketCard", () => {
    it("validates that all required safety and legal fields are populated", () => {
      const validData = generateTransitPocketCardData();
      const validation = validateTransitPocketCard(validData);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it("detects invalid or missing critical fields (e.g. invalid microchip or missing plate)", () => {
      const invalidData: TransitPocketCardData = {
        ...generateTransitPocketCardData(),
        panel2_vehicle: {
          ...generateTransitPocketCardData().panel2_vehicle,
          licensePlate: "",
        },
        panel3_pet: {
          ...generateTransitPocketCardData().panel3_pet,
          microchipNumber: "123", // invalid length
        },
      };

      const validation = validateTransitPocketCard(invalidData);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThanOrEqual(2);
    });
  });
});
