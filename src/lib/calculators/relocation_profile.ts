import { computeSavedTrip, DEFAULT_TRIP_SETTINGS, getNextTripAnchor } from "./trip_settings";
const DEFAULT_TRIP = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
const MS_PER_DAY = 86_400_000;
/**
 * Relocation Profile & Dynamic Configuration Engine
 * Pure domain calculations for dynamic relocation parameters, countdowns,
 * household income aggregations, Warsaw rental offsets, and vehicle payload budgeting.
 */

export interface RelocationProfileData {
  id?: number;
  /** @deprecated Arrival-date mirror. Use trip anchor helpers for travel and deadline calculations. */
  moveDate: string;
  departureAt: string;
  arrivalAt: string;
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
  petsCount: number;
  petsType: string; // 'cats' | 'dogs' | 'mixed' | 'other'
  petNames?: string;
  roofBoxFitted: boolean;
  vehicleHeightWithBoxM: number | null;
  roofLoadLimitKg: number;
  roofBarsKg: number;
  roofBoxEmptyKg: number;
  roofBoxSpeedCapKmh: number;
  loadedConsumptionLPer100Km: number;
  vehicleModel: string;
  vehicleMaxPayloadKg: number;
  trunkCapacityKg: number;
  passengerWeightKg: number;

  // Multi-Partner Incomes & Regimes
  patrykMonthlyIncomePln: number;
  marlenaMonthlyIncomePln: number;
  patrykIncomeRegime: "b2b_ryczalt" | "b2b_linear" | "b2b_scale" | "flat_net";
  patrykTaxForm: "ryczalt" | "linear" | "scale";
  patrykDeductibleCostsPln: number;
  patrykZusType: "standard" | "maly_zus" | "ulga_na_start" | "custom";
  patrykIncomeCurrency: "EUR" | "PLN";
  patrykGrossIncome: number;
  patrykNetIncome: number;
  patrykRyczaltRate: number;
  patrykZusSocialPln: number;
  patrykHealthPln: number;
  patrykReserves: number;
  patrykReservesCurrency: "EUR" | "PLN";

  marlenaIncomeRegime: "b2b_ryczalt" | "b2b_linear" | "b2b_scale" | "flat_net";
  marlenaTaxForm: "ryczalt" | "linear" | "scale";
  marlenaDeductibleCostsPln: number;
  marlenaZusType: "standard" | "maly_zus" | "ulga_na_start" | "custom";
  marlenaIncomeCurrency: "EUR" | "PLN";
  marlenaGrossIncome: number;
  marlenaNetIncome: number;
  marlenaRyczaltRate: number;
  marlenaZusSocialPln: number;
  marlenaHealthPln: number;
  marlenaReserves: number;
  marlenaReservesCurrency: "EUR" | "PLN";

  jointReserves: number;
  jointReservesCurrency: "EUR" | "PLN";
  valenciaBurnAmount: number;
  valenciaBurnCurrency: "EUR" | "PLN";

  // Warsaw Rental Yield
  warsawApartmentRentPln: number;
  warsawApartmentRentCurrency: "EUR" | "PLN";
  warsawApartmentAdminFeePln: number;
  warsawApartmentAdminFeeCurrency: "EUR" | "PLN";
  warsawRyczaltTaxRate: number;

  liquidReservesEur: number;
  exchangeRateEurPln: number;
  housingWarsawGrossPln: number;
  housingWarsawCzynszPln: number;
  housingWarsawTaxRate: number;
  housingWarsawReservePln: number;
  housingExchangeRate: number;
  housingIncludeWarsawInSolvency: boolean;
  housingPatrykIncome: number;
  housingPatrykCurrency: "EUR" | "PLN";
  housingMarlenaIncome: number;
  housingMarlenaCurrency: "EUR" | "PLN";
  housingDebts: number;
  housingDebtsCurrency: "EUR" | "PLN";
  splitRatioPatrykPercent: number;
  hasCompletedOnboarding?: boolean;
  setupCoreCompleted?: boolean;
  setupLastUpdatedBy?: "Patryk" | "Marlena";
  setupLastUpdatedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_RELOCATION_PROFILE: RelocationProfileData = {
  moveDate: "2026-11-06",
  departureAt: DEFAULT_TRIP.departureAt,
  arrivalAt: DEFAULT_TRIP.arrivalAt,
  originCity: "Warsaw",
  originCountry: "Poland",
  destinationCity: "Valencia",
  destinationCountry: "Spain",
  petsCount: 2,
  petsType: "cats",
  petNames: "Mimi & Gucio",
  roofBoxFitted: true, vehicleHeightWithBoxM: null, roofLoadLimitKg: 75, roofBarsKg: 5, roofBoxEmptyKg: 15, roofBoxSpeedCapKmh: 130, loadedConsumptionLPer100Km: 8.5,
  vehicleModel: "Skoda Octavia Combi",
  vehicleMaxPayloadKg: 450,
  trunkCapacityKg: 180,
  passengerWeightKg: 160,

  patrykMonthlyIncomePln: 26000,
  marlenaMonthlyIncomePln: 12000,
  patrykIncomeRegime: "b2b_ryczalt",
  patrykTaxForm: "ryczalt",
  patrykDeductibleCostsPln: 0,
  patrykZusType: "standard",
  patrykIncomeCurrency: "PLN",
  patrykGrossIncome: 25000,
  patrykNetIncome: 4626,
  patrykRyczaltRate: 0.12,
  patrykZusSocialPln: 1600,
  patrykHealthPln: 700,
  patrykReserves: 5000,
  patrykReservesCurrency: "EUR",

  marlenaIncomeRegime: "flat_net",
  marlenaTaxForm: "ryczalt",
  marlenaDeductibleCostsPln: 0,
  marlenaZusType: "standard",
  marlenaIncomeCurrency: "EUR",
  marlenaGrossIncome: 1700,
  marlenaNetIncome: 1700,
  marlenaRyczaltRate: 0.12,
  marlenaZusSocialPln: 1600,
  marlenaHealthPln: 700,
  marlenaReserves: 5000,
  marlenaReservesCurrency: "EUR",

  jointReserves: 5000,
  jointReservesCurrency: "EUR",
  valenciaBurnAmount: 2350,
  valenciaBurnCurrency: "EUR",

  warsawApartmentRentPln: 3000,
  warsawApartmentRentCurrency: "PLN",
  warsawApartmentAdminFeePln: 800,
  warsawApartmentAdminFeeCurrency: "PLN",
  warsawRyczaltTaxRate: 0.085,

  liquidReservesEur: 15000,
  exchangeRateEurPln: 4.30,
  housingWarsawGrossPln: 3000,
  housingWarsawCzynszPln: 800,
  housingWarsawTaxRate: 0.085,
  housingWarsawReservePln: 0,
  housingExchangeRate: 4.30,
  housingIncludeWarsawInSolvency: true,
  housingPatrykIncome: 2500,
  housingPatrykCurrency: "EUR",
  housingMarlenaIncome: 1700,
  housingMarlenaCurrency: "EUR",
  housingDebts: 0,
  housingDebtsCurrency: "EUR",
  splitRatioPatrykPercent: 50.0,
  hasCompletedOnboarding: false,
  setupCoreCompleted: false,
};

export interface ProfileDerivedMetrics {
  daysRemaining: number;
  isMovingDay: boolean;
  isPostArrival: boolean;
  daysSinceArrival: number;
  countdownDisplay: string;
  patrykIncomeEur: number;
  marlenaIncomeEur: number;
  totalBaseIncomePln: number;
  totalBaseIncomeEur: number;
  warsawTaxPln: number;
  warsawNetSurplusPln: number;
  warsawNetSurplusEur: number;
  totalEffectiveIncomeEur: number;
  maxRecommendedRent30Eur: number;
  maxRecommendedRent35Eur: number;
  totalAllocatedPayloadKg: number;
  payloadHeadroomKg: number;
  payloadExcessKg: number;
  payloadUtilizationPercent: number;
  isPayloadOverloaded: boolean;
}

export function calculateProfileDerivedMetrics(
  profile: RelocationProfileData,
  referenceDate?: Date
): ProfileDerivedMetrics {
  const refDate = referenceDate || new Date("2026-10-15T00:00:00Z");
  const moveDate = new Date(getNextTripAnchor(profile, refDate));

  const utcRef = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());
  const utcMove = Date.UTC(moveDate.getUTCFullYear(), moveDate.getUTCMonth(), moveDate.getUTCDate());

  const diffTime = utcMove - utcRef;
  const daysRemaining = Math.round(diffTime / MS_PER_DAY);
  const isMovingDay = daysRemaining === 0;
  const isPostArrival = daysRemaining < 0;
  const daysSinceArrival = isPostArrival ? Math.abs(daysRemaining) : 0;

  let countdownDisplay = `T-${daysRemaining} Days`;
  if (isMovingDay) {
    countdownDisplay = "T-0 Moving Day!";
  } else if (isPostArrival) {
    countdownDisplay = `T+${daysSinceArrival} Days (Arrived)`;
  }

  const rate = profile.exchangeRateEurPln > 0 ? profile.exchangeRateEurPln : 4.30;
  const patrykPln = Math.max(0, profile.patrykMonthlyIncomePln || 0);
  const marlenaPln = Math.max(0, profile.marlenaMonthlyIncomePln || 0);
  const totalBaseIncomePln = patrykPln + marlenaPln;

  const patrykIncomeEur = totalBaseIncomePln > 0 ? Math.round((patrykPln / rate) * 100) / 100 : 0;
  const marlenaIncomeEur = totalBaseIncomePln > 0 ? Math.round((marlenaPln / rate) * 100) / 100 : 0;
  const totalBaseIncomeEur = totalBaseIncomePln > 0 ? Math.round((totalBaseIncomePln / rate) * 100) / 100 : 0;

  const rentPln = Math.max(0, profile.warsawApartmentRentPln || 0);
  const czynszPln = Math.max(0, profile.warsawApartmentAdminFeePln || 0);
  const taxRate = profile.warsawRyczaltTaxRate ?? 0.085;
  const warsawTaxPln = Math.round(rentPln * taxRate * 100) / 100;
  const warsawNetSurplusPln = Math.max(0, Math.round((rentPln - czynszPln - warsawTaxPln) * 100) / 100);
  const warsawNetSurplusEur = warsawNetSurplusPln > 0 ? Math.round((warsawNetSurplusPln / rate) * 100) / 100 : 0;

  const totalEffectiveIncomeEur = Math.round((totalBaseIncomeEur + warsawNetSurplusEur) * 100) / 100;
  const maxRecommendedRent30Eur = Math.round(totalEffectiveIncomeEur * 0.30 * 100) / 100;
  const maxRecommendedRent35Eur = Math.round(totalEffectiveIncomeEur * 0.35 * 100) / 100;

  const trunkCap = Math.max(0, profile.trunkCapacityKg || 0);
  const passWeight = Math.max(0, profile.passengerWeightKg || 0);
  const maxPayload = Math.max(0, profile.vehicleMaxPayloadKg || 0);
  const totalAllocatedPayloadKg = trunkCap + passWeight;

  const isPayloadOverloaded = totalAllocatedPayloadKg > maxPayload;
  const payloadHeadroomKg = isPayloadOverloaded ? 0 : maxPayload - totalAllocatedPayloadKg;
  const payloadExcessKg = isPayloadOverloaded ? totalAllocatedPayloadKg - maxPayload : 0;
  const payloadUtilizationPercent = maxPayload > 0
    ? Math.round((totalAllocatedPayloadKg / maxPayload) * 1000) / 10
    : 100;

  return {
    daysRemaining,
    isMovingDay,
    isPostArrival,
    daysSinceArrival,
    countdownDisplay,
    patrykIncomeEur,
    marlenaIncomeEur,
    totalBaseIncomePln,
    totalBaseIncomeEur,
    warsawTaxPln,
    warsawNetSurplusPln,
    warsawNetSurplusEur,
    totalEffectiveIncomeEur,
    maxRecommendedRent30Eur,
    maxRecommendedRent35Eur,
    totalAllocatedPayloadKg,
    payloadHeadroomKg,
    payloadExcessKg,
    payloadUtilizationPercent,
    isPayloadOverloaded,
  };
}

export function validateRelocationProfileInput(input: Partial<RelocationProfileData>): {
  isValid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!input.moveDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.moveDate)) {
    errors.moveDate = "Valid move date is required (YYYY-MM-DD)";
  }

  if (!input.originCity || input.originCity.trim().length === 0) {
    errors.originCity = "Origin city is required";
  }

  if (!input.destinationCity || input.destinationCity.trim().length === 0) {
    errors.destinationCity = "Destination city is required";
  }

  if (input.petsCount !== undefined && (input.petsCount < 0 || !Number.isInteger(input.petsCount))) {
    errors.petsCount = "Pets count must be a non-negative whole number";
  }

  if (input.vehicleMaxPayloadKg !== undefined && input.vehicleMaxPayloadKg <= 0) {
    errors.vehicleMaxPayloadKg = "Vehicle maximum payload must be greater than 0 kg";
  }

  if (input.roofBarsKg !== undefined && input.roofBarsKg < 0) {
    errors.roofBarsKg = "Roof bars weight cannot be negative";
  }

  if (input.roofBoxEmptyKg !== undefined && input.roofBoxEmptyKg < 0) {
    errors.roofBoxEmptyKg = "Empty roof box weight cannot be negative";
  }

  if (input.patrykMonthlyIncomePln !== undefined && input.patrykMonthlyIncomePln < 0) {
    errors.patrykMonthlyIncomePln = "Patryk monthly income cannot be negative";
  }

  if (input.marlenaMonthlyIncomePln !== undefined && input.marlenaMonthlyIncomePln < 0) {
    errors.marlenaMonthlyIncomePln = "Marlena monthly income cannot be negative";
  }

  if (input.patrykDeductibleCostsPln !== undefined && input.patrykDeductibleCostsPln < 0) {
    errors.patrykDeductibleCostsPln = "Patryk deductible costs cannot be negative";
  }

  if (input.marlenaDeductibleCostsPln !== undefined && input.marlenaDeductibleCostsPln < 0) {
    errors.marlenaDeductibleCostsPln = "Marlena deductible costs cannot be negative";
  }

  if (input.warsawApartmentRentPln !== undefined && input.warsawApartmentRentPln < 0) {
    errors.warsawApartmentRentPln = "Warsaw apartment rent cannot be negative";
  }

  if (input.warsawApartmentAdminFeePln !== undefined && input.warsawApartmentAdminFeePln < 0) {
    errors.warsawApartmentAdminFeePln = "Warsaw apartment czynsz cannot be negative";
  }

  if (input.liquidReservesEur !== undefined && input.liquidReservesEur < 0) {
    errors.liquidReservesEur = "Liquid reserves cannot be negative";
  }

  if (input.splitRatioPatrykPercent !== undefined && (input.splitRatioPatrykPercent < 0 || input.splitRatioPatrykPercent > 100)) {
    errors.splitRatioPatrykPercent = "Split ratio must be between 0% and 100%";
  }

  if (input.exchangeRateEurPln !== undefined && input.exchangeRateEurPln <= 0) {
    errors.exchangeRateEurPln = "Exchange rate must be positive (e.g., 4.30)";
  }

  if (
    input.vehicleMaxPayloadKg !== undefined &&
    input.passengerWeightKg !== undefined &&
    input.passengerWeightKg >= input.vehicleMaxPayloadKg
  ) {
    errors.passengerWeightKg = "Passenger allowance cannot exceed vehicle max payload";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatRelocationDate(
  dateStr: string,
  locale: "en" | "pl" = "en"
): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(locale === "pl" ? "pl-PL" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function normalizeTripAnchors(raw: Partial<RelocationProfileData>) {
  return { departureAt: raw.departureAt || DEFAULT_TRIP.departureAt, arrivalAt: raw.arrivalAt || DEFAULT_TRIP.arrivalAt };
}

function normalizeRoofBoxEquipment(raw: Partial<RelocationProfileData>) {
  return {
    roofBoxFitted: raw.roofBoxFitted ?? true,
    vehicleHeightWithBoxM: raw.vehicleHeightWithBoxM ?? null,
    roofLoadLimitKg: raw.roofLoadLimitKg ?? 75,
    roofBarsKg: raw.roofBarsKg ?? 5,
    roofBoxEmptyKg: raw.roofBoxEmptyKg ?? 15,
    roofBoxSpeedCapKmh: raw.roofBoxSpeedCapKmh ?? 130,
    loadedConsumptionLPer100Km: raw.loadedConsumptionLPer100Km ?? 8.5,
  };
}

export function normalizeRelocationProfile(raw?: Partial<RelocationProfileData> | Record<string, any> | null): RelocationProfileData {
  if (!raw) return { ...DEFAULT_RELOCATION_PROFILE };
  return {
    id: raw.id ?? undefined,
    moveDate: raw.moveDate || DEFAULT_RELOCATION_PROFILE.moveDate,
    ...normalizeTripAnchors(raw),
    originCity: raw.originCity || DEFAULT_RELOCATION_PROFILE.originCity,
    originCountry: raw.originCountry || DEFAULT_RELOCATION_PROFILE.originCountry,
    destinationCity: raw.destinationCity || DEFAULT_RELOCATION_PROFILE.destinationCity,
    destinationCountry: raw.destinationCountry || DEFAULT_RELOCATION_PROFILE.destinationCountry,
    petsCount: typeof raw.petsCount === "number" ? raw.petsCount : DEFAULT_RELOCATION_PROFILE.petsCount,
    petsType: raw.petsType || DEFAULT_RELOCATION_PROFILE.petsType,
    petNames: raw.petNames || DEFAULT_RELOCATION_PROFILE.petNames,
    ...normalizeRoofBoxEquipment(raw),
    vehicleModel: raw.vehicleModel || DEFAULT_RELOCATION_PROFILE.vehicleModel,
    vehicleMaxPayloadKg: typeof raw.vehicleMaxPayloadKg === "number" ? raw.vehicleMaxPayloadKg : DEFAULT_RELOCATION_PROFILE.vehicleMaxPayloadKg,
    trunkCapacityKg: typeof raw.trunkCapacityKg === "number" ? raw.trunkCapacityKg : DEFAULT_RELOCATION_PROFILE.trunkCapacityKg,
    passengerWeightKg: typeof raw.passengerWeightKg === "number" ? raw.passengerWeightKg : DEFAULT_RELOCATION_PROFILE.passengerWeightKg,

    patrykMonthlyIncomePln: typeof raw.patrykMonthlyIncomePln === "number" ? raw.patrykMonthlyIncomePln : DEFAULT_RELOCATION_PROFILE.patrykMonthlyIncomePln,
    marlenaMonthlyIncomePln: typeof raw.marlenaMonthlyIncomePln === "number" ? raw.marlenaMonthlyIncomePln : DEFAULT_RELOCATION_PROFILE.marlenaMonthlyIncomePln,
    patrykIncomeRegime: raw.patrykIncomeRegime === "flat_net" || raw.patrykIncomeRegime === "b2b_linear" || raw.patrykIncomeRegime === "b2b_scale" ? raw.patrykIncomeRegime : "b2b_ryczalt",
    patrykTaxForm: raw.patrykTaxForm === "linear" || raw.patrykTaxForm === "scale" ? raw.patrykTaxForm : "ryczalt",
    patrykDeductibleCostsPln: typeof raw.patrykDeductibleCostsPln === "number" ? Math.max(0, raw.patrykDeductibleCostsPln) : DEFAULT_RELOCATION_PROFILE.patrykDeductibleCostsPln,
    patrykZusType: raw.patrykZusType === "maly_zus" || raw.patrykZusType === "ulga_na_start" || raw.patrykZusType === "custom" ? raw.patrykZusType : "standard",
    patrykIncomeCurrency: raw.patrykIncomeCurrency === "EUR" ? "EUR" : "PLN",
    patrykGrossIncome: typeof raw.patrykGrossIncome === "number" ? raw.patrykGrossIncome : DEFAULT_RELOCATION_PROFILE.patrykGrossIncome,
    patrykNetIncome: typeof raw.patrykNetIncome === "number" ? raw.patrykNetIncome : DEFAULT_RELOCATION_PROFILE.patrykNetIncome,
    patrykRyczaltRate: typeof raw.patrykRyczaltRate === "number" ? raw.patrykRyczaltRate : DEFAULT_RELOCATION_PROFILE.patrykRyczaltRate,
    patrykZusSocialPln: typeof raw.patrykZusSocialPln === "number" ? raw.patrykZusSocialPln : DEFAULT_RELOCATION_PROFILE.patrykZusSocialPln,
    patrykHealthPln: typeof raw.patrykHealthPln === "number" ? raw.patrykHealthPln : DEFAULT_RELOCATION_PROFILE.patrykHealthPln,
    patrykReserves: typeof raw.patrykReserves === "number" ? raw.patrykReserves : DEFAULT_RELOCATION_PROFILE.patrykReserves,
    patrykReservesCurrency: raw.patrykReservesCurrency === "PLN" ? "PLN" : "EUR",

    marlenaIncomeRegime: raw.marlenaIncomeRegime === "b2b_ryczalt" || raw.marlenaIncomeRegime === "b2b_linear" || raw.marlenaIncomeRegime === "b2b_scale" ? raw.marlenaIncomeRegime : "flat_net",
    marlenaTaxForm: raw.marlenaTaxForm === "linear" || raw.marlenaTaxForm === "scale" ? raw.marlenaTaxForm : "ryczalt",
    marlenaDeductibleCostsPln: typeof raw.marlenaDeductibleCostsPln === "number" ? Math.max(0, raw.marlenaDeductibleCostsPln) : DEFAULT_RELOCATION_PROFILE.marlenaDeductibleCostsPln,
    marlenaZusType: raw.marlenaZusType === "maly_zus" || raw.marlenaZusType === "ulga_na_start" || raw.marlenaZusType === "custom" ? raw.marlenaZusType : "standard",
    marlenaIncomeCurrency: raw.marlenaIncomeCurrency === "PLN" ? "PLN" : "EUR",
    marlenaGrossIncome: typeof raw.marlenaGrossIncome === "number" ? raw.marlenaGrossIncome : DEFAULT_RELOCATION_PROFILE.marlenaGrossIncome,
    marlenaNetIncome: typeof raw.marlenaNetIncome === "number" ? raw.marlenaNetIncome : DEFAULT_RELOCATION_PROFILE.marlenaNetIncome,
    marlenaRyczaltRate: typeof raw.marlenaRyczaltRate === "number" ? raw.marlenaRyczaltRate : DEFAULT_RELOCATION_PROFILE.marlenaRyczaltRate,
    marlenaZusSocialPln: typeof raw.marlenaZusSocialPln === "number" ? raw.marlenaZusSocialPln : DEFAULT_RELOCATION_PROFILE.marlenaZusSocialPln,
    marlenaHealthPln: typeof raw.marlenaHealthPln === "number" ? raw.marlenaHealthPln : DEFAULT_RELOCATION_PROFILE.marlenaHealthPln,
    marlenaReserves: typeof raw.marlenaReserves === "number" ? raw.marlenaReserves : DEFAULT_RELOCATION_PROFILE.marlenaReserves,
    marlenaReservesCurrency: raw.marlenaReservesCurrency === "PLN" ? "PLN" : "EUR",

    jointReserves: typeof raw.jointReserves === "number" ? raw.jointReserves : DEFAULT_RELOCATION_PROFILE.jointReserves,
    jointReservesCurrency: raw.jointReservesCurrency === "PLN" ? "PLN" : "EUR",
    valenciaBurnAmount: typeof raw.valenciaBurnAmount === "number" ? raw.valenciaBurnAmount : DEFAULT_RELOCATION_PROFILE.valenciaBurnAmount,
    valenciaBurnCurrency: raw.valenciaBurnCurrency === "PLN" ? "PLN" : "EUR",

    warsawApartmentRentPln: typeof raw.warsawApartmentRentPln === "number" ? raw.warsawApartmentRentPln : DEFAULT_RELOCATION_PROFILE.warsawApartmentRentPln,
    warsawApartmentRentCurrency: raw.warsawApartmentRentCurrency === "EUR" ? "EUR" : "PLN",
    warsawApartmentAdminFeePln: typeof raw.warsawApartmentAdminFeePln === "number" ? raw.warsawApartmentAdminFeePln : DEFAULT_RELOCATION_PROFILE.warsawApartmentAdminFeePln,
    warsawApartmentAdminFeeCurrency: raw.warsawApartmentAdminFeeCurrency === "EUR" ? "EUR" : "PLN",
    warsawRyczaltTaxRate: typeof raw.warsawRyczaltTaxRate === "number" ? raw.warsawRyczaltTaxRate : DEFAULT_RELOCATION_PROFILE.warsawRyczaltTaxRate,

    liquidReservesEur: typeof raw.liquidReservesEur === "number" ? raw.liquidReservesEur : DEFAULT_RELOCATION_PROFILE.liquidReservesEur,
    exchangeRateEurPln: typeof raw.exchangeRateEurPln === "number" ? raw.exchangeRateEurPln : DEFAULT_RELOCATION_PROFILE.exchangeRateEurPln,
    housingWarsawGrossPln: typeof raw.housingWarsawGrossPln === "number" ? raw.housingWarsawGrossPln : DEFAULT_RELOCATION_PROFILE.housingWarsawGrossPln,
    housingWarsawCzynszPln: typeof raw.housingWarsawCzynszPln === "number" ? raw.housingWarsawCzynszPln : DEFAULT_RELOCATION_PROFILE.housingWarsawCzynszPln,
    housingWarsawTaxRate: typeof raw.housingWarsawTaxRate === "number" ? raw.housingWarsawTaxRate : DEFAULT_RELOCATION_PROFILE.housingWarsawTaxRate,
    housingWarsawReservePln: typeof raw.housingWarsawReservePln === "number" ? raw.housingWarsawReservePln : DEFAULT_RELOCATION_PROFILE.housingWarsawReservePln,
    housingExchangeRate: typeof raw.housingExchangeRate === "number" ? raw.housingExchangeRate : DEFAULT_RELOCATION_PROFILE.housingExchangeRate,
    housingIncludeWarsawInSolvency: raw.housingIncludeWarsawInSolvency ?? DEFAULT_RELOCATION_PROFILE.housingIncludeWarsawInSolvency,
    housingPatrykIncome: typeof raw.housingPatrykIncome === "number" ? raw.housingPatrykIncome : DEFAULT_RELOCATION_PROFILE.housingPatrykIncome,
    housingPatrykCurrency: raw.housingPatrykCurrency === "PLN" ? "PLN" : "EUR",
    housingMarlenaIncome: typeof raw.housingMarlenaIncome === "number" ? raw.housingMarlenaIncome : DEFAULT_RELOCATION_PROFILE.housingMarlenaIncome,
    housingMarlenaCurrency: raw.housingMarlenaCurrency === "PLN" ? "PLN" : "EUR",
    housingDebts: typeof raw.housingDebts === "number" ? raw.housingDebts : DEFAULT_RELOCATION_PROFILE.housingDebts,
    housingDebtsCurrency: raw.housingDebtsCurrency === "PLN" ? "PLN" : "EUR",
    splitRatioPatrykPercent: typeof raw.splitRatioPatrykPercent === "number" ? raw.splitRatioPatrykPercent : DEFAULT_RELOCATION_PROFILE.splitRatioPatrykPercent,
    hasCompletedOnboarding: raw.hasCompletedOnboarding ?? DEFAULT_RELOCATION_PROFILE.hasCompletedOnboarding,
    setupCoreCompleted: raw.setupCoreCompleted ?? false,
    setupLastUpdatedBy: raw.setupLastUpdatedBy === "Patryk" || raw.setupLastUpdatedBy === "Marlena" ? raw.setupLastUpdatedBy : undefined,
    setupLastUpdatedAt: raw.setupLastUpdatedAt ?? undefined,
    createdAt: raw.createdAt ?? undefined,
    updatedAt: raw.updatedAt ?? undefined,
  };
}
