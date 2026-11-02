/**
 * Spanish Tax Residency, Beckham Law & B2B Autónomo Simulator
 * Pure domain calculations comparing Polish Ryczałt, Spanish Autónomo, and Beckham Law.
 */

export interface SpanishTaxSimulatorInput {
  monthlyGrossRevenueEur: number;
  polishRyczaltRatePercent?: number; // default 12.0 for IT
  autonomoExpenseRatioPercent?: number; // default 10%
  autonomoIsTarifaPlana?: boolean; // default true (€80/mo)
  customAutonomoRetaQuotaEur?: number;
}

export interface TaxRegimeComparison {
  regime: "polish_ryczalt" | "spanish_autonomo" | "beckham_law";
  titleEn: string;
  titlePl: string;
  monthlyGrossEur: number;
  monthlySocialSecurityEur: number;
  monthlyIncomeTaxEur: number;
  monthlyDeductibleExpensesEur: number;
  monthlyNetTakeHomeEur: number;
  effectiveTaxRatePercent: number;
  keyBenefitsEn: string[];
  keyBenefitsPl: string[];
}

export interface TaxSimulationResult {
  polishRyczalt: TaxRegimeComparison;
  spanishAutonomo: TaxRegimeComparison;
  beckhamLaw: TaxRegimeComparison;
  recommendedRegime: string;
  monthlyNetDifferenceVsPolishEur: number;
  annualTaxSavingsBestChoiceEur: number;
  taxResidency183DaysAlertEn: string;
  taxResidency183DaysAlertPl: string;
}

/**
 * Calculates progressive personal income tax (IRPF) for Comunitat Valenciana.
 * Combines State (Estatal) + Regional (Autonómico Valenciano) progressive brackets.
 */
export function calculateSpanishIrpfValenciana(annualTaxableBaseEur: number): number {
  if (annualTaxableBaseEur <= 0) return 0;

  // Progressive Combined Brackets (State + Valencian Autonomous Community)
  const brackets = [
    { limit: 12450, rate: 0.19 },
    { limit: 20200, rate: 0.24 },
    { limit: 35200, rate: 0.30 },
    { limit: 60000, rate: 0.37 },
    { limit: 300000, rate: 0.45 },
    { limit: Infinity, rate: 0.47 },
  ];

  let remainingBase = annualTaxableBaseEur;
  let totalTax = 0;
  let previousLimit = 0;

  for (const bracket of brackets) {
    const bracketSpan = bracket.limit - previousLimit;
    const taxableInBracket = Math.min(remainingBase, bracketSpan);

    if (taxableInBracket > 0) {
      totalTax += taxableInBracket * bracket.rate;
      remainingBase -= taxableInBracket;
    }

    if (remainingBase <= 0) break;
    previousLimit = bracket.limit;
  }

  // Personal/Family Minimum Tax Credit deduction (Mínimo del contribuyente ~ €5,550 base credit)
  const personalAllowanceTaxCredit = 5550 * 0.19;
  const finalTax = Math.max(0, totalTax - personalAllowanceTaxCredit);

  return Number(finalTax.toFixed(2));
}

function simulatePolishRyczalt(grossEur: number, ryczaltRate: number): TaxRegimeComparison {
  const taxRateDecimal = ryczaltRate / 100;
  const monthlyTax = grossEur * taxRateDecimal;
  // Polish Standard ZUS (Social) ~ 1600 PLN (~€370) + NFZ Health (9% capped) ~ 700 PLN (~€160) = ~€530/mo
  const monthlyZusNfz = 530;
  const monthlyNet = Math.max(0, grossEur - monthlyTax - monthlyZusNfz);
  const effectiveRate = grossEur > 0 ? Number((((grossEur - monthlyNet) / grossEur) * 100).toFixed(1)) : 0;

  return {
    regime: "polish_ryczalt",
    titleEn: `Polish B2B Ryczałt (${ryczaltRate}%)`,
    titlePl: `Polski B2B, ryczałt (${ryczaltRate.toLocaleString("pl-PL")}%)`,
    monthlyGrossEur: grossEur,
    monthlySocialSecurityEur: monthlyZusNfz,
    monthlyIncomeTaxEur: Number(monthlyTax.toFixed(2)),
    monthlyDeductibleExpensesEur: 0, // No expense deduction on Ryczałt
    monthlyNetTakeHomeEur: Number(monthlyNet.toFixed(2)),
    effectiveTaxRatePercent: effectiveRate,
    keyBenefitsEn: [
      "Low nominal tax rate (8.5% - 12%)",
      "Fixed monthly ZUS social contributions",
      "Simple Polish single-entry accounting",
    ],
    keyBenefitsPl: [
      "Niska stawka nominalna (8.5% - 12%)",
      "Stała zryczałtowana składka ZUS",
      "Prosta księgowość w Polsce",
    ],
  };
}

function simulateSpanishAutonomo(
  grossEur: number,
  expenseRatioPercent: number,
  isTarifaPlana: boolean,
  customRetaQuota?: number
): TaxRegimeComparison {
  const retaQuota = isTarifaPlana ? 80 : (customRetaQuota ?? 295);
  const deductibleExpenses = grossEur * (expenseRatioPercent / 100);
  
  // Taxable annual base after social security and business expenses
  const monthlyNetTaxable = Math.max(0, grossEur - retaQuota - deductibleExpenses);
  const annualTaxableBase = monthlyNetTaxable * 12;
  const annualTax = calculateSpanishIrpfValenciana(annualTaxableBase);
  const monthlyTax = annualTax / 12;

  const monthlyNet = Math.max(0, grossEur - retaQuota - monthlyTax);
  const effectiveRate = grossEur > 0 ? Number((((grossEur - monthlyNet) / grossEur) * 100).toFixed(1)) : 0;

  return {
    regime: "spanish_autonomo",
    titleEn: isTarifaPlana ? "Spanish Autónomo (Tarifa Plana €80)" : "Spanish Autónomo (Standard RETA)",
    titlePl: isTarifaPlana ? "Hiszpańska działalność – autónomo (tarifa plana 80 €)" : "Hiszpańska działalność – autónomo (zwykła składka RETA)",
    monthlyGrossEur: grossEur,
    monthlySocialSecurityEur: retaQuota,
    monthlyIncomeTaxEur: Number(monthlyTax.toFixed(2)),
    monthlyDeductibleExpensesEur: Number(deductibleExpenses.toFixed(2)),
    monthlyNetTakeHomeEur: Number(monthlyNet.toFixed(2)),
    effectiveTaxRatePercent: effectiveRate,
    keyBenefitsEn: [
      "Full access to Spanish Public Health (SIP) & Spanish Pension",
      "100% tax residency compliance in Valencia without double tax friction",
      "Direct deductibility of housing, telecommunications & hardware expenses",
    ],
    keyBenefitsPl: [
      "Pełny dostęp do hiszpańskiej służby zdrowia (SIP) i emerytury",
      "100% zgodność z rezydencją podatkową w Walencji bez ryzyka DTT",
      "Możliwość odliczenia kosztów mieszkania, internetu i sprzętu",
    ],
  };
}

function simulateBeckhamLaw(grossEur: number): TaxRegimeComparison {
  // Beckham Law: 24% flat tax rate on first €600,000 + ~€80 social security
  const flatTaxRate = 0.24;
  const monthlyTax = grossEur * flatTaxRate;
  const monthlySocialSecurity = 80;
  const monthlyNet = Math.max(0, grossEur - monthlyTax - monthlySocialSecurity);
  const effectiveRate = 24;

  return {
    regime: "beckham_law",
    titleEn: "Beckham Law Special Regime (Art. 93 LIRPF)",
    titlePl: "Ustawa Beckhama (art. 93 LIRPF)",
    monthlyGrossEur: grossEur,
    monthlySocialSecurityEur: monthlySocialSecurity,
    monthlyIncomeTaxEur: Number(monthlyTax.toFixed(2)),
    monthlyDeductibleExpensesEur: 0,
    monthlyNetTakeHomeEur: Number(monthlyNet.toFixed(2)),
    effectiveTaxRatePercent: effectiveRate,
    keyBenefitsEn: [
      "Flat 24% tax rate (avoids progressive brackets up to 47%)",
      "0% tax on foreign worldwide capital gains and dividends",
      "Valid for up to 6 consecutive tax years",
    ],
    keyBenefitsPl: [
      "Płaski podatek 24% (brak progresji do 47%)",
      "0% podatku od zagranicznych zysków kapitałowych i dywidend",
      "Ważne przez 6 kolejnych lat podatkowych",
    ],
  };
}

/**
 * Master simulation comparing tax scenarios and Double Tax Treaty implications.
 */
export function simulateSpanishTaxScenarios(input: SpanishTaxSimulatorInput): TaxSimulationResult {
  const gross = Math.max(0, input.monthlyGrossRevenueEur);
  const ryczaltRate = input.polishRyczaltRatePercent ?? 12.0;
  const expenseRatio = input.autonomoExpenseRatioPercent ?? 10.0;
  const isTarifaPlana = input.autonomoIsTarifaPlana ?? true;
  const customReta = input.customAutonomoRetaQuotaEur;

  const polishRyczalt = simulatePolishRyczalt(gross, ryczaltRate);
  const spanishAutonomo = simulateSpanishAutonomo(gross, expenseRatio, isTarifaPlana, customReta);
  const beckhamLaw = simulateBeckhamLaw(gross);

  const monthlyNetDiff = Number((spanishAutonomo.monthlyNetTakeHomeEur - polishRyczalt.monthlyNetTakeHomeEur).toFixed(2));
  const annualSavings = Math.abs(monthlyNetDiff * 12);

  const recommendedRegime = isTarifaPlana
    ? "Spanish Autónomo (Tarifa Plana €80)"
    : "Spanish Autónomo (Valencian IRPF)";

  const taxResidency183DaysAlertEn =
    "Under Art. 9 LIRPF and the Polish-Spanish Double Tax Treaty, spending > 183 days in Spain or having your center of vital economic interests in Valencia triggers full Spanish tax residency for the tax year.";

  const taxResidency183DaysAlertPl =
    "Zgodnie z art. 9 LIRPF i polsko-hiszpańską umową o unikaniu podwójnego opodatkowania pobyt w Hiszpanii dłuższy niż 183 dni w roku albo ośrodek interesów życiowych w Walencji oznacza pełną hiszpańską rezydencję podatkową za ten rok.";

  return {
    polishRyczalt,
    spanishAutonomo,
    beckhamLaw,
    recommendedRegime,
    monthlyNetDifferenceVsPolishEur: monthlyNetDiff,
    annualTaxSavingsBestChoiceEur: Number(annualSavings.toFixed(2)),
    taxResidency183DaysAlertEn,
    taxResidency183DaysAlertPl,
  };
}
