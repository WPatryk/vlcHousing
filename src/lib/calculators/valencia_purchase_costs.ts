/**
 * Valencia Property Purchase Cost & Mortgage Calculator
 * Implements ITP (10% in Comunitat Valenciana), IVA (10%), AJD (1.5%), Notary, Registry, and Mortgage Amortization.
 */

export interface PurchaseCalculationInput {
  purchasePrice: number;
  isNewProperty?: boolean;
  customNotaryFee?: number;
  customRegistryFee?: number;
  customGestoriaFee?: number;
  mortgageAmount?: number;
}

export interface PurchaseCalculationResult {
  purchasePrice: number;
  isNewProperty: boolean;
  taxType: string;
  taxAmount: number;
  itpAmount?: number;
  ivaAmount?: number;
  ajdAmount?: number;
  notaryFee: number;
  registryFee: number;
  gestoriaFee: number;
  mortgageFees: {
    valuationFee: number;
    mortgageGestoria: number;
    bankOpeningFee: number;
  };
  mortgageFeesTotal: number;
  totalFees: number;
  totalPurchaseCost: number;
  downpayment: number;
  totalCashNeeded: number;
}

export interface MortgageInput {
  loanAmount: number;
  annualInterestRate: number; // e.g. 3.5 for 3.5%
  termYears: number;
}

export interface MortgageResult {
  loanAmount: number;
  annualInterestRate: number;
  termYears: number;
  monthlyPayment: number;
  totalPayments: number;
  totalInterest: number;
}

export interface MonthlyOwnershipInput {
  mortgageMonthlyPayment?: number;
  communityFees?: number;
  ibiAnnual?: number;
  utilitiesEstimate?: number;
  insuranceMonthly?: number;
}

export interface MonthlyOwnershipResult {
  mortgagePayment: number;
  communityFees: number;
  ibiMonthly: number;
  utilities: number;
  insurance: number;
  totalMonthlyCost: number;
}

/**
 * Calculate full purchase closing costs for Valencia residential property.
 */
export function calculatePurchaseCosts(input: PurchaseCalculationInput): PurchaseCalculationResult {
  const {
    purchasePrice,
    isNewProperty = false,
    customNotaryFee,
    customRegistryFee,
    customGestoriaFee,
    mortgageAmount = 0,
  } = input;

  let taxAmount = 0;
  let taxType = "";
  let itpAmount: number | undefined;
  let ivaAmount: number | undefined;
  let ajdAmount: number | undefined;

  if (isNewProperty) {
    ivaAmount = Math.round(purchasePrice * 0.10 * 100) / 100;
    ajdAmount = Math.round(purchasePrice * 0.015 * 100) / 100;
    taxAmount = ivaAmount + ajdAmount;
    taxType = "IVA (10%) + AJD (1.5%) (new property)";
  } else {
    itpAmount = Math.round(purchasePrice * 0.10 * 100) / 100;
    taxAmount = itpAmount;
    taxType = "ITP (10% resale property)";
  }

  const notaryFee = customNotaryFee ?? Math.round(purchasePrice * 0.003 * 100) / 100;
  const registryFee = customRegistryFee ?? Math.round(purchasePrice * 0.002 * 100) / 100;
  const gestoriaFee = customGestoriaFee ?? 600;

  let mortgageFeesTotal = 0;
  const mortgageFees = {
    valuationFee: 0,
    mortgageGestoria: 0,
    bankOpeningFee: 0,
  };

  if (mortgageAmount > 0) {
    mortgageFees.valuationFee = 300;
    mortgageFees.mortgageGestoria = 400;
    mortgageFees.bankOpeningFee = Math.round(mortgageAmount * 0.01 * 100) / 100; // ~1%
    mortgageFeesTotal =
      mortgageFees.valuationFee +
      mortgageFees.mortgageGestoria +
      mortgageFees.bankOpeningFee;
  }

  const totalFees = notaryFee + registryFee + gestoriaFee + mortgageFeesTotal;
  const totalPurchaseCost = purchasePrice + taxAmount + totalFees;
  const downpayment = mortgageAmount > 0 ? purchasePrice - mortgageAmount : purchasePrice;
  const totalCashNeeded = downpayment + taxAmount + totalFees;

  return {
    purchasePrice,
    isNewProperty,
    taxType,
    taxAmount,
    itpAmount,
    ivaAmount,
    ajdAmount,
    notaryFee,
    registryFee,
    gestoriaFee,
    mortgageFees,
    mortgageFeesTotal,
    totalFees,
    totalPurchaseCost,
    downpayment,
    totalCashNeeded,
  };
}

/**
 * Calculates standard monthly mortgage payment and interest amortization.
 */
export function calculateMortgagePayment(input: MortgageInput): MortgageResult {
  const { loanAmount, annualInterestRate, termYears } = input;
  const P = loanAmount;
  const r = annualInterestRate / 100 / 12;
  const n = termYears * 12;

  let monthlyPayment = 0;
  if (r === 0) {
    monthlyPayment = P / n;
  } else {
    // M = P * [r(1+r)^n] / [(1+r)^n - 1]
    const factor = Math.pow(1 + r, n);
    monthlyPayment = P * ((r * factor) / (factor - 1));
  }

  monthlyPayment = Math.round(monthlyPayment * 100) / 100;
  const totalPayments = Math.round(monthlyPayment * n * 100) / 100;
  const totalInterest = Math.round((totalPayments - P) * 100) / 100;

  return {
    loanAmount,
    annualInterestRate,
    termYears,
    monthlyPayment,
    totalPayments,
    totalInterest,
  };
}

/**
 * Calculates monthly ongoing home ownership expenditure.
 */
export function calculateMonthlyOwnershipCosts(input: MonthlyOwnershipInput): MonthlyOwnershipResult {
  const {
    mortgageMonthlyPayment = 0,
    communityFees = 0,
    ibiAnnual = 0,
    utilitiesEstimate = 150,
    insuranceMonthly = 30,
  } = input;

  const ibiMonthly = Math.round((ibiAnnual / 12) * 100) / 100;
  const totalMonthlyCost =
    Math.round(
      (mortgageMonthlyPayment + communityFees + ibiMonthly + utilitiesEstimate + insuranceMonthly) * 100
    ) / 100;

  return {
    mortgagePayment: mortgageMonthlyPayment,
    communityFees,
    ibiMonthly,
    utilities: utilitiesEstimate,
    insurance: insuranceMonthly,
    totalMonthlyCost,
  };
}
