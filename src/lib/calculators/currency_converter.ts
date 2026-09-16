/**
 * PLN ➔ EUR Dual-Currency Financial Simulator & Multi-Partner Household Budget Engine
 * Converts Polish earnings, simulates Polish tax/ZUS deductions, models Spanish living runway,
 * and aggregates Patryk + Marlena household contributions and liquid reserves.
 */

export const DEFAULT_EUR_PLN_RATE = 4.30;

export type IncomeRegime = "b2b_ryczalt" | "flat_net";

export interface PolishB2BInput {
  grossMonthlyPln: number;
  ryczaltTaxRate?: number; // Default 0.12 (12% for IT software activities)
  zusSocialPln?: number; // Default 1600 PLN (standard full ZUS social)
  healthContributionPln?: number; // Default 700 PLN (standard Tier 2/3 ryczałt health contribution)
  exchangeRate?: number; // Default 4.30
}

export interface PolishB2BResult {
  grossMonthlyPln: number;
  zusSocialPln: number;
  healthContributionPln: number;
  taxableBasePln: number;
  incomeTaxPln: number;
  totalDeductionsPln: number;
  netMonthlyPln: number;
  netMonthlyEur: number;
  effectiveTaxRatePercentage: number;
  exchangeRateUsed: number;
}

export type PartnerIncomeConfig =
  | {
      partner: "Patryk" | "Marlena";
      regime: "b2b_ryczalt";
      currency: "EUR" | "PLN";
      grossAmount: number;
      ryczaltTaxRate?: number; // Default 0.12
      zusSocialPln?: number; // Default 1600
      healthContributionPln?: number; // Default 700
    }
  | {
      partner: "Patryk" | "Marlena";
      regime: "flat_net";
      currency: "EUR" | "PLN";
      netAmount: number;
    };

export interface PartnerEarningsResult {
  partner: "Patryk" | "Marlena";
  regime: IncomeRegime;
  currencyOriginal: "EUR" | "PLN";
  grossMonthlyPln: number;
  grossMonthlyEur: number;
  netMonthlyPln: number;
  netMonthlyEur: number;
  incomeTaxPln: number;
  zusSocialPln: number;
  healthContributionPln: number;
  totalDeductionsPln: number;
  effectiveTaxRatePercentage: number;
  exchangeRateUsed: number;
}

export interface WarsawRentalInput {
  grossRent: number;
  grossRentCurrency?: "EUR" | "PLN";
  czynszAdminFee: number;
  czynszAdminFeeCurrency?: "EUR" | "PLN";
  ryczaltTaxRate?: number; // Default 0.085 (8.5%)
  maintenanceReservePln?: number;
  includeInSolvency?: boolean; // Default true
}

export interface HouseholdBudgetInput {
  patryk: PartnerIncomeConfig;
  marlena: PartnerIncomeConfig;
  warsawRental?: WarsawRentalInput;
  valenciaMonthlyBurnAmount?: number; // Default 2350
  valenciaMonthlyBurnCurrency?: "EUR" | "PLN"; // Default EUR
  patrykReservesAmount?: number; // Default 5000
  patrykReservesCurrency?: "EUR" | "PLN"; // Default EUR
  marlenaReservesAmount?: number; // Default 5000
  marlenaReservesCurrency?: "EUR" | "PLN"; // Default EUR
  jointReservesAmount?: number; // Default 5000
  jointReservesCurrency?: "EUR" | "PLN"; // Default EUR
  benchmarkRentEur?: number; // Default 1200
  exchangeRate?: number; // Default 4.30
}

export interface HouseholdBudgetResult {
  patrykEarnings: PartnerEarningsResult;
  marlenaEarnings: PartnerEarningsResult;
  warsawYield: {
    grossRentPln: number;
    czynszAdminFeePln: number;
    taxPln: number;
    netMonthlySurplusPln: number;
    netMonthlySurplusEur: number;
    effectiveTaxRatePercentage: number;
    isIncludedInSolvency: boolean;
  };
  combinedNetMonthlyEur: number;
  combinedNetMonthlyPln: number;
  valenciaMonthlyBurnEur: number;
  valenciaMonthlyBurnPln: number;
  netMonthlySurplusEur: number;
  netMonthlySurplusPln: number;
  isCashflowPositive: boolean;
  patrykContributionPercent: number;
  marlenaContributionPercent: number;
  patrykReservesEur: number;
  marlenaReservesEur: number;
  jointReservesEur: number;
  totalLiquidReservesEur: number;
  totalLiquidReservesPln: number;
  monthsOfRunwayCoverage: number;
  benchmarkRentEur: number;
  maxAffordableRent35Eur: number;
  maxAffordableRent30Eur: number;
  solvencyDtiPercent: number;
  isSolvencyApproved: boolean;
  solvencySafetyMarginEur: number;
  exchangeRateUsed: number;
}

export interface DualCurrencyRunwayInput {
  totalRunwayEur: number;
  netMonthlyIncomeEur: number;
  valenciaMonthlyBurnEur: number;
  exchangeRate?: number;
}

export interface DualCurrencyRunwayResult {
  totalRunwayEur: number;
  totalRunwayPln: number;
  netMonthlyIncomeEur: number;
  netMonthlyIncomePln: number;
  valenciaMonthlyBurnEur: number;
  valenciaMonthlyBurnPln: number;
  monthlySavingsEur: number;
  monthlySavingsPln: number;
  isCashflowPositive: boolean;
  monthsOfRunwayCoverage: number;
}

export interface RequiredPlnForRentInput {
  targetRentEur: number;
  dtiThreshold?: number; // Default 0.35 (35% under Seguro de Impago)
  exchangeRate?: number; // Default 4.30
  ryczaltTaxRate?: number; // Default 0.12
  zusSocialPln?: number; // Default 1600
  healthContributionPln?: number; // Default 700
}

export interface RequiredPlnForRentResult {
  targetRentEur: number;
  dtiThresholdPercentage: number;
  minRequiredNetEur: number;
  minRequiredNetPln: number;
  estimatedRequiredGrossPln: number;
  exchangeRateUsed: number;
}

/**
 * Converts PLN amount to EUR.
 */
export function convertPlnToEur(pln: number, rate: number = DEFAULT_EUR_PLN_RATE): number {
  if (rate <= 0) return 0;
  return Math.round((pln / rate) * 100) / 100;
}

/**
 * Converts EUR amount to PLN.
 */
export function convertEurToPln(eur: number, rate: number = DEFAULT_EUR_PLN_RATE): number {
  return Math.round(eur * rate * 100) / 100;
}

/**
 * Normalizes an amount and currency to EUR.
 */
export function normalizeToEur(amount: number, currency: "EUR" | "PLN", rate: number = DEFAULT_EUR_PLN_RATE): number {
  return currency === "EUR" ? amount : convertPlnToEur(amount, rate);
}

/**
 * Normalizes an amount and currency to PLN.
 */
export function normalizeToPln(amount: number, currency: "EUR" | "PLN", rate: number = DEFAULT_EUR_PLN_RATE): number {
  return currency === "PLN" ? amount : convertEurToPln(amount, rate);
}

/**
 * Formats a number with standard comma grouping deterministically across SSR and browser.
 */
export function formatNumber(val: number, decimals: number = 0): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

/**
 * Calculates Polish B2B net monthly earnings under standard Ryczałt (Lump-sum) tax model.
 */
export function calculatePolishB2BNetEarnings(input: PolishB2BInput): PolishB2BResult {
  const {
    grossMonthlyPln,
    ryczaltTaxRate = 0.12,
    zusSocialPln = 1600,
    healthContributionPln = 700,
    exchangeRate = DEFAULT_EUR_PLN_RATE,
  } = input;

  const taxableBasePln = Math.max(0, grossMonthlyPln - zusSocialPln);
  const incomeTaxPln = Math.round(taxableBasePln * ryczaltTaxRate);
  const totalDeductionsPln = zusSocialPln + healthContributionPln + incomeTaxPln;
  const netMonthlyPln = Math.max(0, grossMonthlyPln - totalDeductionsPln);
  const netMonthlyEur = convertPlnToEur(netMonthlyPln, exchangeRate);
  const effectiveTaxRatePercentage =
    grossMonthlyPln > 0 ? Math.round((totalDeductionsPln / grossMonthlyPln) * 10000) / 100 : 0;

  return {
    grossMonthlyPln,
    zusSocialPln,
    healthContributionPln,
    taxableBasePln,
    incomeTaxPln,
    totalDeductionsPln,
    netMonthlyPln,
    netMonthlyEur,
    effectiveTaxRatePercentage,
    exchangeRateUsed: exchangeRate,
  };
}

/**
 * Calculates earnings for an individual partner (B2B Ryczałt vs Flat Net).
 */
export function calculatePartnerEarnings(
  config: PartnerIncomeConfig,
  exchangeRate: number = DEFAULT_EUR_PLN_RATE
): PartnerEarningsResult {
  const rate = exchangeRate > 0 ? exchangeRate : DEFAULT_EUR_PLN_RATE;

  if (config.regime === "b2b_ryczalt") {
    const grossPln = config.currency === "PLN" ? config.grossAmount : convertEurToPln(config.grossAmount, rate);
    const b2b = calculatePolishB2BNetEarnings({
      grossMonthlyPln: grossPln,
      ryczaltTaxRate: config.ryczaltTaxRate ?? 0.12,
      zusSocialPln: config.zusSocialPln ?? 1600,
      healthContributionPln: config.healthContributionPln ?? 700,
      exchangeRate: rate,
    });
    return {
      partner: config.partner,
      regime: "b2b_ryczalt",
      currencyOriginal: config.currency,
      grossMonthlyPln: b2b.grossMonthlyPln,
      grossMonthlyEur: convertPlnToEur(b2b.grossMonthlyPln, rate),
      netMonthlyPln: b2b.netMonthlyPln,
      netMonthlyEur: b2b.netMonthlyEur,
      incomeTaxPln: b2b.incomeTaxPln,
      zusSocialPln: b2b.zusSocialPln,
      healthContributionPln: b2b.healthContributionPln,
      totalDeductionsPln: b2b.totalDeductionsPln,
      effectiveTaxRatePercentage: b2b.effectiveTaxRatePercentage,
      exchangeRateUsed: rate,
    };
  }

  // Flat Net
  const netEur = config.currency === "EUR" ? config.netAmount : convertPlnToEur(config.netAmount, rate);
  const netPln = config.currency === "PLN" ? config.netAmount : convertEurToPln(config.netAmount, rate);

  return {
    partner: config.partner,
    regime: "flat_net",
    currencyOriginal: config.currency,
    grossMonthlyPln: netPln,
    grossMonthlyEur: netEur,
    netMonthlyPln: netPln,
    netMonthlyEur: netEur,
    incomeTaxPln: 0,
    zusSocialPln: 0,
    healthContributionPln: 0,
    totalDeductionsPln: 0,
    effectiveTaxRatePercentage: 0,
    exchangeRateUsed: rate,
  };
}

/**
 * Calculates Warsaw passive rental surplus helper.
 */
function calculateWarsawYieldData(rental: WarsawRentalInput | undefined, rate: number) {
  if (!rental) {
    return {
      grossRentPln: 0,
      czynszAdminFeePln: 0,
      taxPln: 0,
      netMonthlySurplusPln: 0,
      netMonthlySurplusEur: 0,
      effectiveTaxRatePercentage: 0,
      isIncludedInSolvency: false,
    };
  }

  const grossPln = normalizeToPln(rental.grossRent, rental.grossRentCurrency || "PLN", rate);
  const czynszPln = normalizeToPln(rental.czynszAdminFee, rental.czynszAdminFeeCurrency || "PLN", rate);
  const taxRate = rental.ryczaltTaxRate ?? 0.085;
  const taxPln = Math.round(grossPln * taxRate * 100) / 100;
  const netPln = Math.max(0, Math.round((grossPln - czynszPln - taxPln) * 100) / 100);
  const netEur = convertPlnToEur(netPln, rate);
  const effRate = grossPln > 0 ? Math.round((taxPln / grossPln) * 10000) / 100 : 0;

  return {
    grossRentPln: grossPln,
    czynszAdminFeePln: czynszPln,
    taxPln,
    netMonthlySurplusPln: netPln,
    netMonthlySurplusEur: netEur,
    effectiveTaxRatePercentage: effRate,
    isIncludedInSolvency: rental.includeInSolvency ?? true,
  };
}

/**
 * Evaluates the full aggregated household budget across Patryk, Marlena, Warsaw rental, and Valencia living burn.
 */
export function calculateHouseholdBudget(input: HouseholdBudgetInput): HouseholdBudgetResult {
  const rate = input.exchangeRate && input.exchangeRate > 0 ? input.exchangeRate : DEFAULT_EUR_PLN_RATE;
  const patrykEarnings = calculatePartnerEarnings(input.patryk, rate);
  const marlenaEarnings = calculatePartnerEarnings(input.marlena, rate);
  const warsawYield = calculateWarsawYieldData(input.warsawRental, rate);

  const activeWarsawSurplusEur = warsawYield.isIncludedInSolvency ? warsawYield.netMonthlySurplusEur : 0;
  const combinedNetMonthlyEur = Math.round((patrykEarnings.netMonthlyEur + marlenaEarnings.netMonthlyEur + activeWarsawSurplusEur) * 100) / 100;
  const combinedNetMonthlyPln = convertEurToPln(combinedNetMonthlyEur, rate);

  const partnerCombinedTotalEur = patrykEarnings.netMonthlyEur + marlenaEarnings.netMonthlyEur;
  const patrykContributionPercent = partnerCombinedTotalEur > 0
    ? Math.round((patrykEarnings.netMonthlyEur / partnerCombinedTotalEur) * 1000) / 10
    : 50.0;
  const marlenaContributionPercent = partnerCombinedTotalEur > 0
    ? Math.round((100 - patrykContributionPercent) * 10) / 10
    : 50.0;

  const valenciaMonthlyBurnEur = normalizeToEur(input.valenciaMonthlyBurnAmount ?? 2350, input.valenciaMonthlyBurnCurrency || "EUR", rate);
  const valenciaMonthlyBurnPln = convertEurToPln(valenciaMonthlyBurnEur, rate);

  const netMonthlySurplusEur = Math.round((combinedNetMonthlyEur - valenciaMonthlyBurnEur) * 100) / 100;
  const netMonthlySurplusPln = convertEurToPln(netMonthlySurplusEur, rate);
  const isCashflowPositive = netMonthlySurplusEur >= 0;

  const patrykReservesEur = normalizeToEur(input.patrykReservesAmount ?? 5000, input.patrykReservesCurrency || "EUR", rate);
  const marlenaReservesEur = normalizeToEur(input.marlenaReservesAmount ?? 5000, input.marlenaReservesCurrency || "EUR", rate);
  const jointReservesEur = normalizeToEur(input.jointReservesAmount ?? 5000, input.jointReservesCurrency || "EUR", rate);
  const totalLiquidReservesEur = Math.round((patrykReservesEur + marlenaReservesEur + jointReservesEur) * 100) / 100;
  const totalLiquidReservesPln = convertEurToPln(totalLiquidReservesEur, rate);

  const monthsOfRunwayCoverage = valenciaMonthlyBurnEur > 0
    ? Math.round((totalLiquidReservesEur / valenciaMonthlyBurnEur) * 10) / 10
    : 999;

  const benchmarkRentEur = input.benchmarkRentEur ?? 1200;
  const maxAffordableRent35Eur = Math.round(combinedNetMonthlyEur * 0.35 * 100) / 100;
  const maxAffordableRent30Eur = Math.round(combinedNetMonthlyEur * 0.30 * 100) / 100;
  const solvencyDtiPercent = combinedNetMonthlyEur > 0
    ? Math.round((benchmarkRentEur / combinedNetMonthlyEur) * 1000) / 10
    : 100;
  const isSolvencyApproved = maxAffordableRent35Eur >= benchmarkRentEur;
  const solvencySafetyMarginEur = Math.round((maxAffordableRent35Eur - benchmarkRentEur) * 100) / 100;

  return {
    patrykEarnings,
    marlenaEarnings,
    warsawYield,
    combinedNetMonthlyEur,
    combinedNetMonthlyPln,
    valenciaMonthlyBurnEur,
    valenciaMonthlyBurnPln,
    netMonthlySurplusEur,
    netMonthlySurplusPln,
    isCashflowPositive,
    patrykContributionPercent,
    marlenaContributionPercent,
    patrykReservesEur,
    marlenaReservesEur,
    jointReservesEur,
    totalLiquidReservesEur,
    totalLiquidReservesPln,
    monthsOfRunwayCoverage,
    benchmarkRentEur,
    maxAffordableRent35Eur,
    maxAffordableRent30Eur,
    solvencyDtiPercent,
    isSolvencyApproved,
    solvencySafetyMarginEur,
    exchangeRateUsed: rate,
  };
}

/**
 * Calculates dual-currency living runway against estimated Valencia monthly costs.
 */
export function calculateDualCurrencyRunway(input: DualCurrencyRunwayInput): DualCurrencyRunwayResult {
  const {
    totalRunwayEur,
    netMonthlyIncomeEur,
    valenciaMonthlyBurnEur,
    exchangeRate = DEFAULT_EUR_PLN_RATE,
  } = input;

  const totalRunwayPln = convertEurToPln(totalRunwayEur, exchangeRate);
  const netMonthlyIncomePln = convertEurToPln(netMonthlyIncomeEur, exchangeRate);
  const valenciaMonthlyBurnPln = convertEurToPln(valenciaMonthlyBurnEur, exchangeRate);

  const monthlySavingsEur = Math.round((netMonthlyIncomeEur - valenciaMonthlyBurnEur) * 100) / 100;
  const monthlySavingsPln = convertEurToPln(monthlySavingsEur, exchangeRate);
  const isCashflowPositive = monthlySavingsEur >= 0;

  const monthsOfRunwayCoverage =
    valenciaMonthlyBurnEur > 0 ? Math.round((totalRunwayEur / valenciaMonthlyBurnEur) * 10) / 10 : 999;

  return {
    totalRunwayEur,
    totalRunwayPln,
    netMonthlyIncomeEur,
    netMonthlyIncomePln,
    valenciaMonthlyBurnEur,
    valenciaMonthlyBurnPln,
    monthlySavingsEur,
    monthlySavingsPln,
    isCashflowPositive,
    monthsOfRunwayCoverage,
  };
}

/**
 * Reverse calculates the required Polish B2B Gross invoice amount to meet Spanish Seguro de Impago solvency.
 */
export function calculateRequiredGrossPlnForRent(
  input: RequiredPlnForRentInput
): RequiredPlnForRentResult {
  const {
    targetRentEur,
    dtiThreshold = 0.35,
    exchangeRate = DEFAULT_EUR_PLN_RATE,
    ryczaltTaxRate = 0.12,
    zusSocialPln = 1600,
    healthContributionPln = 700,
  } = input;

  const minRequiredNetEur = Math.round((targetRentEur / dtiThreshold) * 100) / 100;
  const minRequiredNetPln = convertEurToPln(minRequiredNetEur, exchangeRate);

  const estimatedRequiredGrossPln =
    Math.round(((minRequiredNetPln + healthContributionPln) / (1 - ryczaltTaxRate) + zusSocialPln) * 100) / 100;

  return {
    targetRentEur,
    dtiThresholdPercentage: Math.round(dtiThreshold * 100),
    minRequiredNetEur,
    minRequiredNetPln,
    estimatedRequiredGrossPln,
    exchangeRateUsed: exchangeRate,
  };
}
