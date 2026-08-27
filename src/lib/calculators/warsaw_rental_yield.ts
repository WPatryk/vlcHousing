/**
 * Warsaw Rental Yield & Spanish Housing Offset Calculator
 * Models Polish private rental tax (Ryczałt 8.5%), Czynsz deductions, net EUR cashflow,
 * and Spanish rent offsets / Seguro de Impago 35% DTI solvency expansion.
 */

export const DEFAULT_RYCZALT_TAX_RATE = 0.085;
export const DEFAULT_EXCHANGE_RATE = 4.30;

export interface WarsawRentalYieldInput {
  grossRentPln: number;
  czynszAdminFeePln: number;
  ryczaltTaxRate?: number; // Default 0.085 (8.5% Polish najem prywatny)
  maintenanceReservePln?: number; // Default 0 PLN
  exchangeRate?: number; // Default 4.30
}

export interface WarsawRentalYieldResult {
  grossRentPln: number;
  czynszAdminFeePln: number;
  maintenanceReservePln: number;
  ryczaltTaxRate: number;
  taxPln: number;
  netMonthlySurplusPln: number;
  netMonthlySurplusEur: number;
  annualNetSurplusPln: number;
  annualNetSurplusEur: number;
  exchangeRateUsed: number;
}

export interface EffectiveSpanishRentResult {
  spanishRentEur: number;
  spanishRentPln: number;
  netWarsawYieldEur: number;
  effectiveOutOfPocketRentEur: number;
  effectiveOutOfPocketRentPln: number;
  savingsPercentage: number;
  annualNetSavingsEur: number;
  annualNetSavingsPln: number;
  exchangeRateUsed: number;
}

export interface CombinedSolvencyInput {
  monthlyRentEur: number;
  baseNetIncomeEur: number;
  warsawRentalYieldEur?: number;
  includeWarsawYield?: boolean; // Default true
  existingMonthlyDebtsEur?: number; // Default 0
  dtiThreshold?: number; // Default 0.35 (35%)
}

export interface CombinedSolvencyResult {
  monthlyRentEur: number;
  baseNetIncomeEur: number;
  warsawRentalYieldEur: number;
  includeWarsawYield: boolean;
  combinedIncomeEur: number;
  effectiveIncomeEur: number;
  existingMonthlyDebtsEur: number;
  dtiRatio: number;
  dtiPercentage: number;
  isSolvent: boolean;
  maxAllowedRentEur: number;
  minRequiredIncomeEur: number;
  solvencyMarginEur: number;
  riskRating: "Low" | "Moderate" | "High (Insolvent)";
}

/**
 * Calculates net surplus from renting the Warsaw apartment under Polish private rental rules (Ryczałt 8.5%).
 */
export function calculateWarsawRentalYield(input: WarsawRentalYieldInput): WarsawRentalYieldResult {
  const {
    grossRentPln,
    czynszAdminFeePln,
    ryczaltTaxRate = DEFAULT_RYCZALT_TAX_RATE,
    maintenanceReservePln = 0,
    exchangeRate = DEFAULT_EXCHANGE_RATE,
  } = input;

  // Tax is calculated on gross rental revenue (Ryczałt)
  const taxPln = Math.round(grossRentPln * ryczaltTaxRate * 100) / 100;
  const netMonthlySurplusPln =
    Math.round((grossRentPln - czynszAdminFeePln - taxPln - maintenanceReservePln) * 100) / 100;
  const netMonthlySurplusEur =
    exchangeRate > 0 ? Math.round((netMonthlySurplusPln / exchangeRate) * 100) / 100 : 0;
  const annualNetSurplusPln = Math.round(netMonthlySurplusPln * 12 * 100) / 100;
  const annualNetSurplusEur = Math.round(netMonthlySurplusEur * 12 * 100) / 100;

  return {
    grossRentPln,
    czynszAdminFeePln,
    maintenanceReservePln,
    ryczaltTaxRate,
    taxPln,
    netMonthlySurplusPln,
    netMonthlySurplusEur,
    annualNetSurplusPln,
    annualNetSurplusEur,
    exchangeRateUsed: exchangeRate,
  };
}

/**
 * Computes effective out-of-pocket rent for a Valencia property after applying Warsaw net rental yield,
 * with both EUR and PLN conversions.
 */
export function calculateEffectiveSpanishRent(
  spanishRentEur: number,
  netWarsawYieldEur: number,
  exchangeRate: number = DEFAULT_EXCHANGE_RATE
): EffectiveSpanishRentResult {
  const clampedYield = Math.max(0, netWarsawYieldEur);
  const effectiveOutOfPocketRentEur =
    Math.max(0, Math.round((spanishRentEur - clampedYield) * 100) / 100);
  const effectiveOutOfPocketRentPln =
    Math.round(effectiveOutOfPocketRentEur * exchangeRate * 100) / 100;
  const spanishRentPln = Math.round(spanishRentEur * exchangeRate * 100) / 100;
  const savingsPercentage =
    spanishRentEur > 0
      ? Math.min(100, Math.round(((spanishRentEur - effectiveOutOfPocketRentEur) / spanishRentEur) * 1000) / 10)
      : 0;
  const annualNetSavingsEur =
    Math.round((spanishRentEur - effectiveOutOfPocketRentEur) * 12 * 100) / 100;
  const annualNetSavingsPln =
    Math.round(annualNetSavingsEur * exchangeRate * 100) / 100;

  return {
    spanishRentEur,
    spanishRentPln,
    netWarsawYieldEur,
    effectiveOutOfPocketRentEur,
    effectiveOutOfPocketRentPln,
    savingsPercentage,
    annualNetSavingsEur,
    annualNetSavingsPln,
    exchangeRateUsed: exchangeRate,
  };
}

/**
 * Evaluates tenant solvency under Spanish Seguro de Impago 35% DTI rules,
 * comparing standalone B2B earnings vs combined earnings with Warsaw rental yield.
 */
export function calculateCombinedSolvencyWithRentalIncome(
  input: CombinedSolvencyInput
): CombinedSolvencyResult {
  const {
    monthlyRentEur,
    baseNetIncomeEur,
    warsawRentalYieldEur = 0,
    includeWarsawYield = true,
    existingMonthlyDebtsEur = 0,
    dtiThreshold = 0.35,
  } = input;

  const activeYield = includeWarsawYield ? Math.max(0, warsawRentalYieldEur) : 0;
  const combinedIncomeEur = Math.round((baseNetIncomeEur + activeYield) * 100) / 100;
  const effectiveIncomeEur =
    Math.max(0, Math.round((combinedIncomeEur - existingMonthlyDebtsEur) * 100) / 100);

  const dtiRatio = effectiveIncomeEur > 0 ? monthlyRentEur / effectiveIncomeEur : 1.0;
  const dtiPercentage = Math.round(dtiRatio * 1000) / 10;
  const isSolvent = dtiRatio <= dtiThreshold;

  const maxAllowedRentEur = Math.round(effectiveIncomeEur * dtiThreshold * 100) / 100;
  const minRequiredIncomeEur =
    dtiThreshold > 0 ? Math.round((monthlyRentEur / dtiThreshold) * 100) / 100 : 0;
  const solvencyMarginEur = Math.round((maxAllowedRentEur - monthlyRentEur) * 100) / 100;

  let riskRating: "Low" | "Moderate" | "High (Insolvent)" = "Low";
  if (dtiRatio > dtiThreshold) {
    riskRating = "High (Insolvent)";
  } else if (dtiRatio > 0.30) {
    riskRating = "Moderate";
  }

  return {
    monthlyRentEur,
    baseNetIncomeEur,
    warsawRentalYieldEur,
    includeWarsawYield,
    combinedIncomeEur,
    effectiveIncomeEur,
    existingMonthlyDebtsEur,
    dtiRatio,
    dtiPercentage,
    isSolvent,
    maxAllowedRentEur,
    minRequiredIncomeEur,
    solvencyMarginEur,
    riskRating,
  };
}

export interface HouseholdIncomeInput {
  patrykIncome: number;
  patrykCurrency: "EUR" | "PLN";
  marlenaIncome: number;
  marlenaCurrency: "EUR" | "PLN";
  debtsAmount?: number;
  debtsCurrency?: "EUR" | "PLN";
  exchangeRate?: number;
}

export interface HouseholdIncomeResult {
  patrykIncomeEur: number;
  patrykIncomePln: number;
  marlenaIncomeEur: number;
  marlenaIncomePln: number;
  totalHouseholdIncomeEur: number;
  totalHouseholdIncomePln: number;
  debtsEur: number;
  debtsPln: number;
  effectiveDisposableIncomeEur: number;
  effectiveDisposableIncomePln: number;
  exchangeRateUsed: number;
}

/**
 * Aggregates multi-partner net monthly income with independent EUR / PLN currency selections.
 */
export function calculateHouseholdIncome(
  input: HouseholdIncomeInput
): HouseholdIncomeResult {
  const rate = input.exchangeRate && input.exchangeRate > 0 ? input.exchangeRate : DEFAULT_EXCHANGE_RATE;

  const patrykIncomeEur =
    input.patrykCurrency === "EUR"
      ? Math.round(input.patrykIncome * 100) / 100
      : Math.round((input.patrykIncome / rate) * 100) / 100;
  const patrykIncomePln =
    input.patrykCurrency === "PLN"
      ? Math.round(input.patrykIncome * 100) / 100
      : Math.round(input.patrykIncome * rate * 100) / 100;

  const marlenaIncomeEur =
    input.marlenaCurrency === "EUR"
      ? Math.round(input.marlenaIncome * 100) / 100
      : Math.round((input.marlenaIncome / rate) * 100) / 100;
  const marlenaIncomePln =
    input.marlenaCurrency === "PLN"
      ? Math.round(input.marlenaIncome * 100) / 100
      : Math.round(input.marlenaIncome * rate * 100) / 100;

  const debtsAmount = input.debtsAmount || 0;
  const debtsCurrency = input.debtsCurrency || "EUR";
  const debtsEur =
    debtsCurrency === "EUR"
      ? Math.round(debtsAmount * 100) / 100
      : Math.round((debtsAmount / rate) * 100) / 100;
  const debtsPln =
    debtsCurrency === "PLN"
      ? Math.round(debtsAmount * 100) / 100
      : Math.round(debtsAmount * rate * 100) / 100;

  const totalHouseholdIncomeEur =
    Math.round((patrykIncomeEur + marlenaIncomeEur) * 100) / 100;
  const totalHouseholdIncomePln =
    Math.round((patrykIncomePln + marlenaIncomePln) * 100) / 100;

  const effectiveDisposableIncomeEur =
    Math.max(0, Math.round((totalHouseholdIncomeEur - debtsEur) * 100) / 100);
  const effectiveDisposableIncomePln =
    Math.max(0, Math.round((totalHouseholdIncomePln - debtsPln) * 100) / 100);

  return {
    patrykIncomeEur,
    patrykIncomePln,
    marlenaIncomeEur,
    marlenaIncomePln,
    totalHouseholdIncomeEur,
    totalHouseholdIncomePln,
    debtsEur,
    debtsPln,
    effectiveDisposableIncomeEur,
    effectiveDisposableIncomePln,
    exchangeRateUsed: rate,
  };
}
