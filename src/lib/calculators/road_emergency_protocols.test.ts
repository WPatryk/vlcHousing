import { describe, it, expect } from "vitest";
import {
  getCountryBreakdownProtocol,
  getAllCountryBreakdownProtocols,
  generateEmergencyGpsBeacon,
  getSymptomTriageGuides,
  getEmergencyVetClinicsAlongRoute,
  findNearestVetClinic,
} from "./road_emergency_protocols";

describe("Ticket #26.1: European Corridor Emergency & Breakdown Protocol Engine", () => {
  describe("getCountryBreakdownProtocol", () => {
    it("returns specific roadside rules for France including orange emergency call box mandate", () => {
      const frProtocol = getCountryBreakdownProtocol("FR");

      expect(frProtocol.countryCode).toBe("FR");
      expect(frProtocol.authorizedTowOnly).toBe(true);
      expect(frProtocol.safetyMandate.useEmergencyCallBoxOnly).toBe(true);
      expect(frProtocol.safetyMandate.standBehindGuardrail).toBe(true);
      expect(frProtocol.callBoxInstructions).toContain("Orange Emergency Call Box");
    });

    it("returns specific roadside rules for Germany including ADAC and Autobahn emergency phone pillars", () => {
      const deProtocol = getCountryBreakdownProtocol("DE");

      expect(deProtocol.countryCode).toBe("DE");
      expect(deProtocol.roadsideAssistancePhone).toBe("+49 89 22 22 22");
      expect(deProtocol.safetyMandate.warningTriangleDistanceMeters).toBe(150);
      expect(deProtocol.safetyMandate.standBehindGuardrail).toBe(true);
    });

    it("returns all 4 corridor country protocols", () => {
      const all = getAllCountryBreakdownProtocols();
      expect(all).toHaveLength(4);
      expect(all.map((p) => p.countryCode)).toEqual(["PL", "DE", "FR", "ES"]);
    });
  });

  describe("generateEmergencyGpsBeacon", () => {
    it("builds a 1-click WhatsApp emergency beacon in Polish with coordinates and car plate", () => {
      const beacon = generateEmergencyGpsBeacon({
        lat: 47.7508,
        lng: 7.3359,
        messageLang: "pl",
        carPlate: "WI 9928X",
        emergencyType: "Awaria silnika",
      });

      expect(beacon.lat).toBe(47.7508);
      expect(beacon.lng).toBe(7.3359);
      expect(beacon.mapsUrl).toBe("https://maps.google.com/?q=47.7508,7.3359");
      expect(beacon.shareText).toContain("WI 9928X");
      expect(beacon.shareText).toContain("Awaria silnika");
      expect(beacon.shareText).toContain("https://maps.google.com/?q=47.7508,7.3359");
      expect(beacon.whatsappUrl).toContain("https://api.whatsapp.com/send?text=");
    });

    it("builds a 1-click WhatsApp emergency beacon in English", () => {
      const beacon = generateEmergencyGpsBeacon({
        lat: 41.9831,
        lng: 2.8249,
        messageLang: "en",
      });

      expect(beacon.mapsUrl).toBe("https://maps.google.com/?q=41.9831,2.8249");
      expect(beacon.shareText).toContain("EMERGENCY ROADSIDE BEACON");
    });
  });

  describe("getSymptomTriageGuides", () => {
    it("provides critical triage steps for engine overheating, tire puncture, and pet heat distress", () => {
      const guides = getSymptomTriageGuides();

      expect(guides.length).toBeGreaterThanOrEqual(3);
      const petGuide = guides.find((g) => g.symptom === "pet_heat_distress");
      expect(petGuide).toBeDefined();
      expect(petGuide?.severity).toBe("critical");
      expect(petGuide?.immediateActionPl).toContain("Zatrzymaj pojazd w cieniu");
    });
  });

  describe("getEmergencyVetClinicsAlongRoute & findNearestVetClinic", () => {
    it("provides corridor 24h vet clinics in PL, DE, FR, ES", () => {
      const clinics = getEmergencyVetClinicsAlongRoute();

      expect(clinics.length).toBeGreaterThanOrEqual(4);
      clinics.forEach((clinic) => {
        expect(clinic.phone24h).toBeDefined();
        expect(clinic.address).toBeDefined();
      });
    });

    it("locates the nearest 24h vet clinic along the route given current odometer km", () => {
      const nearestAtStart = findNearestVetClinic(200); // Near Warsaw / Poznań
      expect(nearestAtStart.country).toBe("PL");

      const nearestAtRhone = findNearestVetClinic(1400); // Near Lyon / Valence
      expect(nearestAtRhone.country).toBe("FR");

      const nearestAtEnd = findNearestVetClinic(2500); // Near Valencia
      expect(nearestAtEnd.country).toBe("ES");
    });
  });
});
