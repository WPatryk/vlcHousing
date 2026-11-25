import { describe, it, expect } from "vitest";
import {
  validateMicrochip,
  validateMicrochipFormat,
  calculateRiviaCountdown,
  calculateRiviaStatutoryCountdown,
  calculateRiviaFees,
  calculateRiviaRegistrationFees,
  validateRiviaPrerequisites,
  getRiviaChecklist,
  getRiviaTransferChecklist,
  getValenciaVeterinaryClinics,
  getCentralValenciaVetClinics,
  getDefaultRiviaDossier,
  riviaPetFrom,
  CENTRAL_VALENCIA_VET_CLINICS,
  RIVIA_STATUTORY_WINDOW_DAYS,
  RIVIA_VET_FEE_ESTIMATE_EUR,
  VALENCIA_CENSO_CANINO_FEE_EUR,
} from "./rivia_registry";

const TEST_CAT = { name: "Kot", chipNumber: "616093900123456", chipOn: "2026-06-10", rabiesOn: "2026-06-10", rabiesValidUntil: "2027-06-10", isRabiesBooster: true };

describe("RIVIA Registry Domain Calculator", () => {
  describe("Microchip Validation", () => {
    it("accepts valid 15-digit ISO 11784/11785 microchip", () => {
      expect(validateMicrochipFormat("616093900123456")).toBe(true);
      expect(validateMicrochipFormat("981098109810981")).toBe(true);
      expect(validateMicrochipFormat(" 616093900123456 ")).toBe(true);

      const res = validateMicrochip(" 616093900123456 ");
      expect(res.valid).toBe(true);
      expect(res.formatted).toBe("616093900123456");
      expect(res.error).toBeUndefined();
    });

    it("rejects invalid microchips with structured diagnostic error messages", () => {
      expect(validateMicrochipFormat("12345678901234")).toBe(false); // 14 digits
      expect(validateMicrochipFormat("1234567890123456")).toBe(false); // 16 digits
      expect(validateMicrochipFormat("61609390012345A")).toBe(false); // letters
      expect(validateMicrochipFormat("")).toBe(false);

      const emptyRes = validateMicrochip("");
      expect(emptyRes.valid).toBe(false);
      expect(emptyRes.error).toBe("Microchip number cannot be empty.");

      const nonDigitsRes = validateMicrochip("61609390012345A");
      expect(nonDigitsRes.valid).toBe(false);
      expect(nonDigitsRes.error).toBe("Microchip must contain digits only.");

      const shortRes = validateMicrochip("12345");
      expect(shortRes.valid).toBe(false);
      expect(shortRes.error).toBe("Microchip must be exactly 15 digits (got 5).");

      const longRes = validateMicrochip("1234567890123456");
      expect(longRes.valid).toBe(false);
      expect(longRes.error).toBe("Microchip must be exactly 15 digits (got 16).");

      // Non-string or null edge case
      // @ts-expect-error testing invalid input types
      const nullRes = validateMicrochip(null);
      expect(nullRes.valid).toBe(false);
    });
  });

  describe("30-Day Statutory Countdown", () => {
    const arrivalDate = "2026-11-19";

    it("evaluates healthy status on arrival date via calculateRiviaStatutoryCountdown", () => {
      const res = calculateRiviaStatutoryCountdown({
        arrivalDate,
        currentDate: "2026-11-19",
      });
      expect(res.daysElapsed).toBe(0);
      expect(res.daysRemaining).toBe(30);
      expect(res.percentageElapsed).toBe(0);
      expect(res.status).toBe("healthy");
      expect(res.isOverdue).toBe(false);
      expect(res.deadlineDate).toBe("2026-12-19");
      expect(res.totalWindowDays).toBe(RIVIA_STATUTORY_WINDOW_DAYS);
    });

    it("evaluates healthy status on arrival date via calculateRiviaCountdown interface", () => {
      const res = calculateRiviaCountdown(arrivalDate, "2026-11-19");
      expect(res.daysElapsed).toBe(0);
      expect(res.daysRemaining).toBe(30);
      expect(res.status).toBe("healthy");
      expect(res.isOverdue).toBe(false);
    });

    it("evaluates future arrival date gracefully", () => {
      const res = calculateRiviaCountdown("2026-12-01", "2026-11-19");
      expect(res.daysElapsed).toBe(0);
      expect(res.daysRemaining).toBe(30);
      expect(res.percentageElapsed).toBe(0);
      expect(res.status).toBe("healthy");
      expect(res.isOverdue).toBe(false);
    });

    it("evaluates urgent status when 10 days remain", () => {
      const res = calculateRiviaCountdown(arrivalDate, "2026-12-09");
      expect(res.daysElapsed).toBe(20);
      expect(res.daysRemaining).toBe(10);
      expect(res.status).toBe("urgent");
      expect(res.isOverdue).toBe(false);
      expect(res.actionRequired).toContain("Urgent");
    });

    it("evaluates critical status when <= 5 days remain", () => {
      const res = calculateRiviaCountdown(arrivalDate, "2026-12-15");
      expect(res.daysElapsed).toBe(26);
      expect(res.daysRemaining).toBe(4);
      expect(res.status).toBe("critical");
      expect(res.isOverdue).toBe(false);
      expect(res.actionRequired).toContain("Critical deadline");
    });

    it("evaluates expired status when 30-day window has passed", () => {
      const res = calculateRiviaCountdown(arrivalDate, "2026-12-25");
      expect(res.daysElapsed).toBe(36);
      expect(res.daysRemaining).toBe(0);
      expect(res.status).toBe("expired");
      expect(res.isOverdue).toBe(true);
      expect(res.actionRequired).toContain("expired");
    });

    it("evaluates completed status when registration date is recorded", () => {
      const res = calculateRiviaStatutoryCountdown({
        arrivalDate,
        currentDate: "2026-12-25",
        registrationCompletedDate: "2026-11-25",
      });
      expect(res.status).toBe("completed");
      expect(res.daysRemaining).toBe(0);
      expect(res.percentageElapsed).toBe(100);
      expect(res.isOverdue).toBe(false);
      expect(res.actionRequired).toContain("completed");
    });

    it("uses today's date when currentDate is omitted", () => {
      const res = calculateRiviaCountdown("2026-01-01");
      expect(res.deadlineDate).toBe("2026-01-31");
      expect(typeof res.daysElapsed).toBe("number");
    });
  });

  describe("Fee Breakdown", () => {
    it("calculates combined fee with municipal census", () => {
      const fees = calculateRiviaFees(true);
      expect(fees.veterinaryRiviaFeeEur).toBe(RIVIA_VET_FEE_ESTIMATE_EUR);
      expect(fees.municipalCensoFeeEur).toBe(VALENCIA_CENSO_CANINO_FEE_EUR);
      expect(fees.totalEstimatedFeeEur).toBe(39.43);

      const feesAlias = calculateRiviaRegistrationFees(true);
      expect(feesAlias).toEqual(fees);
    });

    it("calculates vet-only fee when municipal census is excluded", () => {
      const fees = calculateRiviaFees(false);
      expect(fees.veterinaryRiviaFeeEur).toBe(25.0);
      expect(fees.municipalCensoFeeEur).toBe(0);
      expect(fees.totalEstimatedFeeEur).toBe(25.0);
    });

    it("defaults to including municipal census if parameter is omitted", () => {
      const fees = calculateRiviaFees();
      expect(fees.totalEstimatedFeeEur).toBe(39.43);
    });
  });

  describe("Prerequisite Validation", () => {
    it("validates fully compliant canonical dossier", () => {
      const dossier = getDefaultRiviaDossier("Marlena", "2026-12-30", TEST_CAT);
      dossier.pet.passportNumber = "PL-0192837";
      const res = validateRiviaPrerequisites(dossier);
      expect(res.canProceed).toBe(true);
      expect(res.missingFields.length).toBe(0);
      expect(res.warnings.length).toBe(1); // Pending empadronamiento notice
      expect(res.blockerMessage).toBeUndefined();
    });

    it("has 0 warnings when empadronamiento is already obtained", () => {
      const dossier = getDefaultRiviaDossier("Marlena", "2026-12-30", TEST_CAT);
      dossier.hasEmpadronamiento = true;
      dossier.pet.passportNumber = "PL-0192837";
      const res = validateRiviaPrerequisites(dossier);
      expect(res.canProceed).toBe(true);
      expect(res.warnings.length).toBe(0);
    });

    it("flags missing microchip, passport, and owner contact as blockers", () => {
      const dossier = getDefaultRiviaDossier("Patryk", "2026-12-30", TEST_CAT);
      dossier.pet.microchipNumber = "invalid";
      dossier.pet.passportNumber = "";
      dossier.owner.docNumber = "";
      dossier.owner.phone = "";
      dossier.owner.addressValencia = "";

      const res = validateRiviaPrerequisites(dossier);
      expect(res.canProceed).toBe(false);
      expect(res.missingFields.length).toBe(5);
      expect(res.blockerMessage).toBeDefined();
    });
  });

  describe("Checklist & Clinic Directory", () => {
    it("generates 7 sequential administrative steps via getRiviaChecklist and getRiviaTransferChecklist", () => {
      const steps = getRiviaChecklist();
      expect(steps.length).toBe(7);
      expect(steps[0].id).toBe("step-chip-scan");
      expect(steps[6].id).toBe("step-municipal-censo");

      const transferSteps = getRiviaTransferChecklist();
      expect(transferSteps).toEqual(steps);
    });

    it("handles status string in getRiviaChecklist", () => {
      const completedSteps = getRiviaChecklist("completed");
      expect(completedSteps[0].isCompleted).toBe(true);
      expect(completedSteps[5].isCompleted).toBe(true);

      const healthySteps = getRiviaChecklist("healthy");
      expect(healthySteps[0].isCompleted).toBe(false);
    });

    it("retrieves veterinary clinics and filters by district via getValenciaVeterinaryClinics", () => {
      const allClinics = getValenciaVeterinaryClinics();
      expect(allClinics.length).toBe(CENTRAL_VALENCIA_VET_CLINICS.length);

      const ruzafaClinics = getValenciaVeterinaryClinics("Ruzafa");
      expect(ruzafaClinics.length).toBeGreaterThan(0);
      expect(ruzafaClinics.every((c) => c.district.includes("Ruzafa"))).toBe(true);

      const allExplicit = getCentralValenciaVetClinics("all");
      expect(allExplicit.length).toBe(CENTRAL_VALENCIA_VET_CLINICS.length);

      const emptyClinics = getValenciaVeterinaryClinics("NonExistentDistrict");
      expect(emptyClinics.length).toBe(0);
    });

    it("provides default dossiers for Patryk and Marlena with the saved cat and blanks for what Casita does not store", () => {
      const patrykDossier = getDefaultRiviaDossier("Patryk", "2026-12-30", TEST_CAT);
      const marlenaDossier = getDefaultRiviaDossier("Marlena", "2026-12-30", TEST_CAT);

      expect(patrykDossier.owner.fullName).toBe("Patryk Wieczorek");
      expect(patrykDossier.owner.docNumber).toBe("EA7291048");
      expect(marlenaDossier.owner.fullName).toBe("Marlena");
      expect(marlenaDossier.owner.docNumber).toBe("EK4829104");

      expect(marlenaDossier.pet).toMatchObject({ name: "Kot", species: "Felina", microchipNumber: "616093900123456", microchipImplantDate: "2026-06-10", passportNumber: "", breed: "" });
      expect(riviaPetFrom()).toMatchObject({ name: "", microchipNumber: "", rabiesVaccinationDate: "" });
    });
  });
});
