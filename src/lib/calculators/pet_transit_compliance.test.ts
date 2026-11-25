import { describe, it, expect } from "vitest";
import {
  getValenciaEmergencyVetClinics,
  rabiesStatus,
  petStepDueOn,
} from "./pet_transit_compliance";

describe("pet_transit_compliance calculator", () => {
  describe("rabies status on the flight day", () => {
    const cat = { chipOn: "2026-10-01", rabiesOn: "2026-11-01", rabiesValidUntil: "2027-11-01", isRabiesBooster: false };
    const FLIGHT_ON = "2026-12-30";

    it("is valid when the chip came first, 21 days passed and the vaccine still holds", () => {
      expect(rabiesStatus(cat, FLIGHT_ON)).toEqual({ code: "valid" });
    });

    it("has no data while any of the three dates is missing", () => {
      expect(rabiesStatus({ chipOn: null, rabiesOn: null, rabiesValidUntil: null, isRabiesBooster: false }, FLIGHT_ON)).toEqual({ code: "noData" });
      expect(rabiesStatus({ ...cat, rabiesValidUntil: null }, FLIGHT_ON)).toEqual({ code: "noData" });
    });

    it("refuses a vaccine given before the chip", () => {
      expect(rabiesStatus({ ...cat, chipOn: "2026-11-02" }, FLIGHT_ON)).toEqual({ code: "chipAfterVaccine" });
    });

    it("is not valid yet inside the 21 days and says from when", () => {
      expect(rabiesStatus({ ...cat, rabiesOn: "2026-12-10" }, FLIGHT_ON)).toEqual({ code: "tooSoon", validFrom: "2026-12-31" });
      expect(rabiesStatus({ ...cat, rabiesOn: "2026-12-09" }, FLIGHT_ON)).toEqual({ code: "valid" });
    });

    it("lets a booster skip the 21 days", () => {
      expect(rabiesStatus({ ...cat, rabiesOn: "2026-12-29", isRabiesBooster: true }, FLIGHT_ON)).toEqual({ code: "valid" });
    });

    it("refuses a vaccine that runs out before the flight", () => {
      expect(rabiesStatus({ ...cat, rabiesValidUntil: "2026-12-29" }, FLIGHT_ON)).toEqual({ code: "expiresBeforeFlight" });
      expect(rabiesStatus({ ...cat, rabiesValidUntil: FLIGHT_ON }, FLIGHT_ON)).toEqual({ code: "valid" });
    });

    it("refuses a vaccine, booster included, given after the flight", () => {
      expect(rabiesStatus({ ...cat, rabiesOn: "2026-12-31", isRabiesBooster: true }, FLIGHT_ON)).toEqual({ code: "vaccineAfterFlight" });
      expect(rabiesStatus({ ...cat, rabiesOn: "2026-12-31", rabiesValidUntil: "2026-12-30", isRabiesBooster: true }, FLIGHT_ON)).toEqual({ code: "vaccineAfterFlight" });
    });

    it("refuses a valid-until date before the vaccine date", () => {
      expect(rabiesStatus({ ...cat, rabiesValidUntil: "2026-10-31", isRabiesBooster: true }, FLIGHT_ON)).toEqual({ code: "expiresBeforeFlight" });
    });
  });

  it("moves a seeded step's date with the flight and keeps a typed date", () => {
    const vetCheck = { daysFromFlight: -2, targetDate: null };
    const riviaStep = { daysFromFlight: 30, targetDate: null };
    const typed = { daysFromFlight: null, targetDate: "2026-12-05" };

    expect(petStepDueOn(vetCheck, "2026-12-30")).toBe("2026-12-28");
    expect(petStepDueOn(vetCheck, "2027-01-02")).toBe("2026-12-31");
    expect(petStepDueOn(riviaStep, "2027-01-02")).toBe("2027-02-01");
    expect(petStepDueOn(typed, "2027-01-02")).toBe("2026-12-05");
    expect(petStepDueOn({ daysFromFlight: null, targetDate: null }, "2027-01-02")).toBeNull();
  });

  it("returns emergency vet clinics in Valencia with phone and 24h flag", () => {
    const clinics = getValenciaEmergencyVetClinics();
    expect(clinics.length).toBeGreaterThanOrEqual(3);
    const sur = clinics.find((c) => c.name.includes("Valencia Sur"));
    expect(sur?.is24hEmergency).toBe(true);
    expect(sur?.phone).toContain("+34");
  });
});
