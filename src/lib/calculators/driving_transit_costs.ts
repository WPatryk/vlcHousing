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

export const FR_MOTORWAY_TOLL_EUR = 92.0; // Labelled estimate used only by the expense budget.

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
