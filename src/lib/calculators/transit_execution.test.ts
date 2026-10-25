import { describe, it, expect } from "vitest";
import {
  getDefaultCheckpoints,
  getRouteAEmergencyContacts,
  calculateFuelVariance,
  updateCheckpointStatus,
  calculateTripProgress,
  getTollTransponderGuide,
  FuelLog,
} from "./transit_execution";

describe("transit_execution calculator", () => {
  it("provides canonical 4-day route checkpoints without fabricated departure progress", () => {
    const checkpoints = getDefaultCheckpoints();
    expect(checkpoints.length).toBe(8);
    expect(checkpoints[0].id).toBe("chk-day1-start");
    expect(checkpoints[0].status).toBe("pending");
    expect(checkpoints[checkpoints.length - 1].location).toContain("Valencia");
  });

  it("returns multi-country emergency contacts with priority services", () => {
    const contacts = getRouteAEmergencyContacts();
    expect(contacts.length).toBeGreaterThanOrEqual(5);
    const euContact = contacts.find((c) => c.country === "EU");
    const deContact = contacts.find((c) => c.country === "DE");
    const frContact = contacts.find((c) => c.country === "FR");
    const esContact = contacts.find((c) => c.country === "ES");

    expect(euContact?.phone).toBe("112");
    expect(deContact?.service).toContain("ADAC");
    expect(frContact?.service).toContain("APRR");
    expect(esContact?.service).toContain("DGT");
  });

  it("calculates fuel variance accurately", () => {
    const fuelLogs: FuelLog[] = [
      { id: "1", legDay: 1, station: "Orlen A2", country: "PL", liters: 50, pricePerLiter: 1.55, totalCostEur: 77.5 },
      { id: "2", legDay: 2, station: "Shell A9", country: "DE", liters: 55, pricePerLiter: 1.75, totalCostEur: 96.25 },
      { id: "3", legDay: 3, station: "Total A7", country: "FR", liters: 60, pricePerLiter: 1.95, totalCostEur: 117.0 },
    ];

    const result = calculateFuelVariance(fuelLogs, 300);
    expect(result.totalLitersFilled).toBe(165);
    expect(result.totalActualCostEur).toBe(290.75);
    expect(result.varianceEur).toBe(-9.25);
    expect(result.isOverBudget).toBe(false);
    expect(result.avgPricePerLiterEur).toBeCloseTo(1.76, 2);
  });

  it("calculates over-budget fuel variance properly", () => {
    const fuelLogs: FuelLog[] = [
      { id: "1", legDay: 1, station: "A2", country: "PL", liters: 100, pricePerLiter: 2.0, totalCostEur: 200 },
      { id: "2", legDay: 2, station: "A7", country: "FR", liters: 100, pricePerLiter: 2.0, totalCostEur: 200 },
    ];

    const result = calculateFuelVariance(fuelLogs, 350);
    expect(result.totalActualCostEur).toBe(400);
    expect(result.varianceEur).toBe(50);
    expect(result.isOverBudget).toBe(true);
  });

  it("updates checkpoint status and preserves other checkpoint details", () => {
    const checkpoints = getDefaultCheckpoints();
    const updated = updateCheckpointStatus(checkpoints, "chk-day1-overnight", "checked_in", "17:45");

    const overnight = updated.find((c) => c.id === "chk-day1-overnight");
    expect(overnight?.status).toBe("checked_in");
    expect(overnight?.actualArrivalTime).toBe("17:45");
    expect(overnight?.hotelName).toBeUndefined(); // no invented hotel bookings
  });

  it("calculates trip progress accurately across checkpoints", () => {
    let checkpoints = getDefaultCheckpoints();
    const initialProgress = calculateTripProgress(checkpoints);
    expect(initialProgress.completedCount).toBe(0);
    expect(initialProgress.progressPercent).toBe(0);

    checkpoints = updateCheckpointStatus(checkpoints, "chk-day1-border", "checked_in");
    checkpoints = updateCheckpointStatus(checkpoints, "chk-day1-overnight", "checked_in");
    const midProgress = calculateTripProgress(checkpoints);
    expect(midProgress.completedCount).toBe(2);
    expect(midProgress.totalKmCompleted).toBe(780);
    expect(midProgress.remainingKm).toBe(1987);
  });

  it("provides toll transponder guidance with Bip&Go/Fulli and French motorway tip", () => {
    const guide = getTollTransponderGuide();
    expect(guide.recommendedBadges.length).toBeGreaterThanOrEqual(2);
    expect(guide.frenchMotorwayTip).toContain("30 km/h");
    expect(guide.spanishAp7Status).toContain("toll-free");
  });
});
