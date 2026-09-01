import { describe, it, expect } from "vitest";
import {
  getDefaultLandingStreams,
  calculateLandingReadiness,
  updateStreamStatus,
  BureaucracyStream,
} from "./valencia_landing";

describe("valencia_landing calculator", () => {
  it("provides canonical 7 arrival bureaucracy streams with correct statutory deadlines", () => {
    const streams = getDefaultLandingStreams();
    expect(streams.length).toBe(7);

    const padron = streams.find((s) => s.id === "stream-padron");
    expect(padron?.statutoryDeadlineDays).toBe(30);
    expect(padron?.prerequisites).toContain("Signed Long-Term Rental Contract (Contrato de Arrendamiento)");

    const nie = streams.find((s) => s.id === "stream-nie-verde");
    expect(nie?.statutoryDeadlineDays).toBe(90);
    expect(nie?.officialFormCode).toBe("Modelo EX-18");

    const rivia = streams.find((s) => s.id === "stream-rivia");
    expect(rivia?.statutoryDeadlineDays).toBe(30);
    expect(rivia?.assignedPartner).toBe("Marlena");
  });

  it("calculates initial readiness score for pending streams", () => {
    const streams = getDefaultLandingStreams();
    const readiness = calculateLandingReadiness(streams, "2026-11-19", "2026-11-20");

    expect(readiness.totalStreams).toBe(7);
    expect(readiness.completedStreams).toBe(0);
    expect(readiness.pendingStreams).toBe(7);
    expect(readiness.readinessPercentage).toBe(0);
    expect(readiness.allPrerequisitesMet).toBe(false);
  });

  it("updates stream status and recalculates progress accurately", () => {
    let streams = getDefaultLandingStreams();
    streams = updateStreamStatus(streams, "stream-padron", "completed", "2026-11-22");
    streams = updateStreamStatus(streams, "stream-bank", "completed", "2026-11-23");

    const readiness = calculateLandingReadiness(streams, "2026-11-19", "2026-11-25");
    expect(readiness.completedStreams).toBe(2);
    expect(readiness.readinessPercentage).toBe(29); // 2/7 = 28.57 -> 29%
    expect(readiness.allPrerequisitesMet).toBe(true); // Padron completed
  });

  it("identifies urgent and critical deadlines when approaching arrival day limits", () => {
    const streams = getDefaultLandingStreams();
    // 25 days after arrival (5 days left for 30-day deadlines like Padron/RIVIA)
    const readiness = calculateLandingReadiness(streams, "2026-11-19", "2026-12-14");

    const criticalItems = readiness.criticalDeadlines.filter((d) => d.status === "critical");
    expect(criticalItems.length).toBeGreaterThanOrEqual(2);
    expect(criticalItems.some((d) => d.streamTitle.includes("Empadronamiento"))).toBe(true);
    expect(criticalItems.some((d) => d.streamTitle.includes("RIVIA"))).toBe(true);
  });

  it("includes valid official government appointment URLs for all streams", () => {
    const streams = getDefaultLandingStreams();
    for (const s of streams) {
      expect(s.officialPortalUrl).toMatch(/^https?:\/\//);
      expect(s.requiredDocuments.length).toBeGreaterThanOrEqual(2);
    }
  });
});
