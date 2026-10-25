import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";

/**
 * Warsaw ➔ Valencia Route A Live Telemetry, Fuel Log & Expense Variance Tracker
 * Pure domain calculators for tracking fuel receipts, toll ledgers, and stint telemetry.
 */

export interface FuelExpenseEntry {
  id: string;
  timestamp: string;
  location: string;
  country: "PL" | "DE" | "FR" | "ES";
  liters: number;
  pricePerLiterEur: number;
  totalCostEur: number;
  odometerKm?: number;
  receiptRef?: string;
  payer?: "Patryk" | "Marlena" | "Both";
}

export interface TollExpenseEntry {
  id: string;
  timestamp: string;
  highwayName: string;
  country: "PL" | "DE" | "FR" | "ES";
  amountEur: number;
  currencyOriginal?: string;
  amountOriginal?: number;
  receiptRef?: string;
  isElectronicBadge?: boolean;
  payer?: "Patryk" | "Marlena" | "Both";
}

export interface StintLogEntry {
  id: string;
  legNumber: number;
  driver: "Patryk" | "Marlena" | "Both";
  departureTime: string;
  arrivalTime?: string;
  startLocation: string;
  endLocation: string;
  startKm: number;
  endKm: number;
  restStopDurationMinutes?: number;
  notes?: string;
  gpsLatitude?: number;
  gpsLongitude?: number;
}

export interface TransitExpenseVarianceReport {
  totalFuelSpentEur: number;
  totalFuelLiters: number;
  avgFuelPriceEur: number;
  totalTollsSpentEur: number;
  otherExpensesEur: number;
  totalActualSpentEur: number;
  totalActualSpentPln: number;
  budgetBaselineEur: number;
  budgetBaselinePln: number;
  varianceEur: number;
  variancePln: number;
  variancePercentage: number;
  isOverBudget: boolean;
  remainingBudgetEur: number;
  remainingBudgetPln: number;
  tollBreakdownByCountry: Record<"PL" | "DE" | "FR" | "ES", number>;
}

export interface StintTelemetryResult {
  totalStints: number;
  completedStints: number;
  totalDrivingMinutes: number;
  totalRestMinutes: number;
  totalDistanceCoveredKm: number;
  remainingDistanceKm: number;
  avgSpeedKmh: number;
  estimatedRemainingDrivingMinutes: number;
  estimatedArrivalEtaIso?: string;
}

export interface StintPaceResult {
  durationMinutes: number;
  speedKmh: number;
}

export interface RestComplianceResult {
  isCompliant: boolean;
  warning?: string;
}

export interface ExpenseSyncSummary {
  totalFuelEur: number;
  totalTollsEur: number;
  totalFuelAndTollsEur: number;
  totalFuelAndTollsPln: number;
}

export const ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR = 662.33;
export const DEFAULT_HIGHWAY_PACE_KMH = 100;
export const DEFAULT_FX_PLN_EUR = 4.30;
export const MAX_SAFE_STINT_MINUTES = 210; // 3.5 hours
export const MAX_SAFE_STINT_KM = 350; // 350 km

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function computeTollBreakdown(tollLogs: TollExpenseEntry[]): Record<"PL" | "DE" | "FR" | "ES", number> {
  const breakdown: Record<"PL" | "DE" | "FR" | "ES", number> = {
    PL: 0,
    DE: 0,
    FR: 0,
    ES: 0,
  };

  for (const toll of tollLogs) {
    if (breakdown[toll.country] !== undefined) {
      breakdown[toll.country] = round2(breakdown[toll.country] + toll.amountEur);
    }
  }

  return breakdown;
}

/**
 * Calculates live financial variance comparing logged road trip expenses against the estimated runway.
 * Supports dual-currency outputs (EUR and PLN).
 */
export function calculateTransitExpenseVariance(params: {
  fuelLogs: FuelExpenseEntry[];
  tollLogs: TollExpenseEntry[];
  otherExpensesEur?: number;
  targetBudgetEur?: number;
  fxPlnEur?: number;
}): TransitExpenseVarianceReport {
  const {
    fuelLogs,
    tollLogs,
    otherExpensesEur = 0,
    targetBudgetEur = ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR,
    fxPlnEur = DEFAULT_FX_PLN_EUR,
  } = params;

  const totalFuelSpentEur = round2(fuelLogs.reduce((sum, f) => sum + f.totalCostEur, 0));
  const totalFuelLiters = round2(fuelLogs.reduce((sum, f) => sum + f.liters, 0));
  const avgFuelPriceEur = totalFuelLiters > 0 ? round2(totalFuelSpentEur / totalFuelLiters) : 0;

  const totalTollsSpentEur = round2(tollLogs.reduce((sum, t) => sum + t.amountEur, 0));
  const totalActualSpentEur = round2(totalFuelSpentEur + totalTollsSpentEur + otherExpensesEur);
  const totalActualSpentPln = round2(totalActualSpentEur * fxPlnEur);

  const budgetBaselinePln = round2(targetBudgetEur * fxPlnEur);
  const varianceEur = round2(totalActualSpentEur - targetBudgetEur);
  const variancePln = round2(varianceEur * fxPlnEur);
  const variancePercentage = targetBudgetEur > 0 ? round2((varianceEur / targetBudgetEur) * 100) : 0;
  const isOverBudget = varianceEur > 0;

  const remainingBudgetEur = Math.max(0, round2(targetBudgetEur - totalActualSpentEur));
  const remainingBudgetPln = round2(remainingBudgetEur * fxPlnEur);

  const tollBreakdownByCountry = computeTollBreakdown(tollLogs);

  return {
    totalFuelSpentEur,
    totalFuelLiters,
    avgFuelPriceEur,
    totalTollsSpentEur,
    otherExpensesEur: round2(otherExpensesEur),
    totalActualSpentEur,
    totalActualSpentPln,
    budgetBaselineEur: targetBudgetEur,
    budgetBaselinePln,
    varianceEur,
    variancePln,
    variancePercentage,
    isOverBudget,
    remainingBudgetEur,
    remainingBudgetPln,
    tollBreakdownByCountry,
  };
}

function calculateDurationMinutes(departureTime: string, arrivalTime?: string): number {
  if (!arrivalTime) return 0;
  const dep = new Date(departureTime).getTime();
  const arr = new Date(arrivalTime).getTime();
  if (isNaN(dep) || isNaN(arr) || arr <= dep) return 0;
  return Math.round((arr - dep) / 60000);
}

/**
 * Calculates speed (km/h) and duration for a specific single stint.
 */
export function calculateStintPace(departureTime: string, arrivalTime: string, distanceKm: number): StintPaceResult {
  const durationMinutes = calculateDurationMinutes(departureTime, arrivalTime);
  const hours = durationMinutes / 60;
  const speedKmh = hours > 0 && distanceKm > 0 ? round2(distanceKm / hours) : 0;
  return { durationMinutes, speedKmh };
}

/**
 * Validates whether a driving stint complies with recommended 3.5h / 350 km safety limits.
 */
export function checkRestCompliance(durationMinutes: number, distanceKm: number): RestComplianceResult {
  if (durationMinutes > MAX_SAFE_STINT_MINUTES) {
    return {
      isCompliant: false,
      warning: `Exceeds 3.5h recommended interval (${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m). Plan pet rest stop immediately.`,
    };
  }
  if (distanceKm > MAX_SAFE_STINT_KM) {
    return {
      isCompliant: false,
      warning: `Exceeds 350km recommended distance (${distanceKm} km). Plan pet rest stop immediately.`,
    };
  }
  return { isCompliant: true };
}

/**
 * Calculates driving pace, rest time, and projected remaining ETA based on logged driver stints.
 */
export function calculateStintTelemetry(params: {
  stints: StintLogEntry[];
  totalRouteKm?: number;
  baseAvgSpeedKmh?: number;
}): StintTelemetryResult {
  const { stints, totalRouteKm = DEFAULT_ROUTE_TOTAL_KM, baseAvgSpeedKmh = DEFAULT_HIGHWAY_PACE_KMH } = params;

  let totalDrivingMinutes = 0;
  let totalRestMinutes = 0;
  let completedStints = 0;
  let maxCoveredKm = 0;

  for (const stint of stints) {
    if (stint.arrivalTime) {
      completedStints += 1;
      totalDrivingMinutes += calculateDurationMinutes(stint.departureTime, stint.arrivalTime);
    }
    if (stint.restStopDurationMinutes) {
      totalRestMinutes += stint.restStopDurationMinutes;
    }
    maxCoveredKm = Math.max(maxCoveredKm, stint.endKm);
  }

  const remainingDistanceKm = Math.max(0, totalRouteKm - maxCoveredKm);
  const drivingHours = totalDrivingMinutes / 60;
  const avgSpeedKmh = drivingHours > 0 && maxCoveredKm > 0
    ? round2(maxCoveredKm / drivingHours)
    : baseAvgSpeedKmh;

  const estimatedSpeed = avgSpeedKmh > 30 ? avgSpeedKmh : baseAvgSpeedKmh;
  const estimatedRemainingDrivingMinutes = Math.round((remainingDistanceKm / estimatedSpeed) * 60);

  let estimatedArrivalEtaIso: string | undefined;
  if (stints.length > 0) {
    const lastStint = stints[stints.length - 1];
    const lastTime = lastStint.arrivalTime || lastStint.departureTime;
    const baseDate = new Date(lastTime);
    if (!isNaN(baseDate.getTime())) {
      const etaDate = new Date(baseDate.getTime() + estimatedRemainingDrivingMinutes * 60000);
      estimatedArrivalEtaIso = etaDate.toISOString();
    }
  }

  return {
    totalStints: stints.length,
    completedStints,
    totalDrivingMinutes,
    totalRestMinutes,
    totalDistanceCoveredKm: maxCoveredKm,
    remainingDistanceKm,
    avgSpeedKmh,
    estimatedRemainingDrivingMinutes,
    estimatedArrivalEtaIso,
  };
}

/**
 * Summarizes fuel and toll expenses for syncing to relocation_expenses.
 */
export function calculateExpenseSyncSummary(
  fuelLogs: FuelExpenseEntry[],
  tollLogs: TollExpenseEntry[],
  fxPlnEur = DEFAULT_FX_PLN_EUR
): ExpenseSyncSummary {
  const totalFuelEur = round2(fuelLogs.reduce((sum, f) => sum + f.totalCostEur, 0));
  const totalTollsEur = round2(tollLogs.reduce((sum, t) => sum + t.amountEur, 0));
  const totalFuelAndTollsEur = round2(totalFuelEur + totalTollsEur);
  const totalFuelAndTollsPln = round2(totalFuelAndTollsEur * fxPlnEur);

  return {
    totalFuelEur,
    totalTollsEur,
    totalFuelAndTollsEur,
    totalFuelAndTollsPln,
  };
}

/**
 * Returns canonical initial seed fuel entries for Route A.
 */
export function getDefaultFuelEntries(): FuelExpenseEntry[] {
  return [
    {
      id: "fuel-pl-1",
      timestamp: "2026-11-15T09:30:00Z",
      location: "Orlen Konin Północ (A2 Motorway)",
      country: "PL",
      liters: 48.5,
      pricePerLiterEur: 1.54,
      totalCostEur: 74.69,
      odometerKm: 240,
      receiptRef: "ORL-WAW-01",
      payer: "Patryk",
    },
    {
      id: "fuel-de-1",
      timestamp: "2026-11-15T16:15:00Z",
      location: "Aral Autohof Schwabach (A6)",
      country: "DE",
      liters: 45.0,
      pricePerLiterEur: 1.76,
      totalCostEur: 79.20,
      odometerKm: 780,
      receiptRef: "ARAL-SCW-02",
      payer: "Patryk",
    },
    {
      id: "fuel-fr-1",
      timestamp: "2026-11-16T12:45:00Z",
      location: "TotalEnergies Aire de Besançon (A36)",
      country: "FR",
      liters: 52.0,
      pricePerLiterEur: 1.84,
      totalCostEur: 95.68,
      odometerKm: 1320,
      receiptRef: "TOT-BES-03",
      payer: "Both",
    },
    {
      id: "fuel-es-1",
      timestamp: "2026-11-17T14:30:00Z",
      location: "Repsol La Jonquera (AP-7 Border)",
      country: "ES",
      liters: 50.0,
      pricePerLiterEur: 1.58,
      totalCostEur: 79.00,
      odometerKm: 1980,
      receiptRef: "REP-JON-04",
      payer: "Patryk",
    },
  ];
}

/**
 * Returns canonical initial toll receipts for Route A.
 */
export function getDefaultTollWaypoints(): TollExpenseEntry[] {
  return [
    {
      id: "toll-pl-a2",
      timestamp: "2026-11-15T11:00:00Z",
      highwayName: "Autostrada A2 (Konin ➔ Nowy Tomyśl ➔ Rzepin)",
      country: "PL",
      amountEur: 20.48,
      currencyOriginal: "PLN",
      amountOriginal: 88.0,
      receiptRef: "AW-A2-TOLL-01",
      isElectronicBadge: false,
      payer: "Patryk",
    },
    {
      id: "toll-fr-a36",
      timestamp: "2026-11-16T10:30:00Z",
      highwayName: "APRR A36 (Ottmarsheim ➔ Beaune)",
      country: "FR",
      amountEur: 24.80,
      receiptRef: "APRR-A36-02",
      isElectronicBadge: true,
      payer: "Both",
    },
    {
      id: "toll-fr-a7a9",
      timestamp: "2026-11-17T11:30:00Z",
      highwayName: "VINCI Autoroutes A7 / A9 (Valence ➔ Le Perthus)",
      country: "FR",
      amountEur: 32.40,
      receiptRef: "VINCI-A9-03",
      isElectronicBadge: true,
      payer: "Both",
    },
    {
      id: "toll-es-ap7",
      timestamp: "2026-11-17T16:00:00Z",
      highwayName: "Autopista AP-7 (La Jonquera ➔ Girona ➔ Valencia)",
      country: "ES",
      amountEur: 0.0,
      receiptRef: "DGT-AP7-FREE",
      isElectronicBadge: false,
      payer: "Both",
    },
  ];
}

/**
 * Returns canonical driving stints across Route A.
 */
export function getDefaultStints(): StintLogEntry[] {
  return [
    {
      id: "stint-1",
      legNumber: 1,
      driver: "Patryk",
      departureTime: "2026-11-15T08:00:00Z",
      arrivalTime: "2026-11-15T12:30:00Z",
      startLocation: "Warsaw (Departure)",
      endLocation: "Frankfurt (Oder) Border",
      startKm: 0,
      endKm: 480,
      restStopDurationMinutes: 25,
      notes: "Smooth run on A2, quick dog walk at MOP.",
    },
    {
      id: "stint-2",
      legNumber: 1,
      driver: "Marlena",
      departureTime: "2026-11-15T13:00:00Z",
      arrivalTime: "2026-11-15T16:45:00Z",
      startLocation: "Frankfurt (Oder)",
      endLocation: "Schwabach / Nuremberg Hotel",
      startKm: 480,
      endKm: 780,
      restStopDurationMinutes: 20,
      notes: "German Autobahn section, arrived at hotel safely.",
    },
  ];
}

