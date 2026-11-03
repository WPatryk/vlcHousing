/**
 * Spanish Tenant Solvency Dossier Calculator & Seguro de Impago Package Generator
 * Pure domain calculation engine creating professional Spanish financial solvency reports,
 * underwriting metrics (DTI <30-35%), Warsaw rental yield offset calculations,
 * liquid reserves coverage, and document verification manifests for Spanish insurers
 * (ARAG, Caser Seguros, Mutua de Propietarios, DAS) and Valencia real estate agencies.
 */

import {
  calculatePartnerEarnings,
  convertPlnToEur,
  DEFAULT_EUR_PLN_RATE,
  PartnerIncomeConfig,
} from "./currency_converter";
import type { RelocationProfileData } from "./relocation_profile";

export type InsurabilityRating = "approved" | "acceptable" | "borderline" | "rejected";

export interface PartnerSolvencyProfile {
  name: string;
  roleEs: string;
  employmentTypeEs: string;
  monthlyNetEur: number;
  annualNetEur: number;
  taxResidence: string;
  taxId: string;
  seniorityYears: number;
}

export interface WarsawYieldSolvencyInput {
  grossMonthlyRentPln: number;
  czynszAdminFeePln: number;
  ryczaltTaxRate: number;
  netMonthlySurplusPln: number;
  netMonthlySurplusEur: number;
  exchangeRateUsed: number;
  propertyAddress: string;
  isActive: boolean;
}

export interface DocumentChecklistItem {
  id: string;
  category: "identidad" | "ingresos" | "fiscal" | "inmueble" | "bancario" | "mascota";
  titleEs: string;
  descriptionEs: string;
  isAttached: boolean;
  isRequired: boolean;
  referenceCode?: string;
}

export interface SolvencyDossierInput {
  patryk: PartnerSolvencyProfile;
  marlena: PartnerSolvencyProfile;
  warsawYield: WarsawYieldSolvencyInput;
  includeWarsawYieldInSolvency: boolean;
  targetMonthlyRentEur: number;
  targetPropertyTitle?: string;
  targetPropertyAddress?: string;
  targetNeighborhood?: string;
  liquidReservesEur: number;
  reservesBankName?: string;
  existingMonthlyDebtsEur?: number;
  checklist: DocumentChecklistItem[];
  generationDate?: string;
  validityDays?: number;
}

export interface SolvencyRatingConfig {
  rating: InsurabilityRating;
  labelEs: string;
  descriptionEs: string;
  colorClass: string;
  badgeClass: string;
  isUnderwriteable: boolean;
}

export interface SolvencyMetricsResult {
  monthlyBaseNetIncomeEur: number;
  annualBaseNetIncomeEur: number;
  monthlyWarsawNetYieldEur: number;
  annualWarsawNetYieldEur: number;
  totalEffectiveMonthlyIncomeEur: number;
  totalEffectiveAnnualIncomeEur: number;
  existingMonthlyDebtsEur: number;
  targetMonthlyRentEur: number;

  // DTI Ratios
  dtiRatio: number;
  dtiPercentage: number;
  baselineDtiPercentage: number;

  // Underwriting Thresholds
  maxRecommendedRent30Eur: number;
  maxRecommendedRent35Eur: number;
  minRequiredMonthlyIncome35Eur: number;
  solvencyMargin35Eur: number;

  // Reserves & Risk
  liquidReservesEur: number;
  reserveMonthsCoverage: number;
  rating: InsurabilityRating;
  ratingConfig: SolvencyRatingConfig;

  // Legal & Underwriting Compliance
  statutoryDepositFianzaEur: number;
  maxLegalAdditionalGuaranteeEur: number;
  agencyFeeTenantEur: number;
  legalClauses: { law: string; clause: string; summaryEs: string }[];
}

export interface SolvencyDossierPackage {
  input: SolvencyDossierInput;
  metrics: SolvencyMetricsResult;
  documentSummary: {
    totalDocuments: number;
    attachedCount: number;
    allRequiredAttached: boolean;
    missingRequired: DocumentChecklistItem[];
  };
  spanishExecutiveSummary: string;
  markdownSolvencyReport: string;
}

export const DEFAULT_PATRYK_SOLVENCY_PROFILE: PartnerSolvencyProfile = {
  name: "Patryk Wieczorek",
  roleEs: "Senior Software Engineer",
  employmentTypeEs: "Contrato mercantil B2B indefinido en remoto con empresa tecnológica europea",
  monthlyNetEur: 2500,
  annualNetEur: 30000,
  taxResidence: "Polonia / UE (Régimen Ryczałt 12% con IVA-UE intracomunitario)",
  taxId: "PL90010199999 / NIP: 5213899999",
  seniorityYears: 7,
};

export const DEFAULT_MARLENA_SOLVENCY_PROFILE: PartnerSolvencyProfile = {
  name: "Marlena",
  roleEs: "Operations Specialist",
  employmentTypeEs: "Contrato de servicios / gestión operativa en remoto",
  monthlyNetEur: 1200,
  annualNetEur: 14400,
  taxResidence: "Polonia / UE",
  taxId: "PL93081512345",
  seniorityYears: 4,
};

export const DEFAULT_WARSAW_YIELD_SOLVENCY: WarsawYieldSolvencyInput = {
  grossMonthlyRentPln: 3000,
  czynszAdminFeePln: 800,
  ryczaltTaxRate: 0.085,
  netMonthlySurplusPln: 1945,
  netMonthlySurplusEur: 452.33,
  exchangeRateUsed: 4.30,
  propertyAddress: "ul. Mokotowska 45 m. 12, 00-542 Warszawa",
  isActive: true,
};

export const DEFAULT_SOLVENCY_CHECKLIST: DocumentChecklistItem[] = [
  {
    id: "doc-dni-passport",
    category: "identidad",
    titleEs: "Pasaportes / Documentos de Identidad UE en vigor",
    descriptionEs: "Documentación acreditativa de identidad de Patryk y Marlena (Ciudadanos UE).",
    isAttached: true,
    isRequired: true,
    referenceCode: "ID-EU-2026-PAT-MAR",
  },
  {
    id: "doc-ceidg-b2b",
    category: "ingresos",
    titleEs: "Registro de Actividad Económica CEIDG / UE",
    descriptionEs: "Certificado oficial de actividad empresarial y alta censal B2B en la Unión Europea.",
    isAttached: true,
    isRequired: true,
    referenceCode: "CEIDG-PL-B2B-ACT",
  },
  {
    id: "doc-b2b-contracts",
    category: "ingresos",
    titleEs: "Contratos Mercantiles de Prestación de Servicios Indefinidos",
    descriptionEs: "Contratos de servicios tecnológicos y operativos en remoto con empresas internacionales.",
    isAttached: true,
    isRequired: true,
    referenceCode: "CTR-B2B-REMOTE-EU",
  },
  {
    id: "doc-invoices-banking",
    category: "ingresos",
    titleEs: "Facturación de los últimos 6-12 meses y Justificantes de Cobro",
    descriptionEs: "Histórico de facturas emitidas y extractos bancarios de recepción de transferencias periódicas.",
    isAttached: true,
    isRequired: true,
    referenceCode: "INV-REC-LAST12M",
  },
  {
    id: "doc-tax-declaration",
    category: "fiscal",
    titleEs: "Declaración Fiscal Anual (IRPF / PIT) y Certificado de Residencia Fiscal",
    descriptionEs: "Declaraciones fiscales tributarias liquidadas y certificado de estar al corriente de pago.",
    isAttached: true,
    isRequired: true,
    referenceCode: "TAX-PIT-CERT-OK",
  },
  {
    id: "doc-bank-reserves",
    category: "bancario",
    titleEs: "Certificado Bancario de Titularidad y Fondos Líquidos (15.000 € o más)",
    descriptionEs: "Acreditación de reservas líquidas inmediatas equivalentes a >12 meses de renta en cuenta bancaria UE.",
    isAttached: true,
    isRequired: true,
    referenceCode: "BNK-RES-EUR-15K",
  },
  {
    id: "doc-warsaw-rental",
    category: "inmueble",
    titleEs: "Contrato de Arrendamiento del Inmueble de Varsovia y Ryczałt 8,5%",
    descriptionEs: "Título de propiedad y contrato de alquiler generador de rentas pasivas netas recurrentes (+452 €/mes).",
    isAttached: true,
    isRequired: false,
    referenceCode: "WAW-RENT-OFFSET",
  },
  {
    id: "doc-pet-passport",
    category: "mascota",
    titleEs: "Pasaporte Veterinario Europeo, Microchip ISO y Vacunación Antirrábica",
    descriptionEs: "Documentación sanitaria completa de mascota (gato adulto esterilizado y educado).",
    isAttached: true,
    isRequired: false,
    referenceCode: "PET-PASSPORT-ISO-EU",
  },
];

export function getSolvencyRatingConfig(rating: InsurabilityRating): SolvencyRatingConfig {
  switch (rating) {
    case "approved":
      return {
        rating: "approved",
        labelEs: "SOLVENCIA ÓPTIMA (RIESGO BAJO)",
        descriptionEs:
          "Tasa de esfuerzo inferior al 30%. Perfil preferente para aseguradoras de impago (ARAG, Caser, Mutua de Propietarios).",
        colorClass: "text-emerald-700 bg-emerald-50 border-emerald-300",
        badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-300",
        isUnderwriteable: true,
      };
    case "acceptable":
      return {
        rating: "acceptable",
        labelEs: "SOLVENCIA APROBADA (30% - 35% DTI)",
        descriptionEs:
          "Cumple con el estándar regulatorio del 35% máximo de endeudamiento. Asegurable sin avalistas adicionales.",
        colorClass: "text-sky-700 bg-sky-50 border-sky-300",
        badgeClass: "bg-sky-100 text-sky-900 border-sky-300",
        isUnderwriteable: true,
      };
    case "borderline":
      return {
        rating: "borderline",
        labelEs: "SOLVENCIA AJUSTADA (35% - 40% DTI)",
        descriptionEs:
          "Supera el 35% estándar. Requiere aportación de garantías adicionales (LAU Art. 36.5) o cómputo de rentas pasivas.",
        colorClass: "text-amber-700 bg-amber-50 border-amber-300",
        badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
        isUnderwriteable: false,
      };
    case "rejected":
    default:
      return {
        rating: "rejected",
        labelEs: "NO APTO / ALTO RIESGO (> 40% DTI)",
        descriptionEs:
          "La renta supera el límite asegurable para los ingresos demostrables actuales.",
        colorClass: "text-red-700 bg-red-50 border-red-300",
        badgeClass: "bg-red-100 text-red-900 border-red-300",
        isUnderwriteable: false,
      };
  }
}

/**
 * Standalone DTI ratio & insurability rating calculator.
 */
export function calculateSolvencyDTI(
  targetMonthlyRentEur: number,
  totalEffectiveMonthlyIncomeEur: number
): {
  dtiRatio: number;
  dtiPercentage: number;
  rating: InsurabilityRating;
  ratingConfig: SolvencyRatingConfig;
  maxRecommendedRent30Eur: number;
  maxRecommendedRent35Eur: number;
  minRequiredMonthlyIncome35Eur: number;
  solvencyMargin35Eur: number;
} {
  const rent = Math.max(0, Number(targetMonthlyRentEur) || 0);
  const income = Math.max(0, Number(totalEffectiveMonthlyIncomeEur) || 0);
  const dtiRatio = income > 0 ? rent / income : rent > 0 ? 1.0 : 0;
  const dtiPercentage = Math.round(dtiRatio * 1000) / 10;

  const maxRecommendedRent30Eur = Math.round(income * 0.30 * 100) / 100;
  const maxRecommendedRent35Eur = Math.round(income * 0.35 * 100) / 100;
  const minRequiredMonthlyIncome35Eur = Math.round((rent / 0.35) * 100) / 100;
  const solvencyMargin35Eur = Math.round((maxRecommendedRent35Eur - rent) * 100) / 100;

  let rating: InsurabilityRating = "approved";
  if (dtiPercentage > 40 || income <= 0) {
    rating = "rejected";
  } else if (dtiPercentage > 35) {
    rating = "borderline";
  } else if (dtiPercentage > 30) {
    rating = "acceptable";
  } else {
    rating = "approved";
  }

  return {
    dtiRatio,
    dtiPercentage,
    rating,
    ratingConfig: getSolvencyRatingConfig(rating),
    maxRecommendedRent30Eur,
    maxRecommendedRent35Eur,
    minRequiredMonthlyIncome35Eur,
    solvencyMargin35Eur,
  };
}

/**
 * Calculates liquid reserves coverage in months of rent.
 */
export function calculateLiquidReservesCoverage(
  liquidReservesEur: number,
  monthlyRentEur: number
): number {
  const reserves = Math.max(0, Number(liquidReservesEur) || 0);
  const rent = Math.max(0, Number(monthlyRentEur) || 0);
  return rent > 0 ? Math.round((reserves / rent) * 10) / 10 : 0;
}

function derivePatrykNetIncome(profile: Partial<RelocationProfileData> | undefined | null, rate: number): number {
  if (!profile) return DEFAULT_PATRYK_SOLVENCY_PROFILE.monthlyNetEur;

  if (profile.patrykIncomeRegime === "flat_net") {
    const net = profile.patrykNetIncome ?? profile.patrykGrossIncome ?? 2500;
    return profile.patrykIncomeCurrency === "PLN" ? convertPlnToEur(net, rate) : net;
  }

  if (profile.patrykGrossIncome !== undefined || profile.patrykMonthlyIncomePln !== undefined) {
    const gross = profile.patrykGrossIncome ?? profile.patrykMonthlyIncomePln ?? 25000;
    const regime = profile.patrykIncomeRegime === "b2b_linear" || profile.patrykIncomeRegime === "b2b_scale"
      ? profile.patrykIncomeRegime
      : "b2b_ryczalt";

    let config: PartnerIncomeConfig;
    if (regime === "b2b_linear") {
      config = {
        partner: "Patryk",
        regime: "b2b_linear",
        currency: profile.patrykIncomeCurrency || "PLN",
        grossAmount: gross,
        deductibleCostsPln: profile.patrykDeductibleCostsPln ?? 0,
        zusSocialPln: profile.patrykZusSocialPln ?? 1600,
        zusType: profile.patrykZusType ?? "standard",
        healthContributionPln: profile.patrykHealthPln ?? 700,
      };
    } else if (regime === "b2b_scale") {
      config = {
        partner: "Patryk",
        regime: "b2b_scale",
        currency: profile.patrykIncomeCurrency || "PLN",
        grossAmount: gross,
        deductibleCostsPln: profile.patrykDeductibleCostsPln ?? 0,
        zusSocialPln: profile.patrykZusSocialPln ?? 1600,
        zusType: profile.patrykZusType ?? "standard",
        healthContributionPln: profile.patrykHealthPln ?? 700,
      };
    } else {
      config = {
        partner: "Patryk",
        regime: "b2b_ryczalt",
        currency: profile.patrykIncomeCurrency || "PLN",
        grossAmount: gross,
        ryczaltTaxRate: profile.patrykRyczaltRate ?? 0.12,
        zusSocialPln: profile.patrykZusSocialPln ?? 1600,
        zusType: profile.patrykZusType ?? "standard",
        healthContributionPln: profile.patrykHealthPln ?? 700,
        deductibleCostsPln: profile.patrykDeductibleCostsPln ?? 0,
      };
    }

    const earnings = calculatePartnerEarnings(config, rate);
    return earnings.netMonthlyEur;
  }

  if (profile.patrykNetIncome !== undefined) {
    return profile.patrykNetIncome;
  }

  return DEFAULT_PATRYK_SOLVENCY_PROFILE.monthlyNetEur;
}

function deriveMarlenaNetIncome(profile: Partial<RelocationProfileData> | undefined | null, rate: number): number {
  if (!profile) return DEFAULT_MARLENA_SOLVENCY_PROFILE.monthlyNetEur;

  if (profile.marlenaIncomeRegime === "flat_net" || !profile.marlenaIncomeRegime) {
    const net = profile.marlenaNetIncome ?? profile.marlenaGrossIncome ?? 1700;
    return profile.marlenaIncomeCurrency === "PLN" ? convertPlnToEur(net, rate) : net;
  }

  if (profile.marlenaGrossIncome !== undefined || profile.marlenaMonthlyIncomePln !== undefined) {
    const gross = profile.marlenaGrossIncome ?? profile.marlenaMonthlyIncomePln ?? 1700;
    const regime = profile.marlenaIncomeRegime === "b2b_linear" || profile.marlenaIncomeRegime === "b2b_scale"
      ? profile.marlenaIncomeRegime
      : "b2b_ryczalt";

    let config: PartnerIncomeConfig;
    if (regime === "b2b_linear") {
      config = {
        partner: "Marlena",
        regime: "b2b_linear",
        currency: profile.marlenaIncomeCurrency || "EUR",
        grossAmount: gross,
        deductibleCostsPln: profile.marlenaDeductibleCostsPln ?? 0,
        zusSocialPln: profile.marlenaZusSocialPln ?? 1600,
        zusType: profile.marlenaZusType ?? "standard",
        healthContributionPln: profile.marlenaHealthPln ?? 700,
      };
    } else if (regime === "b2b_scale") {
      config = {
        partner: "Marlena",
        regime: "b2b_scale",
        currency: profile.marlenaIncomeCurrency || "EUR",
        grossAmount: gross,
        deductibleCostsPln: profile.marlenaDeductibleCostsPln ?? 0,
        zusSocialPln: profile.marlenaZusSocialPln ?? 1600,
        zusType: profile.marlenaZusType ?? "standard",
        healthContributionPln: profile.marlenaHealthPln ?? 700,
      };
    } else {
      config = {
        partner: "Marlena",
        regime: "b2b_ryczalt",
        currency: profile.marlenaIncomeCurrency || "EUR",
        grossAmount: gross,
        ryczaltTaxRate: profile.marlenaRyczaltRate ?? 0.12,
        zusSocialPln: profile.marlenaZusSocialPln ?? 1600,
        zusType: profile.marlenaZusType ?? "standard",
        healthContributionPln: profile.marlenaHealthPln ?? 700,
        deductibleCostsPln: profile.marlenaDeductibleCostsPln ?? 0,
      };
    }

    const earnings = calculatePartnerEarnings(config, rate);
    return earnings.netMonthlyEur;
  }

  if (profile.marlenaNetIncome !== undefined) {
    return profile.marlenaNetIncome;
  }

  return DEFAULT_MARLENA_SOLVENCY_PROFILE.monthlyNetEur;
}

/**
 * Derives a complete, synchronized SolvencyDossierInput from the centralized RelocationProfileData.
 */
export function deriveSolvencyInputFromProfile(
  profile?: Partial<RelocationProfileData> | null,
  options?: {
    targetMonthlyRentEur?: number;
    targetNeighborhood?: string;
    targetPropertyTitle?: string;
    targetPropertyAddress?: string;
    includeWarsawYield?: boolean;
    customChecklist?: DocumentChecklistItem[];
    overrides?: Partial<SolvencyDossierInput>;
  }
): SolvencyDossierInput {
  const rate = profile?.exchangeRateEurPln && profile.exchangeRateEurPln > 0
    ? profile.exchangeRateEurPln
    : DEFAULT_EUR_PLN_RATE;

  const patrykNet = derivePatrykNetIncome(profile, rate);
  const marlenaNet = deriveMarlenaNetIncome(profile, rate);

  // Derive Warsaw rental net surplus
  const rentPln = profile?.warsawApartmentRentPln ?? profile?.housingWarsawGrossPln ?? DEFAULT_WARSAW_YIELD_SOLVENCY.grossMonthlyRentPln;
  const czynszPln = profile?.warsawApartmentAdminFeePln ?? profile?.housingWarsawCzynszPln ?? DEFAULT_WARSAW_YIELD_SOLVENCY.czynszAdminFeePln;
  const taxRate = profile?.warsawRyczaltTaxRate ?? profile?.housingWarsawTaxRate ?? DEFAULT_WARSAW_YIELD_SOLVENCY.ryczaltTaxRate;
  const warsawTaxPln = Math.round(rentPln * taxRate * 100) / 100;
  const warsawNetPln = Math.max(0, Math.round((rentPln - czynszPln - warsawTaxPln) * 100) / 100);
  const warsawNetEur = convertPlnToEur(warsawNetPln, rate);

  // Derive Liquid Reserves
  const liquidReserves = profile?.liquidReservesEur ?? 15000;
  const debts = profile?.housingDebts
    ? (profile.housingDebtsCurrency === "PLN" ? convertPlnToEur(profile.housingDebts, rate) : profile.housingDebts)
    : 0;

  const baseInput: SolvencyDossierInput = {
    patryk: {
      ...DEFAULT_PATRYK_SOLVENCY_PROFILE,
      monthlyNetEur: patrykNet,
      annualNetEur: Math.round(patrykNet * 12 * 100) / 100,
    },
    marlena: {
      ...DEFAULT_MARLENA_SOLVENCY_PROFILE,
      monthlyNetEur: marlenaNet,
      annualNetEur: Math.round(marlenaNet * 12 * 100) / 100,
    },
    warsawYield: {
      ...DEFAULT_WARSAW_YIELD_SOLVENCY,
      grossMonthlyRentPln: rentPln,
      czynszAdminFeePln: czynszPln,
      ryczaltTaxRate: taxRate,
      netMonthlySurplusPln: warsawNetPln,
      netMonthlySurplusEur: warsawNetEur,
      exchangeRateUsed: rate,
    },
    includeWarsawYieldInSolvency: options?.includeWarsawYield ?? profile?.housingIncludeWarsawInSolvency ?? true,
    targetMonthlyRentEur: options?.targetMonthlyRentEur ?? 1200,
    targetNeighborhood: options?.targetNeighborhood || "Valencia",
    targetPropertyTitle: options?.targetPropertyTitle || "Vivienda en Alquiler",
    targetPropertyAddress: options?.targetPropertyAddress,
    liquidReservesEur: liquidReserves,
    existingMonthlyDebtsEur: debts,
    checklist: options?.customChecklist ?? DEFAULT_SOLVENCY_CHECKLIST,
    generationDate: new Date().toISOString().split("T")[0],
  };

  return {
    ...baseInput,
    ...(options?.overrides || {}),
  };
}

/**
 * Calculates complete Seguro de Impago and landlord solvency underwriting metrics.
 */
export function calculateSolvencyDossierMetrics(
  input: SolvencyDossierInput
): SolvencyMetricsResult {
  const patrykMonthly = Math.max(0, Number(input.patryk.monthlyNetEur) || 0);
  const marlenaMonthly = Math.max(0, Number(input.marlena.monthlyNetEur) || 0);
  const baseMonthlyNet = Math.round((patrykMonthly + marlenaMonthly) * 100) / 100;
  const baseAnnualNet = Math.round(baseMonthlyNet * 12 * 100) / 100;

  const warsawMonthly = input.includeWarsawYieldInSolvency
    ? Math.max(0, Number(input.warsawYield.netMonthlySurplusEur) || 0)
    : 0;
  const warsawAnnual = Math.round(warsawMonthly * 12 * 100) / 100;

  const debts = Math.max(0, Number(input.existingMonthlyDebtsEur) || 0);
  const totalEffectiveMonthly = Math.max(
    0,
    Math.round((baseMonthlyNet + warsawMonthly - debts) * 100) / 100
  );
  const totalEffectiveAnnual = Math.max(
    0,
    Math.round((baseAnnualNet + warsawAnnual - debts * 12) * 100) / 100
  );

  const rent = Math.max(0, Number(input.targetMonthlyRentEur) || 0);
  const dtiMetrics = calculateSolvencyDTI(rent, totalEffectiveMonthly);

  const baselineEffectiveMonthly = Math.max(0, baseMonthlyNet - debts);
  const baselineDtiRatio =
    baselineEffectiveMonthly > 0 ? rent / baselineEffectiveMonthly : rent > 0 ? 1.0 : 0;
  const baselineDtiPercentage = Math.round(baselineDtiRatio * 1000) / 10;

  const reserves = Math.max(0, Number(input.liquidReservesEur) || 0);
  const reserveMonthsCoverage = calculateLiquidReservesCoverage(reserves, rent);

  return {
    monthlyBaseNetIncomeEur: baseMonthlyNet,
    annualBaseNetIncomeEur: baseAnnualNet,
    monthlyWarsawNetYieldEur: warsawMonthly,
    annualWarsawNetYieldEur: warsawAnnual,
    totalEffectiveMonthlyIncomeEur: totalEffectiveMonthly,
    totalEffectiveAnnualIncomeEur: totalEffectiveAnnual,
    existingMonthlyDebtsEur: debts,
    targetMonthlyRentEur: rent,
    dtiRatio: dtiMetrics.dtiRatio,
    dtiPercentage: dtiMetrics.dtiPercentage,
    baselineDtiPercentage,
    maxRecommendedRent30Eur: dtiMetrics.maxRecommendedRent30Eur,
    maxRecommendedRent35Eur: dtiMetrics.maxRecommendedRent35Eur,
    minRequiredMonthlyIncome35Eur: dtiMetrics.minRequiredMonthlyIncome35Eur,
    solvencyMargin35Eur: dtiMetrics.solvencyMargin35Eur,
    liquidReservesEur: reserves,
    reserveMonthsCoverage,
    rating: dtiMetrics.rating,
    ratingConfig: dtiMetrics.ratingConfig,
    statutoryDepositFianzaEur: rent,
    maxLegalAdditionalGuaranteeEur: rent * 2,
    agencyFeeTenantEur: 0,
    legalClauses: [
      {
        law: "Ley 29/1994 de Arrendamientos Urbanos (LAU)",
        clause: "Art. 36.1 & Art. 36.5",
        summaryEs:
          "Fianza legal obligatoria de 1 mensualidad + Garantía adicional máxima limitada por ley a 2 mensualidades en vivienda habitual.",
      },
      {
        law: "Ley 12/2023 por el Derecho a la Vivienda",
        clause: "Art. 20.1",
        summaryEs:
          "0€ honorarios de gestión inmobiliaria a cargo del arrendatario en contratos de arrendamiento de vivienda habitual.",
      },
      {
        law: "Criterios de Suscripción Seguro de Arrendamiento (ARAG / Caser / Mutua)",
        clause: "Tasa de Esfuerzo Máxima 35%",
        summaryEs:
          "Ratio de endeudamiento computable sobre ingresos netos regulares demostrables de la unidad de convivencia.",
      },
    ],
  };
}

/**
 * Builds full package with metrics, checklist audit, executive summary, and markdown report.
 */
export function buildSolvencyDossierPackage(
  input: SolvencyDossierInput
): SolvencyDossierPackage {
  const metrics = calculateSolvencyDossierMetrics(input);

  const totalDocuments = input.checklist.length;
  const attachedCount = input.checklist.filter((c) => c.isAttached).length;
  const missingRequired = input.checklist.filter((c) => c.isRequired && !c.isAttached);
  const allRequiredAttached = missingRequired.length === 0;

  const dateStr = input.generationDate || new Date().toISOString().split("T")[0];
  const neighborhood = input.targetNeighborhood || "Valencia";
  const propertyTitle = input.targetPropertyTitle || "Vivienda en Alquiler";

  const spanishExecutiveSummary = `
Dossier de Solvencia para Arrendamiento en ${neighborhood} (${propertyTitle}):
• Renta Mensual Objetivo: €${metrics.targetMonthlyRentEur.toLocaleString()}/mes
• Ingresos Netos Demostrables: €${metrics.totalEffectiveMonthlyIncomeEur.toLocaleString()}/mes (€${metrics.totalEffectiveAnnualIncomeEur.toLocaleString()}/año)
• Tasa de Esfuerzo (DTI): ${metrics.dtiPercentage}% [${metrics.ratingConfig.labelEs}]
• Cobertura de Fondos Líquidos: €${metrics.liquidReservesEur.toLocaleString()} (${metrics.reserveMonthsCoverage} meses de renta)
• Estado Documental: ${attachedCount}/${totalDocuments} documentos verificados y listos para Seguro de Impago (ARAG/Caser).
  `.trim();

  const marginFormatted = metrics.solvencyMargin35Eur >= 0
    ? "+€" + metrics.solvencyMargin35Eur.toLocaleString()
    : "-€" + Math.abs(metrics.solvencyMargin35Eur).toLocaleString();

  let markdownSolvencyReport = `
# DOSSIER DE SOLVENCIA Y GARANTÍAS DE ARRENDAMIENTO
**Preparado por los solicitantes para el arrendador y la aseguradora de impago. Es una estimación, no una decisión de la aseguradora.**  
*Fecha: ${dateStr} • Referencia: VLC-SOLV-${dateStr.replace(/-/g, "")}*

---

## 1. RESUMEN EJECUTIVO Y CALIFICACIÓN DE SOLVENCIA
- **Renta Mensual Solicitada**: €${metrics.targetMonthlyRentEur.toLocaleString()} / mes
- **Ingresos Netos Computables**: €${metrics.totalEffectiveMonthlyIncomeEur.toLocaleString()} / mes (€${metrics.totalEffectiveAnnualIncomeEur.toLocaleString()} / año)
- **Tasa de Esfuerzo (DTI)**: **${metrics.dtiPercentage}%** (Límite asegurador: 35.0%)
- **Calificación Aseguradora**: **${metrics.ratingConfig.labelEs}**
- **Margen de Seguridad de Pago**: ${marginFormatted} / mes sobre el límite del 35%
- **Fondos Líquidos en Cuenta UE**: €${metrics.liquidReservesEur.toLocaleString()} (${metrics.reserveMonthsCoverage} meses de renta en reservas)

## 2. CO-TITULARES Y PERFIL PROFESIONAL
| Solicitante | Rol / Profesión | Régimen Laboral | Ingreso Neto / Mes | Ingreso Neto / Año |
| :--- | :--- | :--- | :---: | :---: |
| **${input.patryk.name}** | ${input.patryk.roleEs} | ${input.patryk.employmentTypeEs} | €${input.patryk.monthlyNetEur.toLocaleString()} | €${input.patryk.annualNetEur.toLocaleString()} |
| **${input.marlena.name}** | ${input.marlena.roleEs} | ${input.marlena.employmentTypeEs} | €${input.marlena.monthlyNetEur.toLocaleString()} | €${input.marlena.annualNetEur.toLocaleString()} |
${
  input.includeWarsawYieldInSolvency
    ? `| **Rendimiento Inmueble Varsovia** | Alquiler neto (Ryczałt 8.5%) | Renta pasiva en ${input.warsawYield.propertyAddress} | +€${metrics.monthlyWarsawNetYieldEur.toLocaleString()} | +€${metrics.annualWarsawNetYieldEur.toLocaleString()} |\n`
    : ""
}
| **TOTAL UNIDAD DE CONVIVENCIA** | - | - | **€${metrics.totalEffectiveMonthlyIncomeEur.toLocaleString()}** | **€${metrics.totalEffectiveAnnualIncomeEur.toLocaleString()}** |

## 3. ÍNDICE DE DOCUMENTACIÓN ACREDITATIVA ADJUNTA
| Estado | Referencia | Documento | Categoría |
| :---: | :--- | :--- | :--- |
${input.checklist
  .map(
    (c) =>
      `| ${c.isAttached ? "✅ ADJUNTO" : "⏳ PENDIENTE"} | \`${c.referenceCode || "DOC"}\` | ${c.titleEs} | ${c.category.toUpperCase()} |`
  )
  .join("\n")}

## 4. MARCO LEGAL Y GARANTÍAS DE CONTRATACIÓN
- **Fianza Legal Obligatoria (LAU Art. 36.1)**: €${metrics.statutoryDepositFianzaEur.toLocaleString()} (1 mensualidad transferible de inmediato).
- **Garantía Adicional (LAU Art. 36.5)**: Máximo €${metrics.maxLegalAdditionalGuaranteeEur.toLocaleString()} (2 mensualidades).
- **Honorarios Inmobiliarios (Ley 12/2023 Art. 20.1)**: 0€ a cargo del inquilino en vivienda habitual.
- **Autorización de Consulta**: Los solicitantes autorizan a la aseguradora la verificación documental para el Seguro de Impago.

---

**PATRYK WIECZOREK**                                **MARLENA**  
Firma de conformidad                                Firma de conformidad
  `.trim();

  return {
    input,
    metrics,
    documentSummary: {
      totalDocuments,
      attachedCount,
      allRequiredAttached,
      missingRequired,
    },
    spanishExecutiveSummary,
    markdownSolvencyReport,
  };
}