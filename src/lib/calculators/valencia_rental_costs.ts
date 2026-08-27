/**
 * Valencia Rental Costs & Legal Compliance Calculator
 * Implements Spanish Tenancy Act (LAU 29/1994), RDL 7/2019, and Ley 12/2023.
 */

export interface RentalCalculationInput {
  monthlyRent: number;
  contractType?: "habitual" | "temporal" | "room";
  requestedGuaranteeMonths?: number;
  utilitiesAltaNeeded?: boolean;
  utilitiesActivationEstimate?: number;
}

export interface RentalCalculationResult {
  monthlyRent: number;
  contractType: "habitual" | "temporal" | "room";
  fianzaMonths: number;
  fianzaAmount: number;
  additionalGuaranteeMonths: number;
  additionalGuaranteeAmount: number;
  guaranteeCappedWarning: boolean;
  totalDeposit: number;
  agencyFee: number;
  isAgencyFeeLegal: boolean;
  notes: string[];
}

export interface SolvencyInput {
  monthlyRent: number;
  netMonthlyIncome: number;
  existingMonthlyDebts?: number;
  dtiThreshold?: number; // Default 0.35 (35%)
}

export interface SolvencyResult {
  isSolvent: boolean;
  dtiRatio: number;
  dtiPercentage: number;
  maxAllowedRent: number;
  minRequiredIncome: number;
  adjustedIncome: number;
  riskRating: "Low" | "Moderate" | "High (Insolvent)";
}

export interface MoveInRunwayInput {
  monthlyRent: number;
  contractType?: "habitual" | "temporal" | "room";
  requestedGuaranteeMonths?: number;
  utilitiesActivationEstimate?: number;
  contingencyBuffer?: number;
}

export interface MoveInRunwayResult {
  firstMonthRent: number;
  fianza: number;
  additionalGuarantee: number;
  totalSecurityDeposit: number;
  agencyFee: number;
  utilitiesActivation: number;
  contingencyBuffer: number;
  totalMoveInCashRequired: number;
}

/**
 * Calculate mandatory statutory fianza, capped garantía adicional, and tenant agency fee.
 */
export function calculateRentalCosts(input: RentalCalculationInput): RentalCalculationResult {
  const {
    monthlyRent,
    contractType = "habitual",
    requestedGuaranteeMonths = 0,
  } = input;

  const notes: string[] = [];
  let fianzaMonths = 1.0;
  let additionalGuaranteeMonths = requestedGuaranteeMonths;
  let guaranteeCappedWarning = false;
  let agencyFee = 0.0;
  let isAgencyFeeLegal = true;

  if (contractType === "habitual") {
    // Under LAU Art. 36.1: Exactly 1 month for primary residence
    fianzaMonths = 1.0;

    // Under LAU Art. 36.5: Additional guarantee strictly capped at max 2 months
    if (requestedGuaranteeMonths > 2.0) {
      additionalGuaranteeMonths = 2.0;
      guaranteeCappedWarning = true;
      notes.push("Garantía adicional was capped at the statutory maximum of 2 months' rent (LAU Art. 36.5).");
    }

    // Under Ley 12/2023 Art. 20.1: 0€ tenant agency fees on habitual leases
    agencyFee = 0.0;
    isAgencyFeeLegal = true;
  } else {
    // Seasonal (uso distinto) leases
    fianzaMonths = 2.0;
    additionalGuaranteeMonths = requestedGuaranteeMonths;
    // Standard seasonal agency fee: 1 month + 21% IVA
    agencyFee = Math.round(monthlyRent * 1.21 * 100) / 100;
  }

  const fianzaAmount = Math.round(monthlyRent * fianzaMonths * 100) / 100;
  const additionalGuaranteeAmount = Math.round(monthlyRent * additionalGuaranteeMonths * 100) / 100;
  const totalDeposit = fianzaAmount + additionalGuaranteeAmount;

  return {
    monthlyRent,
    contractType,
    fianzaMonths,
    fianzaAmount,
    additionalGuaranteeMonths,
    additionalGuaranteeAmount,
    guaranteeCappedWarning,
    totalDeposit,
    agencyFee,
    isAgencyFeeLegal,
    notes,
  };
}

/**
 * Evaluates tenant profile solvency against Spanish Seguro de Impago standards (ARAG, Caser, Mutua).
 */
export function checkTenantSolvency(input: SolvencyInput): SolvencyResult {
  const {
    monthlyRent,
    netMonthlyIncome,
    existingMonthlyDebts = 0,
    dtiThreshold = 0.35,
  } = input;

  const adjustedIncome = Math.max(0, netMonthlyIncome - existingMonthlyDebts);
  const dtiRatio = adjustedIncome > 0 ? monthlyRent / adjustedIncome : 1.0;
  const dtiPercentage = Math.round(dtiRatio * 1000) / 10;
  const isSolvent = dtiRatio <= dtiThreshold;

  const maxAllowedRent = Math.round(adjustedIncome * dtiThreshold * 100) / 100;
  const minRequiredIncome = dtiThreshold > 0 ? Math.round((monthlyRent / dtiThreshold) * 100) / 100 : 0;

  let riskRating: "Low" | "Moderate" | "High (Insolvent)" = "Low";
  if (dtiRatio > dtiThreshold) {
    riskRating = "High (Insolvent)";
  } else if (dtiRatio > 0.30) {
    riskRating = "Moderate";
  }

  return {
    isSolvent,
    dtiRatio,
    dtiPercentage,
    maxAllowedRent,
    minRequiredIncome,
    adjustedIncome,
    riskRating,
  };
}

/**
 * Calculates total one-off capital runway required for rental move-in.
 */
export function calculateMoveInRunway(input: MoveInRunwayInput): MoveInRunwayResult {
  const {
    monthlyRent,
    contractType = "habitual",
    requestedGuaranteeMonths = 0,
    utilitiesActivationEstimate = 0,
    contingencyBuffer = 0,
  } = input;

  const costBreakdown = calculateRentalCosts({
    monthlyRent,
    contractType,
    requestedGuaranteeMonths,
  });

  const firstMonthRent = monthlyRent;
  const fianza = costBreakdown.fianzaAmount;
  const additionalGuarantee = costBreakdown.additionalGuaranteeAmount;
  const totalSecurityDeposit = costBreakdown.totalDeposit;
  const agencyFee = costBreakdown.agencyFee;
  const utilitiesActivation = utilitiesActivationEstimate;

  const totalMoveInCashRequired =
    firstMonthRent +
    totalSecurityDeposit +
    agencyFee +
    utilitiesActivation +
    contingencyBuffer;

  return {
    firstMonthRent,
    fianza,
    additionalGuarantee,
    totalSecurityDeposit,
    agencyFee,
    utilitiesActivation,
    contingencyBuffer,
    totalMoveInCashRequired: Math.round(totalMoveInCashRequired * 100) / 100,
  };
}
