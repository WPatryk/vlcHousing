/**
 * Spanish Banking & SEPA Direct Debit Migration Utility
 * Validates Spanish IBANs (ISO 7064 Modulo-97 & CCC control digits),
 * resolves bank identifiers, aggregates recurring utility migration budgets,
 * and generates official Spanish SEPA Direct Debit Mandates (Orden de Domiciliación de Adeudo Directo SEPA).
 */

import type { Language } from "@/lib/i18n/translations";

const IBAN_ERROR_TEXT: Record<Language, Record<"country" | "length" | "characters" | "checksum" | "checksumFailed", string>> = {
  en: {
    country: "A Spanish IBAN must start with ES.",
    length: "A Spanish IBAN has exactly 24 characters (you entered {count}).",
    characters: "The IBAN can only contain letters and digits.",
    checksum: "This IBAN is not valid: the checksum does not match. Check for a typo.",
    checksumFailed: "The IBAN could not be checked. Check the number and try again.",
  },
  pl: {
    country: "Hiszpański IBAN musi zaczynać się od ES.",
    length: "Hiszpański IBAN ma dokładnie 24 znaki (wpisano: {count}).",
    characters: "IBAN może zawierać tylko litery i cyfry.",
    checksum: "Ten IBAN jest nieprawidłowy: suma kontrolna się nie zgadza. Sprawdź, czy nie ma literówki.",
    checksumFailed: "Nie udało się sprawdzić numeru IBAN. Sprawdź numer i spróbuj ponownie.",
  },
};

const UTILITY_TEXT: Record<Language, Record<string, Pick<UtilityItem, "serviceName" | "notes">>> = {
  en: {
    "util-electric": { serviceName: "Electricity and gas", notes: "Direct debit for electricity (Iberdrola Plan Estable or the PVPC tariff)." },
    "util-water": { serviceName: "Water and sewage", notes: "City water bill every two months, paid by SEPA direct debit." },
    "util-internet": { serviceName: "Fibre 1 Gbps + 2 mobile SIM cards", notes: "Fast symmetric fibre (1 Gbps Smart) and 2 Spanish mobile lines." },
    "util-community": { serviceName: "Building fees (Gastos de Comunidad)", notes: "Lift, stair cleaning and upkeep of the building front." },
    "util-rent": { serviceName: "Monthly rent", notes: "Rent paid by direct debit between the 1st and 5th of each month." },
    "util-insurance": { serviceName: "Tenant home and liability insurance", notes: "Contents insurance (€30k) and personal liability cover." },
  },
  pl: {
    "util-electric": { serviceName: "Prąd i gaz", notes: "Polecenie zapłaty za prąd (Iberdrola Plan Estable lub taryfa PVPC)." },
    "util-water": { serviceName: "Woda i kanalizacja", notes: "Miejski rachunek za wodę co dwa miesiące, płacony poleceniem zapłaty SEPA." },
    "util-internet": { serviceName: "Światłowód 1 Gb/s + 2 karty SIM", notes: "Szybki symetryczny światłowód (1 Gb/s Smart) i 2 hiszpańskie numery komórkowe." },
    "util-community": { serviceName: "Opłaty za budynek (Gastos de Comunidad)", notes: "Winda, sprzątanie klatki schodowej i utrzymanie elewacji." },
    "util-rent": { serviceName: "Czynsz najmu", notes: "Czynsz płacony poleceniem zapłaty między 1. a 5. dniem miesiąca." },
    "util-insurance": { serviceName: "Ubezpieczenie mieszkania i OC najemcy", notes: "Ubezpieczenie rzeczy (30 tys. €) i OC w życiu prywatnym." },
  },
};

export function localizeUtilityItem(item: UtilityItem, language: Language): UtilityItem {
  return { ...item, ...UTILITY_TEXT[language][item.id] };
}

export interface SpanishBankInfo {
  code: string;
  name: string;
  commercialName: string;
  bic: string;
  website: string;
}

export interface IbanValidationResult {
  rawIban: string;
  normalizedIban: string;
  isValid: boolean;
  bankCode?: string;
  branchCode?: string;
  controlDigits?: string;
  accountNumber?: string;
  bankName?: string;
  commercialBankName?: string;
  bic?: string;
  errorMessage?: string;
}

export type UtilityCategory =
  | "electricity"
  | "water"
  | "telecom"
  | "community"
  | "rent"
  | "insurance"
  | "other";

export type UtilityMigrationStatus = "pending" | "mandate_sent" | "migrated";

export interface UtilityItem {
  id: string;
  category: UtilityCategory;
  serviceName: string;
  providerName: string;
  creditorIdentifier: string;
  creditorAddress?: string;
  contractReference?: string;
  estimatedMonthlyEur: number;
  migrationStatus: UtilityMigrationStatus;
  assignedPartner: "Patryk" | "Marlena" | "Both";
  mandateSentDate?: string;
  notes?: string;
}

export interface UtilityMigrationSummary {
  totalServices: number;
  migratedCount: number;
  inProgressCount: number;
  pendingCount: number;
  progressPercentage: number;
  totalMonthlyRecurringEur: number;
  migratedMonthlyEur: number;
  pendingMonthlyEur: number;
  isIbanReady: boolean;
}

export type SepaSchemeType = "CORE" | "B2B";
export type SepaPaymentType = "RCUR" | "OOFF";

export interface SepaMandateInput {
  mandateReference: string;
  schemeType: SepaSchemeType;
  paymentType: SepaPaymentType;
  creditorName: string;
  creditorId: string;
  creditorAddress: string;
  debtorName: string;
  debtorDocNumber: string;
  debtorAddress: string;
  iban: string;
  bic?: string;
  bankName?: string;
  signCity?: string;
  signDate?: string;
}

export interface SepaMandateData {
  mandateReference: string;
  schemeType: SepaSchemeType;
  paymentType: SepaPaymentType;
  creditorName: string;
  creditorId: string;
  creditorAddress: string;
  debtorName: string;
  debtorDocNumber: string;
  debtorAddress: string;
  rawIban: string;
  formattedIban: string;
  bic: string;
  bankName: string;
  signCity: string;
  signDate: string;
  signDateFormatted: string;
  isB2B: boolean;
  legalDisclaimerEs: string;
}

export const SPANISH_BANKS: Record<string, SpanishBankInfo> = {
  "0182": {
    code: "0182",
    name: "Banco Bilbao Vizcaya Argentaria (BBVA), S.A.",
    commercialName: "BBVA",
    bic: "BBVAESMMXXX",
    website: "https://www.bbva.es",
  },
  "0049": {
    code: "0049",
    name: "Banco Santander, S.A.",
    commercialName: "Banco Santander",
    bic: "BSCHESMMXXX",
    website: "https://www.bancosantander.es",
  },
  "0081": {
    code: "0081",
    name: "Banco de Sabadell, S.A.",
    commercialName: "Banco Sabadell",
    bic: "BSABESBBXXX",
    website: "https://www.bancosabadell.com",
  },
  "2100": {
    code: "2100",
    name: "CaixaBank, S.A.",
    commercialName: "CaixaBank",
    bic: "CAIXESBBXXX",
    website: "https://www.caixabank.es",
  },
  "0128": {
    code: "0128",
    name: "Bankinter, S.A.",
    commercialName: "Bankinter",
    bic: "BKTRESMMXXX",
    website: "https://www.bankinter.com",
  },
  "0073": {
    code: "0073",
    name: "Open Bank (Openbank), S.A.",
    commercialName: "Openbank",
    bic: "OPENESMMXXX",
    website: "https://www.openbank.es",
  },
  "1465": {
    code: "1465",
    name: "ING Bank N.V. Sucursal en España",
    commercialName: "ING Direct",
    bic: "INGDESMMXXX",
    website: "https://www.ing.es",
  },
  "2080": {
    code: "2080",
    name: "Abanca Corporación Bancaria, S.A.",
    commercialName: "Abanca",
    bic: "CAGNESMMXXX",
    website: "https://www.abanca.com",
  },
  "2103": {
    code: "2103",
    name: "Unicaja Banco, S.A.",
    commercialName: "Unicaja Banco",
    bic: "UCJAES2MXXX",
    website: "https://www.unicajabanco.es",
  },
  "2095": {
    code: "2095",
    name: "Kutxabank, S.A.",
    commercialName: "Kutxabank",
    bic: "BAPVES2BXXX",
    website: "https://www.kutxabank.es",
  },
  "3058": {
    code: "3058",
    name: "Cajamar Caja Rural, Sociedad Cooperativa de Crédito",
    commercialName: "Cajamar",
    bic: "BCCMESMMXXX",
    website: "https://www.cajamar.es",
  },
  "0198": {
    code: "0198",
    name: "Banco Mediolanum, S.A.",
    commercialName: "Banco Mediolanum",
    bic: "MEDIESMMXXX",
    website: "https://www.bancomediolanum.es",
  },
  "0239": {
    code: "0239",
    name: "EVO Banco, S.A.",
    commercialName: "EVO Banco",
    bic: "EVOBESMMXXX",
    website: "https://www.evobanco.com",
  },
  "3159": {
    code: "3159",
    name: "Caixa Popular - Caixa Rural Coop. de Crèdit V.",
    commercialName: "Caixa Popular",
    bic: "POPCES22XXX",
    website: "https://www.caixapopular.es",
  },
  "3190": {
    code: "3190",
    name: "Caja Rural Central, S.C.C.",
    commercialName: "Caja Rural Central",
    bic: "CRCTES22XXX",
    website: "https://www.ruralcentral.es",
  },
  "0061": {
    code: "0061",
    name: "Banca March, S.A.",
    commercialName: "Banca March",
    bic: "BMRCESMMXXX",
    website: "https://www.bancamarch.es",
  },
  "0075": {
    code: "0075",
    name: "Banco Popular Español (Grupo Santander)",
    commercialName: "Banco Popular",
    bic: "POPRESMMXXX",
    website: "https://www.bancosantander.es",
  },
  "0138": {
    code: "0138",
    name: "Bankoa ABANCA",
    commercialName: "Bankoa",
    bic: "BKOAES22XXX",
    website: "https://www.bankoa.es",
  },
};

export function calculateSpanishControlDigits(
  bank: string,
  branch: string,
  account: string
): string {
  const b = bank.padStart(4, "0");
  const br = branch.padStart(4, "0");
  const acc = account.padStart(10, "0");

  const w1 = [4, 8, 5, 10, 9, 7, 3, 6];
  const digits1 = (b + br).split("").map(Number);
  let sum1 = 0;
  for (let i = 0; i < 8; i++) {
    sum1 += digits1[i] * w1[i];
  }
  let dc1 = 11 - (sum1 % 11);
  if (dc1 === 11) dc1 = 0;
  else if (dc1 === 10) dc1 = 1;

  const w2 = [1, 2, 4, 8, 5, 10, 9, 7, 3, 6];
  const digits2 = acc.split("").map(Number);
  let sum2 = 0;
  for (let i = 0; i < 10; i++) {
    sum2 += digits2[i] * w2[i];
  }
  let dc2 = 11 - (sum2 % 11);
  if (dc2 === 11) dc2 = 0;
  else if (dc2 === 10) dc2 = 1;

  return `${dc1}${dc2}`;
}

export function lookupSpanishBank(bankCode: string): SpanishBankInfo {
  const cleanCode = bankCode.padStart(4, "0");
  if (SPANISH_BANKS[cleanCode]) {
    return SPANISH_BANKS[cleanCode];
  }

  return {
    code: cleanCode,
    name: "Entidad Bancaria Española (" + cleanCode + ")",
    commercialName: "Banco " + cleanCode,
    bic: "",
    website: "https://www.bde.es",
  };
}

export function formatIbanDisplay(iban: string): string {
  const clean = iban.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (!clean) return "";
  const parts: string[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    parts.push(clean.slice(i, i + 4));
  }
  return parts.join(" ");
}

export function validateSpanishIban(iban: string, language: Language = "en"): IbanValidationResult {
  const clean = iban.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const errors = IBAN_ERROR_TEXT[language];

  if (!clean.startsWith("ES")) {
    return {
      rawIban: iban,
      normalizedIban: clean,
      isValid: false,
      errorMessage: errors.country,
    };
  }

  if (clean.length !== 24) {
    return {
      rawIban: iban,
      normalizedIban: clean,
      isValid: false,
      errorMessage: errors.length.replace("{count}", String(clean.length)),
    };
  }

  if (!/^[A-Z0-9]+$/.test(clean)) {
    return {
      rawIban: iban,
      normalizedIban: clean,
      isValid: false,
      errorMessage: errors.characters,
    };
  }

  const rearranged = clean.slice(4) + "1428" + clean.slice(2, 4);

  try {
    const numericBigInt = BigInt(rearranged);
    if (numericBigInt % 97n !== 1n) {
      return {
        rawIban: iban,
        normalizedIban: clean,
        isValid: false,
        errorMessage: errors.checksum,
      };
    }
  } catch {
    return {
      rawIban: iban,
      normalizedIban: clean,
      isValid: false,
      errorMessage: errors.checksumFailed,
    };
  }

  const bankCode = clean.slice(4, 8);
  const branchCode = clean.slice(8, 12);
  const controlDigits = clean.slice(12, 14);
  const accountNumber = clean.slice(14, 24);

  const bankInfo = lookupSpanishBank(bankCode);

  return {
    rawIban: iban,
    normalizedIban: clean,
    isValid: true,
    bankCode,
    branchCode,
    controlDigits,
    accountNumber,
    bankName: bankInfo.name,
    commercialBankName: bankInfo.commercialName,
    bic: bankInfo.bic,
  };
}

export function getDefaultUtilityItems(): UtilityItem[] {
  return [
    {
      id: "util-electric",
      category: "electricity",
      serviceName: "Electricity & Gas Supply",
      providerName: "Iberdrola Clientes, S.A.U.",
      creditorIdentifier: "ES08000A95748375",
      creditorAddress: "Plaza Euskadi 5, 48009 Bilbao, Bizkaia, España",
      contractReference: "CUPS-ES0021000012345678AB",
      estimatedMonthlyEur: 85,
      migrationStatus: "pending",
      assignedPartner: "Both",
      notes: "Direct debit for electricity supply (Iberdrola Plan Estable / PVPC).",
    },
    {
      id: "util-water",
      category: "water",
      serviceName: "Potable Water & Sewerage",
      providerName: "Aguas de Valencia, S.A. (EMIVASA)",
      creditorIdentifier: "ES14000A46011980",
      creditorAddress: "Gran Vía Marqués del Turia 19, 46005 València, España",
      contractReference: "CONTR-AGUA-VLC-2026",
      estimatedMonthlyEur: 35,
      migrationStatus: "pending",
      assignedPartner: "Both",
      notes: "Bimonthly municipal water supply invoice routed via SEPA.",
    },
    {
      id: "util-internet",
      category: "telecom",
      serviceName: "Fiber 1Gbps + 2x Mobile SIM",
      providerName: "Digi Spain Telecom, S.L.U.",
      creditorIdentifier: "ES35000B84798654",
      creditorAddress: "Calle Anabel Segura 11, 28108 Alcobendas, Madrid, España",
      contractReference: "DIGI-PRO-1G-VAL",
      estimatedMonthlyEur: 25,
      migrationStatus: "pending",
      assignedPartner: "Patryk",
      notes: "Ultra-fast symmetric fiber (1Gbps Smart) + 2 Spanish mobile lines.",
    },
    {
      id: "util-community",
      category: "community",
      serviceName: "Gastos de Comunidad (Building Fees)",
      providerName: "Comunidad de Propietarios",
      creditorIdentifier: "ES98ZZZ00000000",
      creditorAddress: "Carrer de València, 46006 València, España",
      contractReference: "COMUNIDAD-VLC-PTA4",
      estimatedMonthlyEur: 60,
      migrationStatus: "pending",
      assignedPartner: "Both",
      notes: "Building elevator, stairwell cleaning, and building facade maintenance.",
    },
    {
      id: "util-rent",
      category: "rent",
      serviceName: "Monthly Apartment Lease",
      providerName: "Arrendador / Alquiler de Vivienda",
      creditorIdentifier: "ES00000000000000",
      creditorAddress: "València, España",
      contractReference: "CONTRATO-ARRENDAMIENTO-2026",
      estimatedMonthlyEur: 1250,
      migrationStatus: "pending",
      assignedPartner: "Both",
      notes: "Primary monthly housing rent direct debit on 1st-5th of each month.",
    },
    {
      id: "util-insurance",
      category: "insurance",
      serviceName: "Tenant Home & Liability Policy",
      providerName: "Caser Seguros / Mapfre Hogar",
      creditorIdentifier: "ES92000A28013050",
      creditorAddress: "Avenida de Burgos 109, 28050 Madrid, España",
      contractReference: "POLIZA-HOGAR-VLC",
      estimatedMonthlyEur: 18,
      migrationStatus: "pending",
      assignedPartner: "Both",
      notes: "Tenant content insurance (€30k) + personal liability coverage.",
    },
  ];
}

export function calculateUtilityMigrationSummary(
  items: UtilityItem[],
  ibanValidation?: IbanValidationResult
): UtilityMigrationSummary {
  const totalServices = items.length;
  const migratedCount = items.filter((i) => i.migrationStatus === "migrated").length;
  const inProgressCount = items.filter((i) => i.migrationStatus === "mandate_sent").length;
  const pendingCount = items.filter((i) => i.migrationStatus === "pending").length;

  const progressPercentage =
    totalServices > 0 ? Math.round((migratedCount / totalServices) * 100) : 0;

  const totalMonthlyRecurringEur = items.reduce(
    (sum, i) => sum + (i.estimatedMonthlyEur || 0),
    0
  );
  const migratedMonthlyEur = items
    .filter((i) => i.migrationStatus === "migrated")
    .reduce((sum, i) => sum + (i.estimatedMonthlyEur || 0), 0);
  const pendingMonthlyEur = totalMonthlyRecurringEur - migratedMonthlyEur;

  const isIbanReady = ibanValidation ? ibanValidation.isValid : false;

  return {
    totalServices,
    migratedCount,
    inProgressCount,
    pendingCount,
    progressPercentage,
    totalMonthlyRecurringEur,
    migratedMonthlyEur,
    pendingMonthlyEur,
    isIbanReady,
  };
}

export function generateSepaMandate(input: SepaMandateInput): SepaMandateData {
  const validation = validateSpanishIban(input.iban);
  const formattedIban = formatIbanDisplay(input.iban);
  // Unknown stays empty so the printout shows a line to fill in, never a placeholder that looks real.
  const bic = input.bic || validation.bic || "";
  const bankName = input.bankName || validation.bankName || "";

  const signCity = input.signCity || "València";
  const signDate = input.signDate || new Date().toISOString().split("T")[0];

  const dateObj = new Date(signDate);
  const signDateFormatted = dateObj.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const isB2B = input.schemeType === "B2B";

  const legalDisclaimerEs = isB2B
    ? "Mediante la firma de esta orden de domiciliación B2B, el deudor autoriza (A) al acreedor a enviar instrucciones a la entidad del deudor para adeudar su cuenta y (B) a la entidad para efectuar los adeudos en su cuenta siguiendo las instrucciones del acreedor. El deudor no tiene derecho a que su entidad le reembolse una vez adeudada la cuenta, pero tiene derecho a exigir a su entidad que no adeude la cuenta hasta el día de la fecha de vencimiento."
    : "Mediante la firma de esta orden de domiciliación, el deudor autoriza (A) al acreedor a enviar instrucciones a la entidad del deudor para adeudar su cuenta y (B) a la entidad para efectuar los adeudos en su cuenta siguiendo las instrucciones del acreedor. Como parte de sus derechos, el deudor tiene derecho a ser reembolsado por su entidad de acuerdo con los términos y condiciones del contrato suscrito con la misma. Dichos reembolsos deben ser solicitados dentro de las 8 semanas siguientes a la fecha de adeudo en su cuenta.";

  return {
    mandateReference: input.mandateReference,
    schemeType: input.schemeType,
    paymentType: input.paymentType,
    creditorName: input.creditorName,
    creditorId: input.creditorId,
    creditorAddress: input.creditorAddress,
    debtorName: input.debtorName,
    debtorDocNumber: input.debtorDocNumber,
    debtorAddress: input.debtorAddress,
    rawIban: input.iban,
    formattedIban,
    bic,
    bankName,
    signCity,
    signDate,
    signDateFormatted,
    isB2B,
    legalDisclaimerEs,
  };
}
