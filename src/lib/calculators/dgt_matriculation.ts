/**
 * DGT Vehicle Legalization & Modelo 06 Tax Exemption Calculator
 * Implements Spanish Royal Decree 2822/1998, Ley 38/1992 Art. 66.1.d, and Valencia IVTM municipal tariffs.
 */

import type { Language } from "@/lib/i18n/translations";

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

type MatriculationStepText = Pick<MatriculationStep, "title" | "authority" | "notes" | "requiredDocuments">;

const MATRICULATION_STEP_TEXT: Record<Language, MatriculationStepText[]> = {
  en: [
    { title: "Get a Certificate of Conformity (COC) or a Ficha Reducida", authority: "Car maker or a Spanish registered engineer", notes: "The Spanish ITV station uses it to check the car's technical data.", requiredDocuments: ["Polish registration certificate (dowód rejestracyjny)"] },
    { title: "Pass the import ITV inspection in Valencia", authority: "ITV station (San Antonio, Campanar or Vara de Quart)", notes: "The station issues the Spanish technical sheet (Tarjeta ITV), electronic or on paper.", requiredDocuments: ["Polish registration certificate (parts I and II)", "COC or Ficha Reducida", "Passport and NIE"] },
    { title: "Pay Valencia road tax (IVTM, form A601)", authority: "Ajuntament de València (sede.valencia.es)", notes: "You work out and pay the amount online by card or Bizum. Keep the payment receipt (NRC).", requiredDocuments: ["Spanish ITV technical sheet", "Certificado de Empadronamiento", "NIE"] },
    { title: "File Modelo 06 so you do not pay the registration tax", authority: "Agencia Tributaria (AEAT, the Spanish tax office)", notes: "File it within 60 days of your padrón registration. After that, the registration tax (IEDMT) must be paid.", requiredDocuments: ["Padrón certificate (less than 3 months old)", "Polish registration showing more than 6 months of ownership", "ITV technical sheet"] },
    { title: "Apply for Spanish registration at the DGT", authority: "Jefatura Provincial de Tráfico de Valencia (Calle Mora de Rubielos 4)", notes: "DGT fee Tasa 1.1. You get the Spanish registration certificate (Permiso de Circulación) and the plate number.", requiredDocuments: ["DGT application form", "NIE and passport", "ITV technical sheet", "Modelo 06 exemption proof", "IVTM A601 receipt"] },
    { title: "Get Spanish number plates made and fitted", authority: "Car workshop (for example Norauto or Feu Vert in Valencia)", notes: "Approved acrylic plates are made and fitted in about 10 minutes.", requiredDocuments: ["New Spanish Permiso de Circulación", "NIE or passport"] },
    { title: "Spanish car insurance and DGT environmental sticker", authority: "Spanish insurer (Mapfre, Allianz, Línea Directa) and Correos", notes: "Buy the DGT environmental sticker at any Correos post office. You need it for Valencia's low-emission zones (ZBE).", requiredDocuments: ["Spanish Permiso de Circulación", "NIE"] },
    { title: "Deregister the car in Poland (Wydział Komunikacji)", authority: "Polish city office (Wydział Komunikacji) and insurer (PZU, Warta)", notes: "The car leaves the Polish register because it moved abroad for good. You can get back part of the OC insurance.", requiredDocuments: ["Copy of the Spanish Permiso de Circulación", "Polish ID card or PESEL"] },
  ],
  pl: [
    { title: "Uzyskaj świadectwo zgodności (COC) lub Ficha Reducida", authority: "Producent auta lub hiszpański uprawniony inżynier", notes: "Stacja ITV w Hiszpanii sprawdza na tej podstawie dane techniczne auta.", requiredDocuments: ["Polski dowód rejestracyjny"] },
    { title: "Przejdź badanie ITV dla auta z importu w Walencji", authority: "Stacja ITV (San Antonio, Campanar lub Vara de Quart)", notes: "Stacja wydaje hiszpańską kartę techniczną (Tarjeta ITV), elektroniczną lub papierową.", requiredDocuments: ["Polski dowód rejestracyjny (część I i II)", "COC lub Ficha Reducida", "Paszport i NIE"] },
    { title: "Zapłać podatek drogowy w Walencji (IVTM, formularz A601)", authority: "Ajuntament de València (sede.valencia.es)", notes: "Kwotę wyliczasz i płacisz online kartą lub przez Bizum. Zachowaj potwierdzenie płatności (NRC).", requiredDocuments: ["Hiszpańska karta techniczna ITV", "Certificado de Empadronamiento", "NIE"] },
    { title: "Złóż Modelo 06, aby nie płacić podatku rejestracyjnego", authority: "Agencia Tributaria (AEAT, hiszpański urząd skarbowy)", notes: "Złóż go w ciągu 60 dni od zameldowania (padrón). Później trzeba zapłacić podatek rejestracyjny (IEDMT).", requiredDocuments: ["Zaświadczenie o zameldowaniu (nie starsze niż 3 miesiące)", "Polski dowód rejestracyjny pokazujący ponad 6 miesięcy posiadania auta", "Karta techniczna ITV"] },
    { title: "Złóż wniosek o hiszpańską rejestrację w DGT", authority: "Jefatura Provincial de Tráfico de Valencia (Calle Mora de Rubielos 4)", notes: "Opłata DGT Tasa 1.1. Dostajesz hiszpański dowód rejestracyjny (Permiso de Circulación) i numer rejestracyjny.", requiredDocuments: ["Formularz wniosku DGT", "NIE i paszport", "Karta techniczna ITV", "Potwierdzenie zwolnienia Modelo 06", "Potwierdzenie zapłaty IVTM A601"] },
    { title: "Zamów i zamontuj hiszpańskie tablice rejestracyjne", authority: "Warsztat samochodowy (na przykład Norauto lub Feu Vert w Walencji)", notes: "Homologowane tablice akrylowe są robione i montowane w około 10 minut.", requiredDocuments: ["Nowy hiszpański Permiso de Circulación", "NIE lub paszport"] },
    { title: "Hiszpańskie ubezpieczenie auta i naklejka ekologiczna DGT", authority: "Hiszpański ubezpieczyciel (Mapfre, Allianz, Línea Directa) i Correos", notes: "Kup naklejkę ekologiczną DGT na dowolnej poczcie Correos. Jest potrzebna w strefach niskiej emisji w Walencji (ZBE).", requiredDocuments: ["Hiszpański Permiso de Circulación", "NIE"] },
    { title: "Wyrejestruj auto w Polsce (Wydział Komunikacji)", authority: "Polski urząd (Wydział Komunikacji) i ubezpieczyciel (PZU, Warta)", notes: "Auto wypada z polskiego rejestru, bo na stałe wyjechało za granicę. Możesz odzyskać część składki OC.", requiredDocuments: ["Kopia hiszpańskiego Permiso de Circulación", "Polski dowód osobisty lub PESEL"] },
  ],
};

export function localizeMatriculationStep(step: MatriculationStep, language: Language): MatriculationStep {
  return { ...step, ...MATRICULATION_STEP_TEXT[language][step.stepNumber - 1] };
}

const ITV_TEXT: Record<Language, Record<string, string>> = {
  en: {
    "Mon–Fri: 07:00–21:00 | Sat: 08:00–14:00": "Monday to Friday: 07:00–21:00, Saturday: 08:00–14:00",
    "Mon–Fri: 07:30–20:30 | Sat: 08:00–13:30": "Monday to Friday: 07:30–20:30, Saturday: 08:00–13:30",
  },
  pl: {
    "Mon–Fri: 07:00–21:00 | Sat: 08:00–14:00": "Od poniedziałku do piątku: 07:00–21:00, sobota: 08:00–14:00",
    "Mon–Fri: 07:30–20:30 | Sat: 08:00–13:30": "Od poniedziałku do piątku: 07:30–20:30, sobota: 08:00–13:30",
    "Import Vehicles (Matriculación UE)": "Auta z importu (Matriculación UE)",
    "Homologation Inspection": "Badanie homologacyjne",
    "Electronic ITV Card": "Elektroniczna karta ITV",
    "Import Technical Sheet": "Karta techniczna dla importu",
    "Ficha Reducida Review": "Sprawdzenie Ficha Reducida",
    "Noise & Emissions Audit": "Pomiar hałasu i spalin",
    "Fast-Track UE Imports": "Szybka ścieżka dla aut z UE",
    "Estates & SUVs": "Kombi i SUV-y",
    "English Speaking Technical Staff": "Obsługa techniczna po angielsku",
  },
};

export function localizeItvText(text: string, language: Language): string {
  return ITV_TEXT[language][text] ?? text;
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
