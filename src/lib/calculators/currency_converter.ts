/**
 * PLN ➔ EUR Dual-Currency Financial Simulator & Polish B2B Invoicing Model
 * Converts Polish earnings, simulates Polish tax/ZUS deductions, and models Spanish living runway.
 */

export const DEFAULT_EUR_PLN_RATE = 4.30;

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

  // Taxable base is gross revenue minus ZUS social contributions (and 50% health if applicable, simplified standard)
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

  // Min required net EUR: targetRent / dtiThreshold
  const minRequiredNetEur = Math.round((targetRentEur / dtiThreshold) * 100) / 100;
  const minRequiredNetPln = convertEurToPln(minRequiredNetEur, exchangeRate);

  // Net = Gross - ZUS - Health - ((Gross - ZUS) * ryczalt)
  // Net = Gross - ZUS - Health - Gross*ryczalt + ZUS*ryczalt
  // Net = Gross * (1 - ryczalt) - ZUS * (1 - ryczalt) - Health
  // Gross * (1 - ryczalt) = Net + Health + ZUS * (1 - ryczalt)
  // Gross = (Net + Health) / (1 - ryczalt) + ZUS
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
