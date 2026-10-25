import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";

import { describe, it, expect } from "vitest";
import {
  calculateTransitExpenseVariance,
  calculateStintTelemetry,
  getDefaultFuelEntries,
  getDefaultTollWaypoints,
  getDefaultStints,
  ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR,
  DEFAULT_FX_PLN_EUR,
  calculateStintPace,
  checkRestCompliance,
  calculateExpenseSyncSummary,
  FuelExpenseEntry,
  TollExpenseEntry,
  StintLogEntry,
} from "./transit_expense_log";

describe("Ticket #27.2: Live Check-in Telemetry & Receipt Capture Engine", () => {
  describe("calculateTransitExpenseVariance (Dual-Currency PLN / EUR)", () => {
    it("computes zero variance on empty logs against baseline in both EUR and PLN", () => {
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

      // Dual currency PLN checks (default FX rate 4.30)
      expect(report.totalActualSpentPln).toBe(0);
      expect(report.budgetBaselinePln).toBeCloseTo(662.33 * DEFAULT_FX_PLN_EUR, 1);
      expect(report.variancePln).toBeCloseTo(-662.33 * DEFAULT_FX_PLN_EUR, 1);
      expect(report.remainingBudgetPln).toBeCloseTo(662.33 * DEFAULT_FX_PLN_EUR, 1);
    });

    it("correctly aggregates fuel and toll expenses with country breakdowns and dual currency", () => {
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
          currencyOriginal: "PLN",
          amountOriginal: 88.0,
        },
        {
          id: "t2",
          timestamp: "2026-11-16T14:00:00Z",
          highwayName: "APRR A36 (Mulhouse ➔ Beaune)",
          country: "FR",
          amountEur: 28.5,
          isElectronicBadge: true,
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
        fxPlnEur: 4.30,
      });

      expect(report.totalFuelSpentEur).toBe(160.75);
      expect(report.totalFuelLiters).toBe(95);
      expect(report.avgFuelPriceEur).toBeCloseTo(1.69, 2);
      expect(report.totalTollsSpentEur).toBe(48.98);
      expect(report.totalActualSpentEur).toBe(509.73);
      expect(report.totalActualSpentPln).toBeCloseTo(509.73 * 4.30, 1);
      expect(report.varianceEur).toBeCloseTo(-152.6, 1);
      expect(report.variancePln).toBeCloseTo(-152.6 * 4.30, 1);
      expect(report.isOverBudget).toBe(false);
      expect(report.remainingBudgetEur).toBeCloseTo(152.6, 1);
      expect(report.remainingBudgetPln).toBeCloseTo(152.6 * 4.30, 1);
      expect(report.tollBreakdownByCountry.PL).toBe(20.48);
      expect(report.tollBreakdownByCountry.FR).toBe(28.5);
      expect(report.tollBreakdownByCountry.ES).toBe(0);
      expect(report.tollBreakdownByCountry.DE).toBe(0);
    });

    it("flags budget overrun when actual exceeds runway target with PLN variance", () => {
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
        fxPlnEur: 4.30,
      });

      expect(report.totalActualSpentEur).toBe(725);
      expect(report.varianceEur).toBe(62.67);
      expect(report.variancePln).toBeCloseTo(62.67 * 4.30, 1);
      expect(report.isOverBudget).toBe(true);
      expect(report.remainingBudgetEur).toBe(0);
      expect(report.remainingBudgetPln).toBe(0);
      expect(report.variancePercentage).toBeCloseTo(9.46, 1);
    });
  });

  describe("calculateStintTelemetry & Pace Calculation", () => {
    it("computes stint driving time, rest time, individual pace, and projected ETA", () => {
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
        totalRouteKm: DEFAULT_ROUTE_TOTAL_KM,
      });

      expect(telemetry.totalStints).toBe(2);
      expect(telemetry.completedStints).toBe(2);
      expect(telemetry.totalDrivingMinutes).toBe(450); // 7.5h
      expect(telemetry.totalRestMinutes).toBe(50);
      expect(telemetry.totalDistanceCoveredKm).toBe(780);
      expect(telemetry.remainingDistanceKm).toBe(1987);
      expect(telemetry.avgSpeedKmh).toBeCloseTo(104, 0); // 780 km / 7.5h = 104 km/h
      expect(telemetry.estimatedRemainingDrivingMinutes).toBeGreaterThan(1000);
      expect(telemetry.estimatedArrivalEtaIso).toBeDefined();
    });

    it("handles in-progress stint without arrivalTime gracefully", () => {
      const stints: StintLogEntry[] = [
        {
          id: "s1",
          legNumber: 1,
          driver: "Patryk",
          departureTime: "2026-11-15T08:00:00Z",
          arrivalTime: "2026-11-15T12:00:00Z",
          startLocation: "Warsaw",
          endLocation: "Frankfurt (Oder)",
          startKm: 0,
          endKm: 480,
        },
        {
          id: "s2",
          legNumber: 1,
          driver: "Marlena",
          departureTime: "2026-11-15T13:00:00Z",
          startLocation: "Frankfurt (Oder)",
          endLocation: "Schwabach",
          startKm: 480,
          endKm: 600,
        },
      ];

      const telemetry = calculateStintTelemetry({
        stints,
        totalRouteKm: DEFAULT_ROUTE_TOTAL_KM,
      });

      expect(telemetry.totalStints).toBe(2);
      expect(telemetry.completedStints).toBe(1);
      expect(telemetry.totalDistanceCoveredKm).toBe(600);
      expect(telemetry.remainingDistanceKm).toBe(2167);
    });

    it("computes individual stint pace accurately", () => {
      const pace = calculateStintPace("2026-11-15T08:00:00Z", "2026-11-15T10:30:00Z", 250);
      // 250 km in 2.5 hours = 100 km/h
      expect(pace.durationMinutes).toBe(150);
      expect(pace.speedKmh).toBe(100);
    });

    it("checks rest compliance alerting when continuous driving exceeds 3.5h or 350km", () => {
      const compliantCheck = checkRestCompliance(180, 250); // 3h, 250km
      expect(compliantCheck.isCompliant).toBe(true);
      expect(compliantCheck.warning).toBeUndefined();

      const timeOverCheck = checkRestCompliance(240, 300); // 4h > 3.5h
      expect(timeOverCheck.isCompliant).toBe(false);
      expect(timeOverCheck.warning).toContain("Exceeds 3.5h recommended interval");

      const distOverCheck = checkRestCompliance(180, 380); // 380km > 350km
      expect(distOverCheck.isCompliant).toBe(false);
      expect(distOverCheck.warning).toContain("Exceeds 350km recommended distance");
    });
  });

  describe("calculateExpenseSyncSummary", () => {
    it("summarizes fuel and tolls for synchronization with relocation expenses", () => {
      const fuel: FuelExpenseEntry[] = [
        { id: "1", timestamp: "2026-11-15T09:00:00Z", location: "A2", country: "PL", liters: 40, pricePerLiterEur: 1.5, totalCostEur: 60 },
      ];
      const tolls: TollExpenseEntry[] = [
        { id: "2", timestamp: "2026-11-15T10:00:00Z", highwayName: "A2", country: "PL", amountEur: 20 },
      ];

      const summary = calculateExpenseSyncSummary(fuel, tolls, 4.30);
      expect(summary.totalFuelEur).toBe(60);
      expect(summary.totalTollsEur).toBe(20);
      expect(summary.totalFuelAndTollsEur).toBe(80);
      expect(summary.totalFuelAndTollsPln).toBeCloseTo(344, 1);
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
      expect(sampleReport.totalActualSpentPln).toBeGreaterThan(0);
    });
  });
});
