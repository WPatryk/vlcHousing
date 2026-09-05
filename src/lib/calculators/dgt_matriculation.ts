/**
 * DGT Vehicle Legalization & Modelo 06 Tax Exemption Calculator
 * Implements Spanish Royal Decree 2822/1998, Ley 38/1992 Art. 66.1.d, and Valencia IVTM municipal tariffs.
 */

export interface VehicleProfile {
  makeModel: string;
  vin: string;
  currentPlate: string; // e.g. 'WI 12345'
  registrationDatePoland: string;
  co2WltpGPerKm: number; // e.g. 165
  fiscalHorsepowerCvf: number; // e.g. 14.2
  estimatedFiscalValueEur: number; // e.g. 22,000
  ownershipMonthsInPoland: number; // must be >= 6
}

export interface MatriculationStep {
  stepNumber: number;
  title: string;
  authority: string;
  estimatedFeeEur: number;
  isCompleted: boolean;
  completionDate?: string;
  requiredDocuments: string[];
  notes: string;
  portalUrl?: string;
}

export interface Modelo06TaxSavingResult {
  co2EmissionsGPerKm: number;
  taxBracketPercentage: number;
  fiscalCarValueEur: number;
  potentialTaxEur: number;
  isExempt: boolean;
  actualTaxDueEur: number;
  taxSavedEur: number;
  exemptionLegalBasis: string;
  statutoryDaysRemaining: number;
  isWithin60DayWindow: boolean;
  status: "healthy" | "urgent" | "critical" | "expired";
}

export interface IvtmCalculationResult {
  cvf: number;
  cvfBracket: string;
  annualRateEur: number;
  quarterlyProratedRateEur: number;
  authority: string;
  paymentFormCode: string;
}

export interface ValenciaItvStation {
  id: string;
  name: string;
  address: string;
  district: string;
  phone: string;
  bookingUrl: string;
  specialties: string[];
  schedule: string;
}

export interface FullMatriculationPackage {
  vehicle: VehicleProfile;
  steps: MatriculationStep[];
  taxExemption: Modelo06TaxSavingResult;
  ivtm: IvtmCalculationResult;
  itvStations: ValenciaItvStation[];
  officialDgtFeeEur: number;
  totalEstimatedLegalizationCostEur: number;
  totalExemptionSavingsEur: number;
}

export const CANONICAL_VEHICLE: VehicleProfile = {
  makeModel: "Volvo V60 Cross Country B5 AWD",
  vin: "YV1FZK6ACT1234567",
  currentPlate: "WI 98234",
  registrationDatePoland: "2023-03-15",
  co2WltpGPerKm: 168,
  fiscalHorsepowerCvf: 13.8,
  estimatedFiscalValueEur: 28000,
  ownershipMonthsInPoland: 44,
};

export const VALENCIA_ITV_STATIONS: ValenciaItvStation[] = [
  {
    id: "itv-campanar",
    name: "ITV Campanar (SITVAL Valencia Norte)",
    address: "Avinguda de les Corts Valencianes 48, 46015 València",
    district: "Campanar",
    phone: "+34 96 340 70 00",
    bookingUrl: "https://sitval.com",
    specialties: ["Import Vehicles (Matriculación UE)", "Homologation Inspection", "Electronic ITV Card"],
    schedule: "Mon–Fri: 07:00–21:00 | Sat: 08:00–14:00",
  },
  {
    id: "itv-vara-de-quart",
    name: "ITV Vara de Quart (SITVAL Valencia Sur)",
    address: "Carrer dels Gremis 12, 46014 València",
    district: "Vara de Quart (Patraix)",
    phone: "+34 96 379 28 50",
    bookingUrl: "https://sitval.com",
    specialties: ["Import Technical Sheet", "Ficha Reducida Review", "Noise & Emissions Audit"],
    schedule: "Mon–Fri: 07:00–21:00 | Sat: 08:00–14:00",
  },
  {
    id: "itv-san-antonio",
    name: "ITV San Antonio de Benagéber",
    address: "Autovía CV-35 km 14.5, 46184 San Antonio de Benagéber",
    district: "Metropolitan North",
    phone: "+34 96 135 08 20",
    bookingUrl: "https://sitval.com",
    specialties: ["Fast-Track UE Imports", "Estates & SUVs", "English Speaking Technical Staff"],
    schedule: "Mon–Fri: 07:30–20:30 | Sat: 08:00–13:30",
  },
];

/**
 * Returns CO2 WLTP tax bracket percentage under Spanish IEDMT rules.
 */
export function getIedmtTaxRate(co2GPerKm: number): number {
  if (co2GPerKm <= 120) return 0.0;
  if (co2GPerKm <= 159) return 4.75;
  if (co2GPerKm <= 199) return 9.75;
  return 14.75;
}

/**
 * Computes Modelo 06 60-day countdown status badge.
 */
export function getModelo06CountdownStatus(daysRemaining: number): "healthy" | "urgent" | "critical" | "expired" {
  if (daysRemaining <= 0) return "expired";
  if (daysRemaining <= 10) return "critical";
  if (daysRemaining <= 25) return "urgent";
  return "healthy";
}

/**
 * Calculates Modelo 06 tax exemption savings under Ley 38/1992 Art. 66.1.d.
 */
export function calculateModelo06TaxSaving(
  vehicle: VehicleProfile,
  daysSinceEmpadronamiento: number = 10,
  priorForeignResidenceMonths: number = 24
): Modelo06TaxSavingResult {
  const taxBracketPercentage = getIedmtTaxRate(vehicle.co2WltpGPerKm);
  const potentialTaxEur = Math.round(((vehicle.estimatedFiscalValueEur * taxBracketPercentage) / 100) * 100) / 100;

  const isWithin60DayWindow = daysSinceEmpadronamiento <= 60;
  const isOwnershipEligible = vehicle.ownershipMonthsInPoland >= 6;
  const isResidenceEligible = priorForeignResidenceMonths >= 12;

  const isExempt = isWithin60DayWindow && isOwnershipEligible && isResidenceEligible;
  const actualTaxDueEur = isExempt ? 0.0 : potentialTaxEur;
  const taxSavedEur = isExempt ? potentialTaxEur : 0.0;
  const statutoryDaysRemaining = Math.max(0, 60 - daysSinceEmpadronamiento);
  const status = getModelo06CountdownStatus(statutoryDaysRemaining);

  return {
    co2EmissionsGPerKm: vehicle.co2WltpGPerKm,
    taxBracketPercentage,
    fiscalCarValueEur: vehicle.estimatedFiscalValueEur,
    potentialTaxEur,
    isExempt,
    actualTaxDueEur,
    taxSavedEur,
    exemptionLegalBasis: "Ley 38/1992 de Impuestos Especiales Art. 66.1.d (Traslado de Residencia)",
    statutoryDaysRemaining,
    isWithin60DayWindow,
    status,
  };
}

/**
 * Computes Valencia Municipal Road Tax (IVTM Modelo A601) based on fiscal horsepower (CVF).
 */
export function calculateValenciaIvtm(cvf: number, currentQuarter: number = 4): IvtmCalculationResult {
  let annualRateEur = 25.24;
  let cvfBracket = "Less than 8 CVF";

  if (cvf >= 8 && cvf < 12) {
    annualRateEur = 68.16;
    cvfBracket = "8 to 11.99 CVF";
  } else if (cvf >= 12 && cvf < 16) {
    annualRateEur = 143.88;
    cvfBracket = "12 to 15.99 CVF";
  } else if (cvf >= 16 && cvf < 20) {
    annualRateEur = 179.22;
    cvfBracket = "16 to 19.99 CVF";
  } else if (cvf >= 20) {
    annualRateEur = 224.0;
    cvfBracket = "20 CVF and above";
  }

  // Prorated by quarters remaining in the year (e.g. Q4 = 1/4)
  const remainingQuarters = Math.max(1, 5 - currentQuarter);
  const quarterlyProratedRateEur = Math.round(((annualRateEur * remainingQuarters) / 4) * 100) / 100;

  return {
    cvf,
    cvfBracket,
    annualRateEur,
    quarterlyProratedRateEur,
    authority: "Ajuntament de València (Gestión Tributaria)",
    paymentFormCode: "Modelo A601 (IVTM Nueva Matriculación)",
  };
}

/**
 * Returns canonical 8-step vehicle matriculation workflow in Valencia.
 */
export function getDefaultMatriculationSteps(): MatriculationStep[] {
  return [
    {
      stepNumber: 1,
      title: "Obtain Certificate of Conformity (COC) or Ficha Reducida",
      authority: "Manufacturer / Spanish Collegiate Engineer",
      estimatedFeeEur: 90.0,
      isCompleted: false,
      requiredDocuments: ["Polish Registration Certificate (Dowód Rejestracyjny)"],
      notes: "Required for the Spanish ITV station to verify vehicle technical parameters.",
      portalUrl: "https://www.certificadodeconformidad.org",
    },
    {
      stepNumber: 2,
      title: "Pass Import ITV Inspection in Valencia",
      authority: "Authorized ITV Station (ITV San Antonio / Campanar / Vara de Quart)",
      estimatedFeeEur: 125.0,
      isCompleted: false,
      requiredDocuments: ["Polish Registration (Parts I & II)", "COC or Ficha Reducida", "Passport & NIE"],
      notes: "Issues the Spanish Technical Sheet (Tarjeta ITV) in electronic/paper format.",
      portalUrl: "https://sitval.com",
    },
    {
      stepNumber: 3,
      title: "Pay Municipal Road Tax (IVTM Modelo A601)",
      authority: "Ajuntament de València (sede.valencia.es)",
      estimatedFeeEur: 35.97, // Q4 prorated for 13.8 CVF
      isCompleted: false,
      requiredDocuments: ["Spanish ITV Technical Sheet", "Certificado de Empadronamiento", "NIE"],
      notes: "Self-assessed online via credit card/Bizum. Keep electronic payment proof (NRC).",
      portalUrl: "https://sede.valencia.es",
    },
    {
      stepNumber: 4,
      title: "File Modelo 06 Tax Exemption (Agencia Tributaria)",
      authority: "Agencia Estatal de Administración Tributaria (AEAT)",
      estimatedFeeEur: 0.0,
      isCompleted: false,
      requiredDocuments: ["Empadronamiento (< 3 months old)", "Polish registration showing >6 months ownership", "ITV Sheet"],
      notes: "Must be filed within 60 days of Empadronamiento to save 100% of IEDMT tax.",
      portalUrl: "https://sede.agenciatributaria.gob.es",
    },
    {
      stepNumber: 5,
      title: "Submit DGT Matriculation Application",
      authority: "Jefatura Provincial de Tráfico de Valencia (Calle Mora de Rubielos 4)",
      estimatedFeeEur: 99.77,
      isCompleted: false,
      requiredDocuments: ["DGT Form", "NIE & Passport", "ITV Sheet", "Modelo 06 Exemption Proof", "IVTM A601 Receipt"],
      notes: "DGT Tasa 1.1 fee (€99.77). Issues the official Spanish Permiso de Circulación and plate number.",
      portalUrl: "https://sede.dgt.gob.es/es/otros-tramites/cita-previa-jefaturas/",
    },
    {
      stepNumber: 6,
      title: "Manufacture & Affix Acrylic Number Plates",
      authority: "Authorized Auto Workshop (Norauto / Feu Vert Valencia)",
      estimatedFeeEur: 30.0,
      isCompleted: false,
      requiredDocuments: ["New Spanish Permiso de Circulación", "NIE / Passport"],
      notes: "100% homologated acrylic plates manufactured and fitted in 10 minutes.",
      portalUrl: "https://www.norauto.es",
    },
    {
      stepNumber: 7,
      title: "Spanish Auto Insurance & DGT Eco-Sticker",
      authority: "Spanish Insurer (Mapfre / Allianz / Línea Directa) & Correos",
      estimatedFeeEur: 5.0, // Eco sticker
      isCompleted: false,
      requiredDocuments: ["Spanish Permiso de Circulación", "NIE"],
      notes: "Buy €5 DGT environmental badge at any Correos post office for Valencia ZBE zones.",
      portalUrl: "https://www.correos.es",
    },
    {
      stepNumber: 8,
      title: "Deregister Vehicle in Poland (Wydział Komunikacji)",
      authority: "Polish City Hall (Wydział Komunikacji) & Insurer (PZU/Warta)",
      estimatedFeeEur: 0.0,
      isCompleted: false,
      requiredDocuments: ["Copy of Spanish Permiso de Circulación", "Polish ID / PESEL"],
      notes: "Deregisters vehicle in Poland due to permanent foreign export and yields pro-rata OC refund.",
      portalUrl: "https://www.gov.pl/web/gov/wyrejestruj-pojazd",
    },
  ];
}

/**
 * Returns list of authorized ITV stations in Valencia metropolitan area.
 */
export function getValenciaItvStations(): ValenciaItvStation[] {
  return VALENCIA_ITV_STATIONS;
}

/**
 * Builds complete vehicle matriculation package with itemized costs, ITV stations, and tax savings.
 */
export function buildMatriculationPackage(
  vehicle: VehicleProfile = CANONICAL_VEHICLE,
  daysSinceEmpadronamiento: number = 10
): FullMatriculationPackage {
  const steps = getDefaultMatriculationSteps();
  const taxExemption = calculateModelo06TaxSaving(vehicle, daysSinceEmpadronamiento);
  const ivtm = calculateValenciaIvtm(vehicle.fiscalHorsepowerCvf);
  const itvStations = getValenciaItvStations();
  const officialDgtFeeEur = 99.77;

  const totalEstimatedLegalizationCostEur = Math.round(
    (90.0 + 125.0 + ivtm.quarterlyProratedRateEur + officialDgtFeeEur + 30.0 + 5.0) * 100
  ) / 100;

  return {
    vehicle,
    steps,
    taxExemption,
    ivtm,
    itvStations,
    officialDgtFeeEur,
    totalEstimatedLegalizationCostEur,
    totalExemptionSavingsEur: taxExemption.taxSavedEur,
  };
}
