import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";

/**
 * Warsaw to Valencia Driving Route Transit & Vehicle Legalization Calculator
 * Uses the default Route Catalog distance with legacy Route A costs, tolls (PL A2, FR A36/A9, ES AP-7), and DGT Modelo 06 tax exemption rules.
 */

export interface RouteACostInput {
  fuelConsumptionLPer100Km?: number; // Default 7.5 L / 100 km
  fuelPricePerLiter?: number; // Blended EU average default €1.72
  hotelNights?: number; // Default 3 nights (Nuremberg, Valence, Girona)
  avgHotelNightCost?: number; // Default €100
  badgeFee?: number; // Default €14 (Bip&Go / Fulli Nomade)
}

export interface RouteACostResult {
  totalDistanceKm: number;
  fuelConsumptionRate: number;
  litersRequired: number;
  fuelCostEur: number;
  polishTollsEur: number;
  germanTollsEur: number;
  frenchTollsEur: number;
  spanishTollsEur: number;
  totalTollsEur: number;
  badgeFeeEur: number;
  hotelNights: number;
  hotelCostEur: number;
  totalTransitCostEur: number;
  itinerary: {
    day: number;
    segment: string;
    distanceKm: number;
    driveTimeHours: string;
    overnightCity: string;
    parkingSecurity: string;
  }[];
}

export interface Modelo06EligibilityInput {
  priorForeignResidenceMonths: number; // Must be >= 12
  vehicleOwnershipMonths: number; // Must be >= 6
  daysSinceEmpadronamiento: number; // Must be <= 60
}

export interface Modelo06EligibilityResult {
  isEligible: boolean;
  taxExemptionPercentage: number;
  officialFeeDgtTasa: number;
  estimatedTotalMatriculationCost: number;
  reasons: string[];
  requiredDocuments: string[];
}

export const PL_A2_TOLL_EUR = 32.0; // Legacy budget assumption; current sourced fees live in the Route Catalog.
export const DE_AUTOBAHN_TOLL_EUR = 0.0; // Free for cars
export const FR_MOTORWAY_TOLL_EUR = 92.0; // Legacy estimate; current French route totals remain unverified.
export const ES_AP7_TOLL_EUR = 0.0; // Free concession expired

/**
 * @deprecated Legacy shim, no longer read by the Road Trip workspace; #41.8 deletes it. Use calculateRouteCosts for route/plan costs.
 */
export function calculateRouteACosts(input: RouteACostInput = {}): RouteACostResult {
  const {
    fuelConsumptionLPer100Km = 7.5,
    fuelPricePerLiter = 1.72,
    hotelNights = 3,
    avgHotelNightCost = 100,
    badgeFee = 14,
  } = input;

  const totalDistanceKm = DEFAULT_ROUTE_TOTAL_KM;
  const litersRequired = Math.round(((totalDistanceKm / 100) * fuelConsumptionLPer100Km) * 100) / 100;
  const fuelCostEur = Math.round(litersRequired * fuelPricePerLiter * 100) / 100;

  const polishTollsEur = PL_A2_TOLL_EUR;
  const germanTollsEur = DE_AUTOBAHN_TOLL_EUR;
  const frenchTollsEur = FR_MOTORWAY_TOLL_EUR;
  const spanishTollsEur = ES_AP7_TOLL_EUR;
  const totalTollsEur = polishTollsEur + germanTollsEur + frenchTollsEur + spanishTollsEur;

  const hotelCostEur = hotelNights * avgHotelNightCost;
  const totalTransitCostEur = Math.round((fuelCostEur + totalTollsEur + badgeFee + hotelCostEur) * 100) / 100;

  const itinerary = [
    {
      day: 1,
      segment: "Warsaw ➔ Nuremberg (Germany)",
      distanceKm: 780,
      driveTimeHours: "7h 45m",
      overnightCity: "Nuremberg / Schwabach",
      parkingSecurity: "Hotel with private barrier / CCTV underground garage",
    },
    {
      day: 2,
      segment: "Nuremberg ➔ Valence (France)",
      distanceKm: 730,
      driveTimeHours: "7h 30m",
      overnightCity: "Valence / Montélimar Sud",
      parkingSecurity: "Hotel with closed perimeter gate & locked night access",
    },
    {
      day: 3,
      segment: "Valence ➔ Girona (Spain)",
      distanceKm: 620,
      driveTimeHours: "6h 15m",
      overnightCity: "Girona / Costa Brava",
      parkingSecurity: "Monitored underground hotel garage",
    },
    {
      day: 4,
      segment: "Girona ➔ Valencia (Target Property)",
      distanceKm: 450,
      driveTimeHours: "4h 30m",
      overnightCity: "Valencia Landing",
      parkingSecurity: "Target property garage / long-term secure parking",
    },
  ];

  return {
    totalDistanceKm,
    fuelConsumptionRate: fuelConsumptionLPer100Km,
    litersRequired,
    fuelCostEur,
    polishTollsEur,
    germanTollsEur,
    frenchTollsEur,
    spanishTollsEur,
    totalTollsEur,
    badgeFeeEur: badgeFee,
    hotelNights,
    hotelCostEur,
    totalTransitCostEur,
    itinerary,
  };
}

/**
 * Checks eligibility for 100% vehicle matriculation tax exemption under Spanish Law (Ley 38/1992 Art. 66.1.d).
 */
export function checkModelo06ExemptionEligibility(
  input: Modelo06EligibilityInput
): Modelo06EligibilityResult {
  const {
    priorForeignResidenceMonths,
    vehicleOwnershipMonths,
    daysSinceEmpadronamiento,
  } = input;

  const reasons: string[] = [];
  let isEligible = true;

  if (priorForeignResidenceMonths < 12) {
    isEligible = false;
    reasons.push("Must have resided outside Spain for at least 12 consecutive months prior to relocation.");
  }

  if (vehicleOwnershipMonths < 6) {
    isEligible = false;
    reasons.push("Vehicle must have been owned for at least 6 months prior to moving to Spain.");
  }

  if (daysSinceEmpadronamiento > 60) {
    isEligible = false;
    reasons.push("Application must be filed within 60 days following the date of Empadronamiento in Spain.");
  }

  const officialFeeDgtTasa = 99.77; // Official DGT Tasa 1.1 (2026)
  const itvImportFee = 120.0;
  const acrylicPlatesFee = 30.0;
  const ecoStickerFee = 5.0;
  const estimatedTotalMatriculationCost = officialFeeDgtTasa + itvImportFee + acrylicPlatesFee + ecoStickerFee;

  const requiredDocuments = [
    "Original Polish Registration Certificate (Dowód Rejestracyjny + Karta Pojazdu)",
    "Certificate of Conformity (COC) or Spanish Ficha Técnica Reducida",
    "Import ITV Inspection Sheet from Valencian ITV station",
    "Certificado de Empadronamiento in Valencia (issued < 3 months ago)",
    "Modelo 06 Tax Exemption certificate from Agencia Tributaria",
    "Modelo A601 Municipal Road Tax (IVTM) payment receipt from Ajuntament de València",
    "Valid Passport and NIE / Certificado de Registro de Ciudadano de la Unión",
  ];

  return {
    isEligible,
    taxExemptionPercentage: isEligible ? 100 : 0,
    officialFeeDgtTasa,
    estimatedTotalMatriculationCost,
    reasons,
    requiredDocuments,
  };
}
