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

function validateSolvency(pkg: any): { checks: PreflightCheckItem[]; title: string; authority: string; pages: number } {
  const input = pkg?.input || {};
  const metrics = pkg?.metrics || {};
  const patryk = input.patryk || {};
  const marlena = input.marlena || {};

  const checks: PreflightCheckItem[] = [
    {
      id: "solv-patryk-id",
      label: "Patryk Identity & Tax Document Number",
      passed: Boolean(patryk.taxId && patryk.taxId.trim().length > 0),
      critical: true,
      hint: "Specify Patryk's passport or NIF number in solvency profile.",
    },
    {
      id: "solv-marlena-id",
      label: "Marlena Identity & Tax Document Number",
      passed: Boolean(marlena.taxId && marlena.taxId.trim().length > 0),
      critical: true,
      hint: "Specify Marlena's passport or NIF number in solvency profile.",
    },
    {
      id: "solv-income",
      label: "Computable Net Monthly Household Income",
      passed: (metrics.totalEffectiveMonthlyIncomeEur || 0) > 0,
      critical: true,
      hint: "Demonstrable net income must exceed €0 for underwriting.",
    },
    {
      id: "solv-rent",
      label: "Target Monthly Rent Configured",
      passed: (input.targetMonthlyRentEur || 0) > 0,
      critical: true,
      hint: "Enter requested monthly rent amount in EUR.",
    },
    {
      id: "solv-dti",
      label: "DTI Solvency Ceiling (<= 35.0% ARAG / Caser limit)",
      passed: (metrics.dtiPercentage || 0) <= 35.0 && (metrics.dtiPercentage || 0) > 0,
      critical: false,
      hint: "High DTI may require additional bank guarantee or liquid reserves proof.",
    },
  ];

  return {
    checks,
    title: "Tenant Solvency Dossier (Seguro de Impago)",
    authority: "ARAG / Caser & ES Arrendamientos",
    pages: 1,
  };
}

function validateSip(data: any): { checks: PreflightCheckItem[]; title: string; authority: string; pages: number } {
  const applicant = data?.applicant || {};
  const center = data?.assignedHealthCenter || {};
  const doctor = data?.assignedDoctor || {};

  const checks: PreflightCheckItem[] = [
    {
      id: "sip-applicant-doc",
      label: "Applicant Identity & Passport / NIE Number",
      passed: Boolean(applicant.fullName && applicant.docNumber),
      critical: true,
      hint: "Applicant full name and official passport / NIE are required.",
    },
    {
      id: "sip-center-assigned",
      label: "Designated Valencia Health Center (Centro de Salud)",
      passed: Boolean(center.name && center.address),
      critical: true,
      hint: "Select the primary care clinic assigned to your residential barrio.",
    },
    {
      id: "sip-doctor-allocated",
      label: "Allocated Primary Care Doctor (M�dico de Cabecera)",
      passed: Boolean(doctor.fullName && doctor.collegiateNumber),
      critical: false,
      hint: "Select your designated family doctor from the available roster.",
    },
    {
      id: "sip-padron-prerequisite",
      label: "Empadronamiento Municipal Certificate Verified",
      passed: Boolean(data?.isPadronCompleted),
      critical: false,
      hint: "Empadronamiento (<90 days old) must be completed before official SIP desk submission",
    },
  ];

  return {
    checks,
    title: "SIP Public Healthcare & Doctor Onboarding Dossier",
    authority: "Conselleria de Sanitat Universal i Salut P�blica (GVA)",
    pages: 1,
  };
}

function validateSepa(mandate: any): { checks: PreflightCheckItem[]; title: string; authority: string; pages: number } {
  const ibanStr = String(mandate?.rawIban || mandate?.iban || mandate?.formattedIban || "").replace(/\s/g, "").toUpperCase();
  const isIbanValid = ibanStr.startsWith("ES") && ibanStr.length === 24;

  const checks: PreflightCheckItem[] = [
    {
      id: "sepa-iban-valid",
      label: "Spanish 24-character IBAN Format",
      passed: isIbanValid,
      critical: true,
      hint: "Provide a valid 24-character Spanish IBAN (ES...)",
    },
    {
      id: "sepa-debtor-info",
      label: "Debtor Name & DNI / NIE / Passport ID",
      passed: Boolean(mandate?.debtorName && mandate?.debtorDocNumber),
      critical: true,
      hint: "Debtor full name and identification document number are mandatory.",
    },
    {
      id: "sepa-creditor-info",
      label: "Creditor Identification & Service Provider CID",
      passed: Boolean(mandate?.creditorName && mandate?.creditorId),
      critical: true,
      hint: "Creditor name and SEPA Creditor Identifier must be filled.",
    },
    {
      id: "sepa-sign-metadata",
      label: "Authorization City & Signature Date",
      passed: Boolean(mandate?.signCity && mandate?.signDate),
      critical: false,
      hint: "Include signature location and date.",
    },
  ];

  return {
    checks,
    title: "SEPA Direct Debit Mandate (Orden de Domiciliaci�n)",
    authority: "European Payments Council & Banco de Espa�a",
    pages: 1,
  };
}

function validateRivia(data: any): { checks: PreflightCheckItem[]; title: string; authority: string; pages: number } {
  const owner = data?.owner || {};
  const pet = data?.pet || {};
  const clinic = data?.selectedClinic || {};
  const chipStr = String(pet.microchipNumber || "").replace(/\s/sg, "");
  const isMicrochip15Digits = /^[0-9]{15}$/.test(chipStr);

  const checks: PreflightCheckItem[] = [
    {
      id: "rivia-owner-id",
      label: "Owner Identity & Document Number",
      passed: Boolean(owner.fullName && owner.docNumber),
      critical: true,
      hint: "Owner full name and NIE/passport are required.",
    },
    {
      id: "rivia-pet-chip",
      label: "15-Digit ISO 11784/11785 Microchip ID",
      passed: isMicrochip15Digits,
      critical: true,
      hint: "Pet microchip must be a valid 15-digit ISO 11784/11785 number",
    },
    {
      id: "rivia-vet-clinic",
      label: "Authorized ICOVV Veterinary Clinic Selected",
      passed: Boolean(clinic.name && clinic.address),
      critical: true,
      hint: "Select an official participating veterinary clinic in Valencia.",
    },
    {
      id: "rivia-rabies-date",
      label: "Rabies Vaccination Compliance Date",
      passed: Boolean(pet.rabiesVaccinationDate),
      critical: false,
      hint: "Provide valid EU pet passport rabies vaccination date.",
    },
  ];

  return {
    checks,
    title: "RIVIA Companion Animal Registration (Ley 2/2023)",
    authority: "Conselleria d'Agricultura & ICOVV Val�ncia",
    pages: 1,
  };
}

function validateDgt(data: any): { checks: PreflightCheckItem[]; title: string; authority: string; pages: number } {
  const checks: PreflightCheckItem[] = [
    {
      id: "dgt-vin-plate",
      label: "Vehicle Chassis (VIN) & Polish License Plate",
      passed: Boolean(data?.vin && data?.licensePlate),
      critical: true,
      hint: "Enter the 17-character VIN and foreign registration plate.",
    },
    {
      id: "dgt-owner",
      label: "Owner Identification & NIE Document",
      passed: Boolean(data?.ownerFullName && data?.ownerDocNumber),
      critical: true,
      hint: "Vehicle owner full name and Spanish NIE / Passport required.",
    },
    {
      id: "dgt-itv",
      label: "ITV Homologation Station Assignment",
      passed: Boolean(data?.itvStationId),
      critical: false,
      hint: "Select ITV station for technical inspection.",
    },
  ];

  return {
    checks,
    title: "DGT Vehicle Matriculation & Modelo 06 Exemption",
    authority: "DGT & Agencia Tributaria (AEAT España)",
    pages: 1,
  };
}

function validateWarsawHandover(data: any): { checks: PreflightCheckItem[]; title: string; authority: string; pages: number } {
  const checks: PreflightCheckItem[] = [
    {
      id: "waw-address",
      label: "Warsaw Apartment Address & Tenant Details",
      passed: Boolean(data?.apartmentAddress && data?.tenantFullName),
      critical: true,
      hint: "Enter apartment address and tenant full name.",
    },
    {
      id: "waw-meters",
      label: "Utility Meter Readings (Electricity, Water, Heating)",
      passed: (data?.meterReadingsCount ?? 1) > 0,
      critical: true,
      hint: "Record meter values for official utility handoff.",
    },
    {
      id: "waw-keys",
      label: "Key Sets Inventory Count",
      passed: (data?.keySetsCount ?? 1) > 0,
      critical: false,
      hint: "Count and record all physical key sets.",
    },
  ];

  return {
    checks,
    title: "Warsaw Handover Protocol (Protok� zdawczo-odbiorczy)",
    authority: "Kodeks Cywilny Art. 675 (Polska)",
    pages: 2,
  };
}

function validateGeneric(dossierId: string, data: any): { checks: PreflightCheckItem[]; title: string; authority: string; pages: number } {
  const checks: PreflightCheckItem[] = [
    {
      id: "gen-data-present",
      label: "Document Payload Verification",
      passed: Boolean(data && Object.keys(data).length > 0),
      critical: true,
      hint: "Ensure document metadata is configured.",
    },
  ];

  return {
    checks,
    title: "Official Relocation Dossier (" + dossierId + ")",
    authority: "Generalitat Valenciana / Administraci�n P�blica",
    pages: 1,
  };
}

/**
 * Validates pre-flight readiness for any statutory relocation dossier.
 */
export function validateDocumentPreflight(
  dossierType: string,
  data: any
): DocumentPreflightResult {
  let spec: { checks: PreflightCheckItem[]; title: string; authority: string; pages: number };

  switch (dossierType) {
    case "solvency_dossier":
      spec = validateSolvency(data);
      break;
    case "sip_healthcare":
    case "sip_healthcare_dossier":
      spec = validateSip(data);
      break;
    case "sepa_mandate":
    case "sepa_migration":
      spec = validateSepa(data);
      break;
    case "rivia_registry":
    case "rivia_transfer":
      spec = validateRivia(data);
      break;
    case "dgt_matriculation":
      spec = validateDgt(data);
      break;
    case "warsaw_handover":
      spec = validateWarsawHandover(data);
      break;
    default:
      spec = validateGeneric(dossierType, data);
      break;
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  for (const check of spec.checks) {
    if (!check.passed) {
      if (check.critical) {
        errors.push(check.hint || check.label);
      } else {
        warnings.push(check.hint || check.label);
      }
    }
  }

  const passedCount = spec.checks.filter((c) => c.passed).length;
  const totalCount = Math.max(1, spec.checks.length);
  const readinessScore = Math.round((passedCount / totalCount) * 100);

  let status: "ready" | "incomplete" | "warning" = "ready";
  if (errors.length > 0) {
    status = "incomplete";
  } else if (warnings.length > 0) {
    status = "warning";
  }

  return {
    dossierId: dossierType,
    dossierTitle: spec.title,
    statutoryAuthority: spec.authority,
    isReady: errors.length === 0,
    status,
    readinessScore,
    errors,
    warnings,
    checks: spec.checks,
    pagesEstimate: spec.pages,
  };
}
