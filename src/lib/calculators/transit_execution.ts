import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";

/**
 * Warsaw ➔ Valencia Route A Live Transit Execution & Emergency Support
 * Pure domain functions for tracking trip checkpoints, fuel variance, toll transponders, and emergency contacts.
 */

export interface EmergencyContact {
  country: "PL" | "DE" | "FR" | "ES" | "EU";
  countryName: string;
  service: string;
  phone: string;
  coverage: string;
  notes: string;
  isHighPriority?: boolean;
}

export interface TransitCheckpoint {
  id: string;
  day: number;
  location: string;
  country: "PL" | "DE" | "FR" | "ES";
  distanceKm: number;
  plannedDriveTime: string;
  status: "pending" | "in_progress" | "checked_in" | "delayed";
  actualArrivalTime?: string;
  hotelName?: string;
  hotelAddress?: string;
  parkingNotes?: string;
}

export interface FuelLog {
  id: string;
  legDay: number;
  station: string;
  country: string;
  liters: number;
  pricePerLiter: number;
  totalCostEur: number;
}

export interface FuelVarianceResult {
  totalLitersFilled: number;
  totalActualCostEur: number;
  estimatedBudgetEur: number;
  varianceEur: number;
  isOverBudget: boolean;
  avgPricePerLiterEur: number;
}

export interface TripProgressResult {
  totalCheckpoints: number;
  completedCount: number;
  progressPercent: number;
  activeDay: number;
  totalKmCompleted: number;
  remainingKm: number;
  currentStatusText: string;
}

export interface TollTransponderGuide {
  recommendedBadges: string[];
  frenchMotorwayTip: string;
  spanishAp7Status: string;
  mountingLocation: string;
  nonStopLaneSpeed: string;
}


/**
 * Returns canonical Route A 4-day transit checkpoints.
 */
export function getDefaultCheckpoints(): TransitCheckpoint[] {
  return [
    {
      id: "chk-day1-start",
      day: 1,
      location: "Warsaw (Departure)",
      country: "PL",
      distanceKm: 0,
      plannedDriveTime: "08:00",
      status: "checked_in",
      actualArrivalTime: "08:00",
      parkingNotes: "Apartment garage departure",
    },
    {
      id: "chk-day1-border",
      day: 1,
      location: "Słubice / Frankfurt (Oder) Border",
      country: "PL",
      distanceKm: 480,
      plannedDriveTime: "4h 30m",
      status: "pending",
      parkingNotes: "Border rest area (PL A2 / DE A12)",
    },
    {
      id: "chk-day1-overnight",
      day: 1,
      location: "Nuremberg / Schwabach",
      country: "DE",
      distanceKm: 780,
      plannedDriveTime: "7h 45m",
      status: "pending",
      hotelName: "Holiday Inn Express Schwabach",
      hotelAddress: "Wendelsteiner Str. 4, 91126 Schwabach, Germany",
      parkingNotes: "Private enclosed barrier & CCTV parking",
    },
    {
      id: "chk-day2-border",
      day: 2,
      location: "Ottmarsheim (DE/FR Border)",
      country: "FR",
      distanceKm: 1180,
      plannedDriveTime: "4h 00m",
      status: "pending",
      parkingNotes: "Rhine crossing entry to French A36",
    },
    {
      id: "chk-day2-overnight",
      day: 2,
      location: "Valence / Montélimar Sud",
      country: "FR",
      distanceKm: 1510,
      plannedDriveTime: "7h 30m",
      status: "pending",
      hotelName: "Novotel Valence Sud",
      hotelAddress: "217 Avenue de Provence, 26000 Valence, France",
      parkingNotes: "Closed perimeter gate & locked night access",
    },
    {
      id: "chk-day3-border",
      day: 3,
      location: "Le Perthus / La Jonquera (FR/ES Border)",
      country: "ES",
      distanceKm: 1980,
      plannedDriveTime: "4h 45m",
      status: "pending",
      parkingNotes: "Pyrenees border entry onto Spanish AP-7",
    },
    {
      id: "chk-day3-overnight",
      day: 3,
      location: "Girona / Costa Brava",
      country: "ES",
      distanceKm: 2200,
      plannedDriveTime: "6h 15m",
      status: "pending",
      hotelName: "Hotel Ciutat de Girona",
      hotelAddress: "Carrer Nord 2, 17001 Girona, Spain",
      parkingNotes: "Monitored subterranean hotel garage",
    },
    {
      id: "chk-day4-final",
      day: 4,
      location: "Valencia (Target Residence)",
      country: "ES",
      distanceKm: 2650,
      plannedDriveTime: "4h 30m",
      status: "pending",
      parkingNotes: "Target residential building garage in Valencia",
    },
  ];
}

/**
 * Returns emergency and breakdown assistance registry for Route A countries.
 */
export function getRouteAEmergencyContacts(): EmergencyContact[] {
  return [
    {
      country: "EU",
      countryName: "Pan-European Emergency",
      service: "Single European Emergency Number",
      phone: "112",
      coverage: "Poland, Germany, France, Spain",
      notes: "Free 24/7 emergency dispatch for medical, fire, or police.",
      isHighPriority: true,
    },
    {
      country: "DE",
      countryName: "Germany",
      service: "ADAC Roadside Breakdown Assistance",
      phone: "+49 89 22 22 22",
      coverage: "All German Autobahns & Federal Roads",
      notes: "Direct mobile breakdown dispatch. English/German spoken.",
      isHighPriority: true,
    },
    {
      country: "FR",
      countryName: "France",
      service: "APRR / VINCI Emergency Call Post",
      phone: "0806 004 004",
      coverage: "French Autoroutes (A36, A39, A7, A9)",
      notes: "Direct motorway tow & breakdown recovery. French Police: 17.",
      isHighPriority: true,
    },
    {
      country: "ES",
      countryName: "Spain",
      service: "DGT Traffic & Road Emergency Assistance",
      phone: "061",
      coverage: "Spanish AP-7 Motorway & National Roads",
      notes: "Guardia Civil de Tráfico emergency helpline. Medical: 061.",
      isHighPriority: true,
    },
    {
      country: "PL",
      countryName: "Poland",
      service: "Autostrada A2 Emergency Helpline",
      phone: "+48 61 83 83 112",
      coverage: "A2 Motorway (Warsaw ➔ Świecko)",
      notes: "24/7 Autostrada Wielkopolska traffic management center.",
    },
  ];
}

/**
 * Calculates fuel variance between actual fuel logs and estimated fuel budget.
 */
export function calculateFuelVariance(
  actualLogs: FuelLog[],
  estimatedBudgetEur: number
): FuelVarianceResult {
  const totalLitersFilled = actualLogs.reduce((acc, log) => acc + log.liters, 0);
  const totalActualCostEur = actualLogs.reduce((acc, log) => acc + log.totalCostEur, 0);

  const roundedLiters = Math.round(totalLitersFilled * 100) / 100;
  const roundedActualCost = Math.round(totalActualCostEur * 100) / 100;
  const varianceEur = Math.round((roundedActualCost - estimatedBudgetEur) * 100) / 100;
  const avgPricePerLiterEur =
    roundedLiters > 0
      ? Math.round((roundedActualCost / roundedLiters) * 100) / 100
      : 0;

  return {
    totalLitersFilled: roundedLiters,
    totalActualCostEur: roundedActualCost,
    estimatedBudgetEur,
    varianceEur,
    isOverBudget: varianceEur > 0,
    avgPricePerLiterEur,
  };
}

/**
 * Updates a specific checkpoint status and returns a new list.
 */
export function updateCheckpointStatus(
  checkpoints: TransitCheckpoint[],
  checkpointId: string,
  newStatus: TransitCheckpoint["status"],
  actualArrivalTime?: string
): TransitCheckpoint[] {
  return checkpoints.map((chk) => {
    if (chk.id !== checkpointId) return chk;
    return {
      ...chk,
      status: newStatus,
      actualArrivalTime: actualArrivalTime ?? chk.actualArrivalTime,
    };
  });
}

/**
 * Calculates current progress percentage and distance covered across checkpoints.
 */
export function calculateTripProgress(checkpoints: TransitCheckpoint[]): TripProgressResult {
  const totalCheckpoints = checkpoints.length;
  const completed = checkpoints.filter((c) => c.status === "checked_in");
  const completedCount = completed.length;
  const progressPercent = totalCheckpoints > 0 ? Math.round((completedCount / totalCheckpoints) * 100) : 0;

  const maxCompletedKm = completed.reduce((max, c) => Math.max(max, c.distanceKm), 0);
  const remainingKm = Math.max(0, DEFAULT_ROUTE_TOTAL_KM - maxCompletedKm);

  const activeCheckpoint = checkpoints.find((c) => c.status === "in_progress") ||
    checkpoints.find((c) => c.status === "pending") ||
    checkpoints[checkpoints.length - 1];

  const activeDay = activeCheckpoint ? activeCheckpoint.day : 4;
  const currentStatusText = completedCount === totalCheckpoints
    ? "Arrived in Valencia 🎉"
    : `Day ${activeDay} En Route: ${activeCheckpoint?.location || "In Transit"}`;

  return {
    totalCheckpoints,
    completedCount,
    progressPercent,
    activeDay,
    totalKmCompleted: maxCompletedKm,
    remainingKm,
    currentStatusText,
  };
}

/**
 * Provides guidelines for electronic toll transponders (Fulli / Bip&Go).
 */
export function getTollTransponderGuide(): TollTransponderGuide {
  return {
    recommendedBadges: ["Fulli Nomade+ (APRR)", "Bip&Go Europe (Sanef)"],
    frenchMotorwayTip: "Use designated 30 km/h orange 't' non-stop lanes to bypass credit card queues.",
    spanishAp7Status: "AP-7 from La Jonquera to Valencia is 100% toll-free since 2021 concessions expired.",
    mountingLocation: "Behind rearview mirror in shaded windshield dotted area (RF transparent zone).",
    nonStopLaneSpeed: "30 km/h reserved Télépéage lanes.",
  };
}
