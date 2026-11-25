import { describe, it, expect } from "vitest";
import {
  getDefaultApplicants,
  getDefaultPadronData,
  getDefaultEx18Data,
  validatePadronPrerequisites,
  validateEx18Prerequisites,
  validateDgtPrerequisites,
  getTasa790Checklist,
  calculateBureaucracyTimelineDeadlines,
  OFFICIAL_CITA_PREVIA_PORTALS,
  TASA_790_012_FEE_EUR,
} from "./cita_previa_dossier";

describe("Cita Previa Assistant & Padrón / EX-18 Dossier Generator", () => {
  describe("Default Data Generators", () => {
    it("returns default applicant profiles for Patryk and Marlena", () => {
      const applicants = getDefaultApplicants();
      expect(applicants).toHaveLength(2);
      expect(applicants[0].partnerKey).toBe("Patryk");
      expect(applicants[0].fullName).toBe("");
      expect(applicants[0].nationality).toBe("Polaca (UE)");
      expect(applicants[0].economicActivity).toBe("remote_b2b");
      expect(applicants[0].healthInsuranceProvider).toBe("NFZ (Polonia)");

      expect(applicants[1].partnerKey).toBe("Marlena");
      expect(applicants[1].nationality).toBe("Polaca (UE)");
      expect(applicants[1].docType).toBe("PASSPORT");
    });

    it("returns pre-configured Padron dossier data", () => {
      const padron = getDefaultPadronData();
      expect(padron.dwellingAddress).toBe("");
      expect(padron.landlordName).toBe("");
      expect(padron.submissionOffice).toContain("València");
      expect(padron.applicants).toHaveLength(2);
    });

    it("returns pre-configured EX-18 dossier for each partner", () => {
      const ex18Patryk = getDefaultEx18Data("Patryk");
      expect(ex18Patryk.applicant.partnerKey).toBe("Patryk");
      expect(ex18Patryk.submissionOffice).toContain("Valencia");
      expect(ex18Patryk.tasa790FeeEur).toBe(TASA_790_012_FEE_EUR);

      const ex18Marlena = getDefaultEx18Data("Marlena");
      expect(ex18Marlena.applicant.partnerKey).toBe("Marlena");
      expect(ex18Marlena.submissionOffice).toContain("Valencia");
    });
  });

  describe("Padrón Prerequisite Validation", () => {
    it("passes prerequisite check when all required data is provided", () => {
      const padron = {
        ...getDefaultPadronData(),
        dwellingAddress: "Carrer de Prova 1, 46001 València",
        landlordName: "Arrendador de Prova",
        leaseStartDate: "2026-12-01",
        leaseDurationMonths: 12,
        applicants: getDefaultApplicants().map((applicant) => ({ ...applicant, docNumber: "AA0000000" })),
      };
      const result = validatePadronPrerequisites(padron);
      expect(result.canProceed).toBe(true);
      expect(result.missingPrerequisites).toHaveLength(0);
      expect(result.blockerMessage).toBeUndefined();
    });

    it("fails prerequisite check when lease address or landlord is missing", () => {
      const invalidPadron = {
        ...getDefaultPadronData(),
        dwellingAddress: "",
        landlordName: "",
      };
      const result = validatePadronPrerequisites(invalidPadron);
      expect(result.canProceed).toBe(false);
      expect(result.missingPrerequisites).toContain("Domicilio / Dirección del Contrato de Arrendamiento");
      expect(result.missingPrerequisites).toContain("Datos del Propietario / Arrendador (Nombre e IBI)");
    });

    it("fails when no applicants are assigned", () => {
      const invalidPadron = {
        ...getDefaultPadronData(),
        applicants: [],
      };
      const result = validatePadronPrerequisites(invalidPadron);
      expect(result.canProceed).toBe(false);
      expect(result.missingPrerequisites).toContain("Al menos un solicitante empadronado con pasaporte en vigor");
    });
  });

  describe("NIE Verde / EX-18 Prerequisite Gating", () => {
    it("blocks EX-18 filing with a critical alert if Padron is pending/missing", () => {
      const ex18 = getDefaultEx18Data("Patryk");
      const result = validateEx18Prerequisites(ex18, "pending");

      expect(result.canProceed).toBe(false);
      expect(result.missingPrerequisites).toContain(
        "Certificado de Empadronamiento en Valencia (emitido hace menos de 3 meses)"
      );
      expect(result.blockerMessage).toContain("Padrón Municipal");
    });

    it("allows EX-18 filing when Padron is completed and financial + health criteria are met", () => {
      const ex18 = {
        ...getDefaultEx18Data("Patryk"),
        isPadronCompleted: true,
        padronIssuedDate: "2026-11-20",
        tasa790Status: "paid_at_bank" as const,
      };
      const result = validateEx18Prerequisites(ex18, "completed");

      expect(result.canProceed).toBe(true);
      expect(result.missingPrerequisites).toHaveLength(0);
    });

    it("fails if liquid funds are below the €7,200 threshold and no employment/B2B activity is verified", () => {
      const ex18 = {
        ...getDefaultEx18Data("Patryk"),
        isPadronCompleted: true,
        applicant: {
          ...getDefaultEx18Data("Patryk").applicant,
          economicActivity: "non_active" as const,
          liquidFundsEur: 3000, // Below €7,200
        },
      };
      const result = validateEx18Prerequisites(ex18, "completed");

      expect(result.canProceed).toBe(false);
      expect(result.missingPrerequisites).toContain(
        "Acreditación de medios económicos suficientes (mínimo legal €7.200 por persona o contrato B2B/empleo)"
      );
    });

    it("issues a non-blocking warning if Tasa 790-012 is not yet stamped/paid at bank", () => {
      const ex18 = {
        ...getDefaultEx18Data("Patryk"),
        isPadronCompleted: true,
        tasa790Status: "pending" as const,
      };
      const result = validateEx18Prerequisites(ex18, "completed");

      expect(result.canProceed).toBe(true);
      expect(result.warnings).toContain(
        "Tasa 790 Código 012 pendiente de pago en sucursal bancaria (€12.00)"
      );
    });
  });

  describe("DGT Vehicle Matriculation Prerequisite Gating", () => {
    it("blocks DGT filing if Padron is missing", () => {
      const result = validateDgtPrerequisites("pending", undefined, "2026-11-25");
      expect(result.canProceed).toBe(false);
      expect(result.blockerMessage).toContain("Padrón Municipal");
    });

    it("allows DGT filing when Padron is within the 60-day statutory exemption window", () => {
      const result = validateDgtPrerequisites("completed", "2026-11-20", "2026-12-05");
      expect(result.canProceed).toBe(true);
      expect(result.remainingExemptionDays).toBe(45);
    });

    it("warns if DGT 60-day statutory exemption window has expired", () => {
      const result = validateDgtPrerequisites("completed", "2026-09-01", "2026-11-20");
      expect(result.canProceed).toBe(false);
      expect(result.isExpired).toBe(true);
      expect(result.blockerMessage).toContain("60 días naturales");
    });
  });

  describe("Tasa 790 Código 012 Fee & Banking Checklist", () => {
    it("computes correct fee of €12 per applicant (€24 for 2 applicants)", () => {
      const singleChecklist = getTasa790Checklist(1);
      expect(singleChecklist.feePerApplicantEur).toBe(12.0);
      expect(singleChecklist.totalFeeEur).toBe(12.0);

      const dualChecklist = getTasa790Checklist(2);
      expect(dualChecklist.feePerApplicantEur).toBe(12.0);
      expect(dualChecklist.totalFeeEur).toBe(24.0);
      expect(dualChecklist.formCode).toBe("790-012");
      expect(dualChecklist.participatingBanks).toContain("BBVA");
      expect(dualChecklist.participatingBanks).toContain("CaixaBank");
      expect(dualChecklist.participatingBanks).toContain("Banco Santander");
    });

    it("contains structured 4-step banking procedure", () => {
      const checklist = getTasa790Checklist(2);
      expect(checklist.steps).toHaveLength(4);
      expect(checklist.steps[0].title).toContain("Fill in form 790-012");
      expect(checklist.steps[3].title).toContain("Comisaría");
    });
  });

  describe("Statutory Timeline Deadlines", () => {
    it("computes accurate deadline countdowns from arrival date", () => {
      const deadlines = calculateBureaucracyTimelineDeadlines(
        "2026-11-19",
        undefined,
        "2026-11-25"
      );

      expect(deadlines.daysSinceArrival).toBe(6);
      expect(deadlines.padronRemainingDays).toBe(24); // 30 - 6
      expect(deadlines.padronStatus).toBe("urgent"); // <= 25 & > 5
      expect(deadlines.ex18RemainingDays).toBe(84); // 90 - 6
      expect(deadlines.ex18Status).toBe("healthy");
    });

    it("computes DGT 60-day window from Padron completion date", () => {
      const deadlines = calculateBureaucracyTimelineDeadlines(
        "2026-11-19",
        "2026-11-21",
        "2026-11-25"
      );

      expect(deadlines.dgtRemainingDays).toBe(56); // 60 - 4
      expect(deadlines.dgtStatus).toBe("healthy");
    });

    it("flags critical countdown when less than 5 days remain", () => {
      const deadlines = calculateBureaucracyTimelineDeadlines(
        "2026-11-19",
        undefined,
        "2026-12-16"
      );

      expect(deadlines.padronRemainingDays).toBe(3); // 30 - 27
      expect(deadlines.padronStatus).toBe("critical");
    });
  });

  describe("Official Portal URLs", () => {
    it("contains valid https URLs for Valencia Sede and Policia Nacional", () => {
      expect(OFFICIAL_CITA_PREVIA_PORTALS.valenciaSedePadron).toMatch(/^https:\/\//);
      expect(OFFICIAL_CITA_PREVIA_PORTALS.policiaNacionalNieVerde).toMatch(/^https:\/\//);
      expect(OFFICIAL_CITA_PREVIA_PORTALS.tasa790012).toMatch(/^https:\/\//);
      expect(OFFICIAL_CITA_PREVIA_PORTALS.fnmtDigitalCert).toMatch(/^https:\/\//);
    });
  });
});
