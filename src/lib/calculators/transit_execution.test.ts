import { describe, it, expect } from "vitest";
import {
  getRouteAEmergencyContacts,
  calculateFuelVariance,
  getTollTransponderGuide,
  FuelLog,
} from "./transit_execution";

describe("transit_execution calculator", () => {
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

  it("provides toll transponder guidance with Bip&Go/Fulli and French motorway tip", () => {
    const guide = getTollTransponderGuide();
    expect(guide.recommendedBadges.length).toBeGreaterThanOrEqual(2);
    expect(guide.frenchMotorwayTip).toContain("30 km/h");
    expect(guide.spanishAp7Status).toContain("toll-free");
  });
});
