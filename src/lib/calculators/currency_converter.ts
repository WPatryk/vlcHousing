/**
 * PLN ➔ EUR Dual-Currency Financial Simulator & Multi-Partner Household Budget Engine
 * Converts Polish earnings, simulates Polish multi-regime tax/ZUS deductions (Ryczałt, Linear, Scale),
 * models Spanish living runway, and aggregates Patryk + Marlena household contributions and liquid reserves.
 */

export const DEFAULT_EUR_PLN_RATE = 4.30;

export type PolishB2BRegime = "b2b_ryczalt" | "b2b_linear" | "b2b_scale";
export type IncomeRegime = PolishB2BRegime | "flat_net";
export type PolishTaxForm = "ryczalt" | "linear" | "scale";
export type ZusOption = "standard" | "maly_zus" | "ulga_na_start" | "custom";

export const STATUTORY_ZUS_RATES = {
  standard: 1600,
  maly_zus: 430,
  ulga_na_start: 0,
} as const;

export const STATUTORY_HEALTH_MIN_FLOOR = 430;

/**
 * Returns the statutory or custom monthly ZUS social contribution amount in PLN.
 */
export function getZusAmountForType(type: ZusOption, customAmount?: number): number {
  if (type === "standard") return STATUTORY_ZUS_RATES.standard;
  if (type === "maly_zus") return STATUTORY_ZUS_RATES.maly_zus;
  if (type === "ulga_na_start") return STATUTORY_ZUS_RATES.ulga_na_start;
  return Math.max(0, customAmount ?? STATUTORY_ZUS_RATES.standard);
}

/**
 * Tiered statutory monthly health insurance contribution under Polish Ryczałt model.
 * Tier 1: <= 60,000 PLN/yr (~460 PLN/mo)
 * Tier 2: 60,000 - 300,000 PLN/yr (~770 PLN/mo)
 * Tier 3: > 300,000 PLN/yr (~1380 PLN/mo)
 */
export function calculateRyczaltHealthContribution(annualRevenuePln: number): number {
  if (annualRevenuePln <= 60000) return 460;
  if (annualRevenuePln <= 300000) return 770;
  return 1380;
}

export interface PolishB2BInput {
  grossMonthlyPln: number;
  regime?: PolishB2BRegime; // Default "b2b_ryczalt"
  ryczaltTaxRate?: number; // Default 0.12 (12% for IT software activities)
  deductibleCostsPln?: number; // Default 0 (Koszty uzyskania przychodów for Linear/Scale)
  zusSocialPln?: number; // Default 1600 PLN
  zusType?: ZusOption;
  healthContributionPln?: number; // Default calculated from statutory rules
  exchangeRate?: number; // Default 4.30
}

export interface PolishB2BResult {
  regime: PolishB2BRegime;
  grossMonthlyPln: number;
  deductibleCostsPln: number;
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
      zusType?: ZusOption;
      healthContributionPln?: number;
      deductibleCostsPln?: number;
    }
  | {
      partner: "Patryk" | "Marlena";
      regime: "b2b_linear";
      currency: "EUR" | "PLN";
      grossAmount: number;
      deductibleCostsPln?: number; // Default 0
      zusSocialPln?: number; // Default 1600
      zusType?: ZusOption;
      healthContributionPln?: number;
    }
  | {
      partner: "Patryk" | "Marlena";
      regime: "b2b_scale";
      currency: "EUR" | "PLN";
      grossAmount: number;
      deductibleCostsPln?: number; // Default 0
      zusSocialPln?: number; // Default 1600
      zusType?: ZusOption;
      healthContributionPln?: number;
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
  deductibleCostsPln: number;
  taxableBasePln: number;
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
export function formatNumber(val: number, decimals: number = 0, language: "en" | "pl" = "en"): string {
  return new Intl.NumberFormat(language === "pl" ? "pl-PL" : "en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

function calculateRyczaltNet(
  grossPln: number,
  taxRate: number,
  zusSocial: number,
  customHealth?: number
) {
  const taxableBase = Math.max(0, grossPln - zusSocial);
  const tax = Math.round(taxableBase * taxRate);
  const health = customHealth !== undefined ? customHealth : calculateRyczaltHealthContribution(grossPln * 12);
  const totalDeductions = zusSocial + health + tax;
  const netPln = Math.max(0, grossPln - totalDeductions);
  return { taxableBase, tax, health, deductibleCosts: 0, totalDeductions, netPln };
}

function calculateLinearNet(
  grossPln: number,
  costsPln: number,
  zusSocial: number,
  customHealth?: number
) {
  const taxableBase = Math.max(0, grossPln - costsPln - zusSocial);
  const tax = Math.round(taxableBase * 0.19);
  const statutoryHealth = Math.max(STATUTORY_HEALTH_MIN_FLOOR, Math.round(taxableBase * 0.049));
  const health = customHealth !== undefined ? customHealth : statutoryHealth;
  const totalDeductions = costsPln + zusSocial + health + tax;
  const netPln = Math.max(0, grossPln - totalDeductions);
  return { taxableBase, tax, health, deductibleCosts: costsPln, totalDeductions, netPln };
}

function calculateScaleNet(
  grossPln: number,
  costsPln: number,
  zusSocial: number,
  customHealth?: number
) {
  const taxableBase = Math.max(0, grossPln - costsPln - zusSocial);
  const rawTax = taxableBase <= 10000
    ? Math.max(0, taxableBase * 0.12 - 300)
    : 900 + (taxableBase - 10000) * 0.32;
  const tax = Math.round(rawTax);
  const statutoryHealth = Math.max(STATUTORY_HEALTH_MIN_FLOOR, Math.round(taxableBase * 0.09));
  const health = customHealth !== undefined ? customHealth : statutoryHealth;
  const totalDeductions = costsPln + zusSocial + health + tax;
  const netPln = Math.max(0, grossPln - totalDeductions);
  return { taxableBase, tax, health, deductibleCosts: costsPln, totalDeductions, netPln };
}

/**
 * Calculates Polish B2B net monthly earnings under multi-regime models (Ryczałt, Linear 19%, Scale 12/32%).
 */
export function calculatePolishB2BNetEarnings(input: PolishB2BInput): PolishB2BResult {
  const {
    grossMonthlyPln,
    regime = "b2b_ryczalt",
    ryczaltTaxRate = 0.12,
    deductibleCostsPln = 0,
    healthContributionPln,
    exchangeRate = DEFAULT_EUR_PLN_RATE,
  } = input;

  const zusSocial = input.zusSocialPln !== undefined
    ? input.zusSocialPln
    : (input.zusType ? getZusAmountForType(input.zusType) : 1600);

  let calcResult;
  if (regime === "b2b_linear") {
    calcResult = calculateLinearNet(grossMonthlyPln, deductibleCostsPln, zusSocial, healthContributionPln);
  } else if (regime === "b2b_scale") {
    calcResult = calculateScaleNet(grossMonthlyPln, deductibleCostsPln, zusSocial, healthContributionPln);
  } else {
    calcResult = calculateRyczaltNet(grossMonthlyPln, ryczaltTaxRate, zusSocial, healthContributionPln);
  }

  const netMonthlyEur = convertPlnToEur(calcResult.netPln, exchangeRate);
  const effectiveTaxRatePercentage = grossMonthlyPln > 0
    ? Math.round((calcResult.totalDeductions / grossMonthlyPln) * 10000) / 100
    : 0;

  return {
    regime,
    grossMonthlyPln,
    deductibleCostsPln: calcResult.deductibleCosts,
    zusSocialPln: zusSocial,
    healthContributionPln: calcResult.health,
    taxableBasePln: calcResult.taxableBase,
    incomeTaxPln: calcResult.tax,
    totalDeductionsPln: calcResult.totalDeductions,
    netMonthlyPln: calcResult.netPln,
    netMonthlyEur,
    effectiveTaxRatePercentage,
    exchangeRateUsed: exchangeRate,
  };
}

/**
 * Calculates earnings for an individual partner (B2B Ryczałt / Linear / Scale vs Flat Net).
 */
export function calculatePartnerEarnings(
  config: PartnerIncomeConfig,
  exchangeRate: number = DEFAULT_EUR_PLN_RATE
): PartnerEarningsResult {
  const rate = exchangeRate > 0 ? exchangeRate : DEFAULT_EUR_PLN_RATE;

  if (config.regime === "flat_net") {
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
      deductibleCostsPln: 0,
      taxableBasePln: netPln,
      totalDeductionsPln: 0,
      effectiveTaxRatePercentage: 0,
      exchangeRateUsed: rate,
    };
  }

  const grossPln = config.currency === "PLN" ? config.grossAmount : convertEurToPln(config.grossAmount, rate);
  const b2b = calculatePolishB2BNetEarnings({
    grossMonthlyPln: grossPln,
    regime: config.regime,
    ryczaltTaxRate: config.regime === "b2b_ryczalt" ? config.ryczaltTaxRate : undefined,
    deductibleCostsPln: config.deductibleCostsPln,
    zusSocialPln: config.zusSocialPln,
    zusType: config.zusType,
    healthContributionPln: config.healthContributionPln,
    exchangeRate: rate,
  });

  return {
    partner: config.partner,
    regime: config.regime,
    currencyOriginal: config.currency,
    grossMonthlyPln: b2b.grossMonthlyPln,
    grossMonthlyEur: convertPlnToEur(b2b.grossMonthlyPln, rate),
    netMonthlyPln: b2b.netMonthlyPln,
    netMonthlyEur: b2b.netMonthlyEur,
    incomeTaxPln: b2b.incomeTaxPln,
    zusSocialPln: b2b.zusSocialPln,
    healthContributionPln: b2b.healthContributionPln,
    deductibleCostsPln: b2b.deductibleCostsPln,
    taxableBasePln: b2b.taxableBasePln,
    totalDeductionsPln: b2b.totalDeductionsPln,
    effectiveTaxRatePercentage: b2b.effectiveTaxRatePercentage,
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
