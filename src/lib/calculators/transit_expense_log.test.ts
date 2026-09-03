import { describe, it, expect } from "vitest";
import {
  calculateTransitExpenseVariance,
  calculateStintTelemetry,
  getDefaultFuelEntries,
  getDefaultTollWaypoints,
  getDefaultStints,
  ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR,
  FuelExpenseEntry,
  TollExpenseEntry,
  StintLogEntry,
} from "./transit_expense_log";

describe("Ticket #25.1: Transit Telemetry & Expense Variance Tracker", () => {
  describe("calculateTransitExpenseVariance", () => {
    it("computes zero variance on empty logs against baseline", () => {
      const report = calculateTransitExpenseVariance({
        fuelLogs: [],
        tollLogs: [],
      });

      expect(report.totalFuelSpentEur).toBe(0);
      expect(report.totalFuelLiters).toBe(0);
      expect(report.avgFuelPriceEur).toBe(0);
      expect(report.totalTollsSpentEur).toBe(0);
      expect(report.totalActualSpentEur).toBe(0);
      expect(report.budgetBaselineEur).toBe(ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR);
      expect(report.varianceEur).toBe(-662.33);
      expect(report.variancePercentage).toBe(-100);
      expect(report.isOverBudget).toBe(false);
      expect(report.remainingBudgetEur).toBe(662.33);
    });

    it("correctly aggregates fuel and toll expenses with country breakdowns", () => {
      const fuelLogs: FuelExpenseEntry[] = [
        {
          id: "f1",
          timestamp: "2026-11-15T09:30:00Z",
          location: "Orlen Konin (A2)",
          country: "PL",
          liters: 50,
          pricePerLiterEur: 1.55,
          totalCostEur: 77.5,
        },
        {
          id: "f2",
          timestamp: "2026-11-16T11:00:00Z",
          location: "TotalEnergies Besançon (A36)",
          country: "FR",
          liters: 45,
          pricePerLiterEur: 1.85,
          totalCostEur: 83.25,
        },
      ];

      const tollLogs: TollExpenseEntry[] = [
        {
          id: "t1",
          timestamp: "2026-11-15T12:00:00Z",
          highwayName: "Autostrada A2 (Konin ➔ Nowy Tomyśl)",
          country: "PL",
          amountEur: 20.48,
        },
        {
          id: "t2",
          timestamp: "2026-11-16T14:00:00Z",
          highwayName: "APRR A36 (Mulhouse ➔ Beaune)",
          country: "FR",
          amountEur: 28.5,
        },
        {
          id: "t3",
          timestamp: "2026-11-17T15:00:00Z",
          highwayName: "Autopista AP-7 (La Jonquera ➔ Girona)",
          country: "ES",
          amountEur: 0,
        },
      ];

      const report = calculateTransitExpenseVariance({
        fuelLogs,
        tollLogs,
        otherExpensesEur: 300, // 3 hotel nights
        targetBudgetEur: 662.33,
      });

      expect(report.totalFuelSpentEur).toBe(160.75);
      expect(report.totalFuelLiters).toBe(95);
      expect(report.avgFuelPriceEur).toBeCloseTo(1.69, 2);
      expect(report.totalTollsSpentEur).toBe(48.98);
      expect(report.totalActualSpentEur).toBe(509.73);
      expect(report.varianceEur).toBeCloseTo(-152.6, 1);
      expect(report.isOverBudget).toBe(false);
      expect(report.remainingBudgetEur).toBeCloseTo(152.6, 1);
      expect(report.tollBreakdownByCountry.PL).toBe(20.48);
      expect(report.tollBreakdownByCountry.FR).toBe(28.5);
      expect(report.tollBreakdownByCountry.ES).toBe(0);
      expect(report.tollBreakdownByCountry.DE).toBe(0);
    });

    it("flags budget overrun when actual exceeds runway target", () => {
      const fuelLogs: FuelExpenseEntry[] = [
        {
          id: "f1",
          timestamp: "2026-11-15T09:30:00Z",
          location: "Heavy consumption fill-up",
          country: "DE",
          liters: 250,
          pricePerLiterEur: 2.1,
          totalCostEur: 525,
        },
      ];

      const report = calculateTransitExpenseVariance({
        fuelLogs,
        tollLogs: [],
        otherExpensesEur: 200,
        targetBudgetEur: 662.33,
      });

      expect(report.totalActualSpentEur).toBe(725);
      expect(report.varianceEur).toBe(62.67);
      expect(report.isOverBudget).toBe(true);
      expect(report.remainingBudgetEur).toBe(0);
      expect(report.variancePercentage).toBeCloseTo(9.46, 1);
    });
  });

  describe("calculateStintTelemetry", () => {
    it("computes stint driving time, rest time, and pace telemetry", () => {
      const stints: StintLogEntry[] = [
        {
          id: "s1",
          legNumber: 1,
          driver: "Patryk",
          departureTime: "2026-11-15T08:00:00Z",
          arrivalTime: "2026-11-15T12:30:00Z", // 270 min (4.5h)
          startLocation: "Warsaw",
          endLocation: "Frankfurt (Oder) Border",
          startKm: 0,
          endKm: 480,
          restStopDurationMinutes: 30,
        },
        {
          id: "s2",
          legNumber: 1,
          driver: "Marlena",
          departureTime: "2026-11-15T13:00:00Z",
          arrivalTime: "2026-11-15T16:00:00Z", // 180 min (3h)
          startLocation: "Frankfurt (Oder)",
          endLocation: "Schwabach / Nuremberg",
          startKm: 480,
          endKm: 780,
          restStopDurationMinutes: 20,
        },
      ];

      const telemetry = calculateStintTelemetry({
        stints,
        totalRouteKm: 2650,
      });

      expect(telemetry.totalStints).toBe(2);
      expect(telemetry.completedStints).toBe(2);
      expect(telemetry.totalDrivingMinutes).toBe(450); // 7.5h
      expect(telemetry.totalRestMinutes).toBe(50);
      expect(telemetry.totalDistanceCoveredKm).toBe(780);
      expect(telemetry.remainingDistanceKm).toBe(1870);
      expect(telemetry.avgSpeedKmh).toBeCloseTo(104, 0); // 780 km / 7.5h = 104 km/h
      expect(telemetry.estimatedRemainingDrivingMinutes).toBeGreaterThan(1000);
    });

    it("handles zero completed stints gracefully with default pace fallback", () => {
      const telemetry = calculateStintTelemetry({
        stints: [],
        totalRouteKm: 2650,
        baseAvgSpeedKmh: 95,
      });

      expect(telemetry.totalStints).toBe(0);
      expect(telemetry.completedStints).toBe(0);
      expect(telemetry.totalDrivingMinutes).toBe(0);
      expect(telemetry.totalDistanceCoveredKm).toBe(0);
      expect(telemetry.remainingDistanceKm).toBe(2650);
      expect(telemetry.avgSpeedKmh).toBe(95);
      expect(telemetry.estimatedRemainingDrivingMinutes).toBe(Math.round((2650 / 95) * 60));
    });
  });

  describe("Defaults and helpers", () => {
    it("provides valid default fuel entries, toll waypoints, and stints", () => {
      const defaultFuel = getDefaultFuelEntries();
      const defaultTolls = getDefaultTollWaypoints();
      const defaultStints = getDefaultStints();

      expect(defaultFuel.length).toBeGreaterThan(0);
      expect(defaultTolls.length).toBeGreaterThan(0);
      expect(defaultStints.length).toBeGreaterThan(0);

      const sampleReport = calculateTransitExpenseVariance({
        fuelLogs: defaultFuel,
        tollLogs: defaultTolls,
        otherExpensesEur: 300,
      });

      expect(sampleReport.budgetBaselineEur).toBe(662.33);
      expect(sampleReport.totalActualSpentEur).toBeGreaterThan(0);
    });
  });
});
