import { describe, it, expect } from "vitest";
import {
  getValenciaHealthCenters,
  findHealthCenterByNeighborhood,
  getAvailableDoctors,
  getSipEntitlementChecklist,
  validateSipPrerequisites,
  getDefaultSipDossier,
  generateSipReferenceCode,
  SipDossierData,
} from "./sip_healthcare";

describe("Valencia Health Centers Directory (Centros de Salud)", () => {
  it("should return the list of primary health centers in Valencia", () => {
    const centers = getValenciaHealthCenters();
    expect(centers.length).toBeGreaterThanOrEqual(6);

    const ruzafa = centers.find((c) => c.id === "cs-ruzafa");
    expect(ruzafa).toBeDefined();
    expect(ruzafa?.name).toContain("Ruzafa");
    expect(ruzafa?.address).toBe("Carrer del Pintor Salvador Abril 51, 46005 València");
    expect(ruzafa?.emergencyPointPac.has24hEmergency).toBe(true);
    expect(ruzafa?.referenceHospital).toBe("Hospital Universitari i Politècnic La Fe");
    expect(ruzafa?.availableDoctors.length).toBeGreaterThan(0);
  });

  it("should find health center by neighborhood name or postal code", () => {
    // Ruzafa variants
    expect(findHealthCenterByNeighborhood("Ruzafa").id).toBe("cs-ruzafa");
    expect(findHealthCenterByNeighborhood("Russafa").id).toBe("cs-ruzafa");
    expect(findHealthCenterByNeighborhood("46005").id).toBe("cs-ruzafa");
    expect(findHealthCenterByNeighborhood("L'Eixample").id).toBe("cs-ruzafa");

    // Botànic variants
    expect(findHealthCenterByNeighborhood("Botànic").id).toBe("cs-guillem-de-castro");
    expect(findHealthCenterByNeighborhood("El Botanic").id).toBe("cs-guillem-de-castro");
    expect(findHealthCenterByNeighborhood("Ciutat Vella").id).toBe("cs-guillem-de-castro");
    expect(findHealthCenterByNeighborhood("46003").id).toBe("cs-guillem-de-castro");

    // Benimaclet
    expect(findHealthCenterByNeighborhood("Benimaclet").id).toBe("cs-benimaclet");
    expect(findHealthCenterByNeighborhood("46020").id).toBe("cs-benimaclet");

    // Pla del Real / Mestalla
    expect(findHealthCenterByNeighborhood("Pla del Real").id).toBe("cs-chile");
    expect(findHealthCenterByNeighborhood("Mestalla").id).toBe("cs-chile");
    expect(findHealthCenterByNeighborhood("46021").id).toBe("cs-chile");

    // Patraix / Arrancapins
    expect(findHealthCenterByNeighborhood("Patraix").id).toBe("cs-padre-jofre");
    expect(findHealthCenterByNeighborhood("Arrancapins").id).toBe("cs-padre-jofre");
    expect(findHealthCenterByNeighborhood("46007").id).toBe("cs-padre-jofre");

    // Unknown falls back gracefully to default
    expect(findHealthCenterByNeighborhood("NonExistentZone").id).toBe("cs-ruzafa");
  });

  it("should return available primary care doctors for a health center", () => {
    const doctors = getAvailableDoctors("cs-ruzafa");
    expect(doctors.length).toBeGreaterThan(0);
    expect(doctors[0]).toHaveProperty("collegiateNumber");
    expect(doctors[0]).toHaveProperty("fullName");
    expect(doctors[0]).toHaveProperty("specialty");
    expect(doctors[0]).toHaveProperty("shift");
  });

  it("should return empty array for invalid health center id", () => {
    const doctors = getAvailableDoctors("invalid-id");
    expect(doctors).toEqual([]);
  });
});

describe("SIP Entitlement Pathways & Checklists (S1 vs Alta Autónomo)", () => {
  it("should return detailed step-by-step checklist for Spanish Social Security (Alta Autónomo)", () => {
    const checklist = getSipEntitlementChecklist("alta_autonomo");
    expect(checklist.pathway).toBe("alta_autonomo");
    expect(checklist.title).toContain("Autónomo");
    expect(checklist.steps.length).toBeGreaterThanOrEqual(4);
    expect(checklist.requiredDocuments.length).toBeGreaterThanOrEqual(4);
    expect(checklist.steps.some((s) => s.title.includes("NAF") || s.description.includes("Seguridad Social"))).toBe(true);
    expect(checklist.authority).toContain("INSS");
  });

  it("should return detailed step-by-step checklist for Polish NFZ Form S1 cross-border entitlement", () => {
    const checklist = getSipEntitlementChecklist("s1_polish_nfz");
    expect(checklist.pathway).toBe("s1_polish_nfz");
    expect(checklist.title).toContain("S1");
    expect(checklist.steps.length).toBeGreaterThanOrEqual(4);
    expect(checklist.requiredDocuments.length).toBeGreaterThanOrEqual(4);
    expect(checklist.steps.some((s) => s.description.includes("NFZ") || s.title.includes("NFZ"))).toBe(true);
    expect(checklist.steps.some((s) => s.description.includes("CAISS") || s.title.includes("INSS"))).toBe(true);
  });
});

describe("Prerequisite Gating Validator (validateSipPrerequisites)", () => {
  it("should approve application when all prerequisites are met with Alta Autónomo", () => {
    const dossier: SipDossierData = getDefaultSipDossier("Patryk", "alta_autonomo");
    dossier.isPadronCompleted = true;
    dossier.padronIssuedDate = "2026-11-21";
    dossier.applicant.docNumber = "AA0000000";
    dossier.socialSecurityNumber = "460000000000";
    dossier.hasInssEntitlementCert = true;

    const result = validateSipPrerequisites(dossier, "2026-12-01");
    expect(result.canProceed).toBe(true);
    expect(result.missingPrerequisites).toHaveLength(0);
    expect(result.blockerMessage).toBeUndefined();
  });

  it("should approve application when all prerequisites are met with S1 Form", () => {
    const dossier: SipDossierData = getDefaultSipDossier("Marlena", "s1_polish_nfz");
    dossier.isPadronCompleted = true;
    dossier.padronIssuedDate = "2026-11-21";
    dossier.applicant.docNumber = "AA0000000";
    dossier.s1FormCertificateNumber = "S1-TEST-0001";
    dossier.isS1ValidatedByInss = true;

    const result = validateSipPrerequisites(dossier, "2026-12-01");
    expect(result.canProceed).toBe(true);
    expect(result.missingPrerequisites).toHaveLength(0);
  });

  it("counts a finished padrón as met when its issue date is not stored", () => {
    const dossier: SipDossierData = getDefaultSipDossier("Patryk", "alta_autonomo");
    dossier.isPadronCompleted = true;

    const result = validateSipPrerequisites(dossier, "2026-12-01");
    expect(result.missingPrerequisites.some((m) => m.toLowerCase().includes("empadronamiento"))).toBe(false);
    expect(result.blockerMessage).toBeUndefined();
  });

  it("should block application when Empadronamiento is missing", () => {
    const dossier: SipDossierData = getDefaultSipDossier("Patryk", "alta_autonomo");
    dossier.isPadronCompleted = false;
    dossier.padronIssuedDate = undefined;

    const result = validateSipPrerequisites(dossier, "2026-12-01");
    expect(result.canProceed).toBe(false);
    expect(result.missingPrerequisites.some((m) => m.toLowerCase().includes("empadronamiento"))).toBe(true);
    expect(result.blockerMessage).toBeDefined();
    expect(result.blockerMessage).toContain("Empadronamiento");
  });

  it("should block application when Empadronamiento is older than 90 days (> 3 months)", () => {
    const dossier: SipDossierData = getDefaultSipDossier("Patryk", "alta_autonomo");
    dossier.isPadronCompleted = true;
    dossier.padronIssuedDate = "2026-06-01"; // > 90 days from Dec 2026

    const result = validateSipPrerequisites(dossier, "2026-12-01");
    expect(result.canProceed).toBe(false);
    expect(result.missingPrerequisites.some((m) => m.toLowerCase().includes("3 months"))).toBe(true);
  });

  it("should block application when missing identity document number", () => {
    const dossier: SipDossierData = getDefaultSipDossier("Patryk", "alta_autonomo");
    dossier.isPadronCompleted = true;
    dossier.padronIssuedDate = "2026-11-21";
    dossier.applicant.docNumber = "";

    const result = validateSipPrerequisites(dossier, "2026-12-01");
    expect(result.canProceed).toBe(false);
    expect(result.missingPrerequisites.some((m) => m.toLowerCase().includes("pasaporte") || m.toLowerCase().includes("nie"))).toBe(true);
  });

  it("should require NAF or INSS certificate when pathway is Alta Autónomo", () => {
    const dossier: SipDossierData = getDefaultSipDossier("Patryk", "alta_autonomo");
    dossier.isPadronCompleted = true;
    dossier.padronIssuedDate = "2026-11-21";
    dossier.socialSecurityNumber = "";
    dossier.hasInssEntitlementCert = false;

    const result = validateSipPrerequisites(dossier, "2026-12-01");
    expect(result.canProceed).toBe(false);
    expect(result.missingPrerequisites.some((m) => m.toLowerCase().includes("seguridad social") || m.toLowerCase().includes("naf"))).toBe(true);
  });

  it("should require S1 certificate number and INSS validation when pathway is S1 Polish NFZ", () => {
    const dossier: SipDossierData = getDefaultSipDossier("Marlena", "s1_polish_nfz");
    dossier.isPadronCompleted = true;
    dossier.padronIssuedDate = "2026-11-21";
    dossier.s1FormCertificateNumber = "";
    dossier.isS1ValidatedByInss = false;

    const result = validateSipPrerequisites(dossier, "2026-12-01");
    expect(result.canProceed).toBe(false);
    expect(result.missingPrerequisites.some((m) => m.toLowerCase().includes("s1"))).toBe(true);
  });
});

describe("Default SIP Dossier Builder & Reference Generator", () => {
  it("should generate default dossier for Patryk with proper defaults", () => {
    const dossier = getDefaultSipDossier("Patryk", "alta_autonomo");
    expect(dossier.applicant.fullName).toBe("");
    expect(dossier.applicant.partnerKey).toBe("Patryk");
    expect(dossier.coveragePathway).toBe("alta_autonomo");
    expect(dossier.assignedHealthCenter.id).toBe("cs-ruzafa");
    expect(dossier.assignedDoctor).toBeDefined();
    expect(dossier.officialFormCode).toContain("SIP");
  });

  it("should generate default dossier for Marlena with proper defaults", () => {
    const dossier = getDefaultSipDossier("Marlena", "s1_polish_nfz");
    expect(dossier.applicant.partnerKey).toBe("Marlena");
    expect(dossier.coveragePathway).toBe("s1_polish_nfz");
    expect(dossier.assignedHealthCenter.id).toBe("cs-ruzafa");
  });

  it("should format consistent SIP reference codes", () => {
    const ref = generateSipReferenceCode("2026-11-20");
    expect(ref).toBe("VLC-SIP-20261120");
  });
});
