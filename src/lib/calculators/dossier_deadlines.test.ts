import { describe, it, expect } from "vitest";
import {
  calculateDossierDeadlines,
  calculateDgtModelo06Countdown,
  calculateRiviaRegistrationCountdown,
  calculateRabiesQuarantineStatus,
} from "./dossier_deadlines";

describe("Document Dossier & Legal Expiration Countdown Tracker", () => {
  it("calculates 60-day DGT Modelo 06 window from Empadronamiento date", () => {
    // Registered on 2026-11-20, checking on 2026-11-30 (10 days elapsed)
    const result = calculateDgtModelo06Countdown({
      empadronamientoDate: "2026-11-20",
      currentDate: "2026-11-30",
    });

    expect(result.daysElapsed).toBe(10);
    expect(result.daysRemaining).toBe(50);
    expect(result.totalWindowDays).toBe(60);
    expect(result.status).toBe("healthy");
    expect(result.deadlineDate).toBe("2027-01-19");
  });

  it("flags urgent warning when DGT Modelo 06 deadline is within 15 days", () => {
    // Registered on 2026-11-20, checking on 2027-01-10 (51 days elapsed, 9 remaining)
    const result = calculateDgtModelo06Countdown({
      empadronamientoDate: "2026-11-20",
      currentDate: "2027-01-10",
    });

    expect(result.daysRemaining).toBe(9);
    expect(result.status).toBe("urgent");
  });

  it("marks DGT window expired when 60 days have passed", () => {
    const result = calculateDgtModelo06Countdown({
      empadronamientoDate: "2026-11-20",
      currentDate: "2027-02-01",
    });

    expect(result.daysRemaining).toBeLessThan(0);
    expect(result.status).toBe("expired");
  });

  it("calculates 30-day Valencian RIVIA pet register deadline", () => {
    const result = calculateRiviaRegistrationCountdown({
      arrivalDate: "2026-11-18",
      currentDate: "2026-11-25",
    });

    expect(result.daysElapsed).toBe(7);
    expect(result.daysRemaining).toBe(23);
    expect(result.status).toBe("healthy");
    expect(result.deadlineDate).toBe("2026-12-18");
  });

  it("shows the full 30-day RIVIA window before the cat arrives", () => {
    const result = calculateRiviaRegistrationCountdown({
      arrivalDate: "2026-12-30",
      currentDate: "2026-11-22",
    });

    expect(result.daysRemaining).toBe(30);
    expect(result.deadlineDate).toBe("2027-01-29");
  });

  it("validates 21-day rabies quarantine rule under EU Regulation 576/2013", () => {
    // Vaccinated on 2026-06-10, travel on 2026-11-15 (>21 days)
    const validCheck = calculateRabiesQuarantineStatus({
      vaccinationDate: "2026-06-10",
      targetTravelDate: "2026-11-15",
    });

    expect(validCheck.isValidForTravel).toBe(true);
    expect(validCheck.daysSinceVaccination).toBeGreaterThan(21);
    expect(validCheck.status).toBe("valid");

    // Vaccinated only 10 days before travel (invalid)
    const invalidCheck = calculateRabiesQuarantineStatus({
      vaccinationDate: "2026-11-05",
      targetTravelDate: "2026-11-15",
    });

    expect(invalidCheck.isValidForTravel).toBe(false);
    expect(invalidCheck.daysRemainingForValidity).toBe(11);
    expect(invalidCheck.status).toBe("quarantine_pending");
  });

  it("aggregates full legal dossier status breakdown", () => {
    const dossier = calculateDossierDeadlines({
      empadronamientoDate: "2026-11-20",
      arrivalDate: "2026-11-18",
      rabiesVaccinationDate: "2026-06-10",
      targetTravelDate: "2026-11-15",
      currentDate: "2026-11-25",
    });

    expect(dossier.dgtModelo06.status).toBe("healthy");
    expect(dossier.riviaPetRegister.status).toBe("healthy");
    expect(dossier.rabiesCompliance.status).toBe("valid");
    expect(dossier.allCriticalDocumentsValid).toBe(true);
  });

  it("counts the rabies check from the cat's booked flight by default", () => {
    expect(calculateDossierDeadlines({ currentDate: "2026-11-25" }).rabiesCompliance.targetTravelDate).toBe("2026-12-30");
  });
});
