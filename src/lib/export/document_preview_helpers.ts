import type { Language } from "@/lib/i18n/translations";

/**
 * A4 Document Previewer & Pre-flight Verification Engine
 * Provides authentic A4 display scaling, zoom step state machines,
 * and statutory pre-flight data completeness validation across all relocation dossiers.
 */

export const A4_PAGE_WIDTH_PX = 794;
export const A4_PAGE_HEIGHT_PX = 1123;
export const ZOOM_PRESETS: readonly number[] = [0.5, 0.75, 1.0, 1.25, 1.5];
export const MIN_ZOOM_SCALE = 0.35;
export const MAX_ZOOM_SCALE = 2.0;

export type ZoomMode = number | "fit" | string;

export interface PreflightCheckItem {
  id: string;
  label: string;
  passed: boolean;
  critical: boolean;
  hint?: string;
}

export interface DocumentPreflightResult {
  dossierId: string;
  dossierTitle: string;
  statutoryAuthority: string;
  isReady: boolean;
  status: "ready" | "incomplete" | "warning";
  readinessScore: number;
  errors: string[];
  warnings: string[];
  checks: PreflightCheckItem[];
  pagesEstimate: number;
}
/**
 * Calculates exact CSS scale factor for A4 viewport.
 */
export function calculateA4Scale(
  containerWidthPx: number,
  zoom: ZoomMode,
  paddingPx = 32
): number {
  if (zoom === "fit") {
    const usableWidth = Math.max(100, containerWidthPx - paddingPx);
    const fitRatio = usableWidth / A4_PAGE_WIDTH_PX;
    return Math.min(1.0, Math.max(MIN_ZOOM_SCALE, fitRatio));
  }

  let numericZoom = typeof zoom === "number" ? zoom : parseFloat(zoom);
  if (isNaN(numericZoom)) {
    numericZoom = 1.0;
  }
  return Math.min(MAX_ZOOM_SCALE, Math.max(MIN_ZOOM_SCALE, numericZoom));
}

/**
 * Navigates to the next higher zoom preset.
 */
export function getNextZoomIn(currentZoom: number | "fit"): number {
  const current = typeof currentZoom === "number" ? currentZoom : 1.0;
  const next = ZOOM_PRESETS.find((z) => z > current + 0.01);
  return next !== undefined ? next : ZOOM_PRESETS[ZOOM_PRESETS.length - 1];
}

/**
 * Navigates to the next lower zoom preset.
 */
export function getNextZoomOut(currentZoom: number | "fit"): number {
  const current = typeof currentZoom === "number" ? currentZoom : 1.0;
  const reversed = [...ZOOM_PRESETS].reverse();
  const prev = reversed.find((z) => z < current - 0.01);
  return prev !== undefined ? prev : ZOOM_PRESETS[0];
}

/**
 * Formats a zoom value for UI badge display.
 */
export function formatZoomLabel(zoom: ZoomMode): string {
  if (zoom === "fit") return "Fit";
  const val = typeof zoom === "number" ? zoom : parseFloat(zoom);
  return isNaN(val) ? "100%" : Math.round(val * 100) + "%";
}

// ------------------------------------------------------------------------
// Pre-flight Validators per Dossier Type
// ------------------------------------------------------------------------

type DocumentKind = "solvency" | "sip" | "sepa" | "rivia" | "dgt" | "warsaw" | "generic";

interface PreflightRule {
  id: string;
  passed: boolean;
  critical: boolean;
}

interface PreflightSpec {
  kind: DocumentKind;
  rules: PreflightRule[];
  pages: number;
}

const DOCUMENT_TEXT: Record<Language, Record<DocumentKind, { title: string; authority: string }>> = {
  en: {
    solvency: { title: "Solvency summary for the landlord (Seguro de Impago)", authority: "Landlord and rent-guarantee insurer" },
    sip: { title: "SIP health card application", authority: "Valencian health service (Conselleria de Sanitat Universal i Salut Pública)" },
    sepa: { title: "SEPA direct debit mandate (Orden de Domiciliación)", authority: "Your bank and the company that collects the payments" },
    rivia: { title: "RIVIA pet registration (Ley 2/2023)", authority: "Vet clinic that registers the pet in RIVIA (ICOVV)" },
    dgt: { title: "Car registration in Spain (DGT and Modelo 06)", authority: "Spanish traffic office (DGT) and tax office (Agencia Tributaria)" },
    warsaw: { title: "Warsaw flat handover record (protokół zdawczo-odbiorczy)", authority: "Landlord and tenant of the Warsaw flat" },
    generic: { title: "Document", authority: "The office or person you give it to" },
  },
  pl: {
    solvency: { title: "Podsumowanie wypłacalności dla wynajmującego (Seguro de Impago)", authority: "Wynajmujący i ubezpieczyciel czynszu" },
    sip: { title: "Wniosek o kartę zdrowia SIP", authority: "Walencka służba zdrowia (Conselleria de Sanitat Universal i Salut Pública)" },
    sepa: { title: "Polecenie zapłaty SEPA (Orden de Domiciliación)", authority: "Twój bank i firma, która pobiera płatności" },
    rivia: { title: "Rejestracja zwierzęcia w RIVIA (Ley 2/2023)", authority: "Klinika weterynaryjna, która rejestruje zwierzę w RIVIA (ICOVV)" },
    dgt: { title: "Rejestracja auta w Hiszpanii (DGT i Modelo 06)", authority: "Hiszpański urząd ruchu drogowego (DGT) i urząd skarbowy (Agencia Tributaria)" },
    warsaw: { title: "Protokół zdawczo-odbiorczy mieszkania w Warszawie", authority: "Wynajmujący i najemca mieszkania w Warszawie" },
    generic: { title: "Dokument", authority: "Urząd lub osoba, której go przekazujesz" },
  },
};

const CHECK_TEXT: Record<Language, Record<string, { label: string; hint: string }>> = {
  en: {
    "solv-patryk-id": { label: "Patryk's passport or NIF number", hint: "Add Patryk's passport or NIF number in the documents for the landlord." },
    "solv-marlena-id": { label: "Marlena's passport or NIF number", hint: "Add Marlena's passport or NIF number in the documents for the landlord." },
    "solv-income": { label: "Monthly take-home income", hint: "Take-home income must be more than 0 €. Enter it in the documents for the landlord." },
    "solv-rent": { label: "Monthly rent", hint: "Enter the monthly rent in euros." },
    "solv-dti": { label: "Rent is 35% of income or less", hint: "Above 35%, the landlord or insurer may ask for a bank guarantee or proof of savings." },
    "sip-applicant-doc": { label: "Applicant's name and passport or NIE number", hint: "Enter the full name and the passport or NIE number." },
    "sip-center-assigned": { label: "Health centre (Centro de Salud)", hint: "Choose the health centre for your area." },
    "sip-doctor-allocated": { label: "Family doctor (Médico de Cabecera)", hint: "Choose a family doctor from the list." },
    "sip-padron-prerequisite": { label: "Padrón registration done", hint: "Register at the town hall (padrón) first. Bring a certificate less than 90 days old when you apply for SIP." },
    "sepa-iban-valid": { label: "Spanish IBAN (24 characters)", hint: "Enter a 24-character Spanish IBAN that starts with ES." },
    "sepa-debtor-info": { label: "Account holder's name and ID number", hint: "Enter the account holder's full name and DNI, NIE or passport number." },
    "sepa-creditor-info": { label: "Company that collects the payments and its SEPA ID", hint: "Enter the company name and its SEPA creditor identifier (CID)." },
    "sepa-sign-metadata": { label: "Place and date of signing", hint: "Add where and when you sign." },
    "rivia-owner-id": { label: "Owner's name and ID number", hint: "Enter the owner's full name and NIE or passport number." },
    "rivia-pet-chip": { label: "15-digit microchip number (ISO 11784/11785)", hint: "Enter the pet's microchip number: exactly 15 digits." },
    "rivia-vet-clinic": { label: "Vet clinic for the registration (ICOVV)", hint: "Choose a Valencia vet clinic that can register the pet in RIVIA." },
    "rivia-rabies-date": { label: "Rabies vaccination date", hint: "Enter the rabies vaccination date from the EU pet passport." },
    "dgt-vin-plate": { label: "Car VIN and current number plate", hint: "Enter the 17-character VIN and the current number plate." },
    "dgt-owner": { label: "Owner's name and NIE or passport", hint: "Enter the car owner's full name and NIE or passport number." },
    "dgt-itv": { label: "ITV inspection station", hint: "Choose the ITV station for the technical inspection." },
    "waw-address": { label: "Flat address and tenant's name", hint: "Enter the flat address and the tenant's full name." },
    "waw-meters": { label: "Meter readings (electricity, water, heating)", hint: "Write down the meter readings for the handover." },
    "waw-keys": { label: "Number of keys", hint: "Count every key, fob and remote you hand over." },
    "gen-data-present": { label: "Document details", hint: "Fill in the document details where you prepare it." },
  },
  pl: {
    "solv-patryk-id": { label: "Numer paszportu lub NIF Patryka", hint: "Dodaj numer paszportu lub NIF Patryka w dokumentach dla wynajmującego." },
    "solv-marlena-id": { label: "Numer paszportu lub NIF Marleny", hint: "Dodaj numer paszportu lub NIF Marleny w dokumentach dla wynajmującego." },
    "solv-income": { label: "Miesięczny dochód na rękę", hint: "Dochód na rękę musi być większy niż 0 €. Wpisz go w dokumentach dla wynajmującego." },
    "solv-rent": { label: "Miesięczny czynsz", hint: "Wpisz miesięczny czynsz w euro." },
    "solv-dti": { label: "Czynsz to najwyżej 35% dochodu", hint: "Powyżej 35% wynajmujący lub ubezpieczyciel może poprosić o gwarancję bankową lub dowód oszczędności." },
    "sip-applicant-doc": { label: "Imię i nazwisko oraz numer paszportu lub NIE", hint: "Wpisz imię i nazwisko oraz numer paszportu lub NIE." },
    "sip-center-assigned": { label: "Przychodnia (Centro de Salud)", hint: "Wybierz przychodnię dla swojej okolicy." },
    "sip-doctor-allocated": { label: "Lekarz rodzinny (Médico de Cabecera)", hint: "Wybierz lekarza rodzinnego z listy." },
    "sip-padron-prerequisite": { label: "Zameldowanie (padrón) gotowe", hint: "Najpierw zamelduj się w urzędzie miasta (padrón). Do wniosku o SIP zabierz zaświadczenie wydane w ciągu ostatnich 90 dni." },
    "sepa-iban-valid": { label: "Hiszpański IBAN (24 znaki)", hint: "Wpisz 24-znakowy hiszpański IBAN zaczynający się od ES." },
    "sepa-debtor-info": { label: "Imię i nazwisko oraz numer dokumentu posiadacza konta", hint: "Wpisz imię i nazwisko posiadacza konta oraz numer DNI, NIE lub paszportu." },
    "sepa-creditor-info": { label: "Firma, która pobiera płatności, i jej identyfikator SEPA", hint: "Wpisz nazwę firmy i jej identyfikator wierzyciela SEPA (CID)." },
    "sepa-sign-metadata": { label: "Miejsce i data podpisu", hint: "Dodaj, gdzie i kiedy podpisujesz." },
    "rivia-owner-id": { label: "Imię i nazwisko oraz numer dokumentu właściciela", hint: "Wpisz imię i nazwisko właściciela oraz numer NIE lub paszportu." },
    "rivia-pet-chip": { label: "15-cyfrowy numer mikroczipa (ISO 11784/11785)", hint: "Wpisz numer mikroczipa zwierzęcia: dokładnie 15 cyfr." },
    "rivia-vet-clinic": { label: "Klinika weterynaryjna do rejestracji (ICOVV)", hint: "Wybierz klinikę w Walencji, która może zarejestrować zwierzę w RIVIA." },
    "rivia-rabies-date": { label: "Data szczepienia przeciw wściekliźnie", hint: "Wpisz datę szczepienia przeciw wściekliźnie z paszportu zwierzęcia UE." },
    "dgt-vin-plate": { label: "VIN auta i obecny numer rejestracyjny", hint: "Wpisz 17-znakowy VIN i obecny numer rejestracyjny." },
    "dgt-owner": { label: "Imię i nazwisko właściciela oraz NIE lub paszport", hint: "Wpisz imię i nazwisko właściciela auta oraz numer NIE lub paszportu." },
    "dgt-itv": { label: "Stacja przeglądu ITV", hint: "Wybierz stację ITV do przeglądu technicznego." },
    "waw-address": { label: "Adres mieszkania oraz imię i nazwisko najemcy", hint: "Wpisz adres mieszkania oraz imię i nazwisko najemcy." },
    "waw-meters": { label: "Odczyty liczników (prąd, woda, ogrzewanie)", hint: "Zapisz odczyty liczników do protokołu." },
    "waw-keys": { label: "Liczba kluczy", hint: "Policz wszystkie klucze, chipy i piloty, które przekazujesz." },
    "gen-data-present": { label: "Dane dokumentu", hint: "Uzupełnij dane dokumentu tam, gdzie go przygotowujesz." },
  },
};

function validateSolvency(pkg: any): PreflightSpec {
  const input = pkg?.input || {};
  const metrics = pkg?.metrics || {};
  const patryk = input.patryk || {};
  const marlena = input.marlena || {};

  return {
    kind: "solvency",
    pages: 1,
    rules: [
      { id: "solv-patryk-id", passed: Boolean(patryk.taxId && patryk.taxId.trim().length > 0), critical: true },
      { id: "solv-marlena-id", passed: Boolean(marlena.taxId && marlena.taxId.trim().length > 0), critical: true },
      { id: "solv-income", passed: (metrics.totalEffectiveMonthlyIncomeEur || 0) > 0, critical: true },
      { id: "solv-rent", passed: (input.targetMonthlyRentEur || 0) > 0, critical: true },
      { id: "solv-dti", passed: (metrics.dtiPercentage || 0) <= 35.0 && (metrics.dtiPercentage || 0) > 0, critical: false },
    ],
  };
}

function validateSip(data: any): PreflightSpec {
  const applicant = data?.applicant || {};
  const center = data?.assignedHealthCenter || {};
  const doctor = data?.assignedDoctor || {};

  return {
    kind: "sip",
    pages: 1,
    rules: [
      { id: "sip-applicant-doc", passed: Boolean(applicant.fullName && applicant.docNumber), critical: true },
      { id: "sip-center-assigned", passed: Boolean(center.name && center.address), critical: true },
      { id: "sip-doctor-allocated", passed: Boolean(doctor.fullName && doctor.collegiateNumber), critical: false },
      { id: "sip-padron-prerequisite", passed: Boolean(data?.isPadronCompleted), critical: false },
    ],
  };
}

function validateSepa(mandate: any): PreflightSpec {
  const ibanStr = String(mandate?.rawIban || mandate?.iban || mandate?.formattedIban || "").replace(/\s/g, "").toUpperCase();
  const isIbanValid = ibanStr.startsWith("ES") && ibanStr.length === 24;

  return {
    kind: "sepa",
    pages: 1,
    rules: [
      { id: "sepa-iban-valid", passed: isIbanValid, critical: true },
      { id: "sepa-debtor-info", passed: Boolean(mandate?.debtorName && mandate?.debtorDocNumber), critical: true },
      { id: "sepa-creditor-info", passed: Boolean(mandate?.creditorName && mandate?.creditorId), critical: true },
      { id: "sepa-sign-metadata", passed: Boolean(mandate?.signCity && mandate?.signDate), critical: false },
    ],
  };
}

function validateRivia(data: any): PreflightSpec {
  const owner = data?.owner || {};
  const pet = data?.pet || {};
  const clinic = data?.selectedClinic || {};
  const chipStr = String(pet.microchipNumber || "").replace(/\s/sg, "");
  const isMicrochip15Digits = /^[0-9]{15}$/.test(chipStr);

  return {
    kind: "rivia",
    pages: 1,
    rules: [
      { id: "rivia-owner-id", passed: Boolean(owner.fullName && owner.docNumber), critical: true },
      { id: "rivia-pet-chip", passed: isMicrochip15Digits, critical: true },
      { id: "rivia-vet-clinic", passed: Boolean(clinic.name && clinic.address), critical: true },
      { id: "rivia-rabies-date", passed: Boolean(pet.rabiesVaccinationDate), critical: false },
    ],
  };
}

function validateDgt(data: any): PreflightSpec {
  return {
    kind: "dgt",
    pages: 1,
    rules: [
      { id: "dgt-vin-plate", passed: Boolean(data?.vin && data?.licensePlate), critical: true },
      { id: "dgt-owner", passed: Boolean(data?.ownerFullName && data?.ownerDocNumber), critical: true },
      { id: "dgt-itv", passed: Boolean(data?.itvStationId), critical: false },
    ],
  };
}

function validateWarsawHandover(data: any): PreflightSpec {
  const details = data?.details || {};

  return {
    kind: "warsaw",
    pages: 2,
    rules: [
      { id: "waw-address", passed: Boolean(details.propertyAddress && details.tenantName), critical: true },
      { id: "waw-meters", passed: (details.meters?.length ?? 1) > 0, critical: true },
      { id: "waw-keys", passed: (details.keys?.length ?? 1) > 0, critical: false },
    ],
  };
}

function validateGeneric(data: any): PreflightSpec {
  return {
    kind: "generic",
    pages: 1,
    rules: [{ id: "gen-data-present", passed: Boolean(data && Object.keys(data).length > 0), critical: true }],
  };
}

const VALIDATOR_BY_DOCUMENT_ID = new Map<string, (data: any) => PreflightSpec>([
  ["solvency_dossier", validateSolvency],
  ["sip_healthcare", validateSip],
  ["sip_healthcare_dossier", validateSip],
  ["sip_health", validateSip],
  ["sepa_mandate", validateSepa],
  ["sepa_migration", validateSepa],
  ["rivia_registry", validateRivia],
  ["rivia_transfer", validateRivia],
  ["rivia_pet_registry", validateRivia],
  ["dgt_matriculation", validateDgt],
  ["warsaw_handover", validateWarsawHandover],
]);

function findPreflightSpec(dossierType: string, data: any): PreflightSpec {
  return (VALIDATOR_BY_DOCUMENT_ID.get(dossierType) ?? validateGeneric)(data);
}

/**
 * Validates pre-flight readiness for any statutory relocation dossier.
 * Check labels and hints are written in the selected language; the pass/fail rules do not depend on it.
 */
export function validateDocumentPreflight(
  dossierType: string,
  data: any,
  language: Language = "en"
): DocumentPreflightResult {
  const spec = findPreflightSpec(dossierType, data);
  const checks: PreflightCheckItem[] = spec.rules.map((rule) => ({ ...rule, ...CHECK_TEXT[language][rule.id] }));
  const text = DOCUMENT_TEXT[language][spec.kind];

  const errors: string[] = [];
  const warnings: string[] = [];

  for (const check of checks) {
    if (!check.passed) {
      if (check.critical) {
        errors.push(check.hint || check.label);
      } else {
        warnings.push(check.hint || check.label);
      }
    }
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const totalCount = Math.max(1, checks.length);
  const readinessScore = Math.round((passedCount / totalCount) * 100);

  let status: "ready" | "incomplete" | "warning" = "ready";
  if (errors.length > 0) {
    status = "incomplete";
  } else if (warnings.length > 0) {
    status = "warning";
  }

  return {
    dossierId: dossierType,
    dossierTitle: text.title,
    statutoryAuthority: text.authority,
    isReady: errors.length === 0,
    status,
    readinessScore,
    errors,
    warnings,
    checks,
    pagesEstimate: spec.pages,
  };
}
