import { describe, it, expect } from "vitest";
import {
  validateMicrochipFormat,
  calculateRiviaStatutoryCountdown,
  calculateRiviaRegistrationFees,
  validateRiviaPrerequisites,
  getRiviaTransferChecklist,
  getCentralValenciaVetClinics,
  getDefaultRiviaDossier,
  riviaPetFrom,
  CENTRAL_VALENCIA_VET_CLINICS,
  RIVIA_VET_FEE_ESTIMATE_EUR,
} from "./rivia_registry";

const OWNER_CONTACT = { docNumber: "EA0000001", phone: "+34 600 000 001", addressValencia: "Carrer de Prova 1" };

const TEST_CAT = { name: "Kot", chipNumber: "616093900123456", chipOn: "2026-06-10", rabiesOn: "2026-06-10", rabiesValidUntil: "2027-06-10", isRabiesBooster: true };

describe("RIVIA Registry Domain Calculator", () => {
  describe("Microchip Validation", () => {
    it("accepts valid 15-digit ISO 11784/11785 microchip", () => {
      expect(validateMicrochipFormat("616093900123456")).toBe(true);
      expect(validateMicrochipFormat("981098109810981")).toBe(true);
      expect(validateMicrochipFormat(" 616093900123456 ")).toBe(true);
    });

    it("rejects invalid microchips", () => {
      expect(validateMicrochipFormat("12345678901234")).toBe(false); // 14 digits
      expect(validateMicrochipFormat("1234567890123456")).toBe(false); // 16 digits
      expect(validateMicrochipFormat("61609390012345A")).toBe(false); // letters
      expect(validateMicrochipFormat("")).toBe(false);
    });
  });

  describe("30-Day Statutory Countdown", () => {
    const arrivalDate = "2026-11-19";

    it("evaluates healthy status on arrival date via calculateRiviaStatutoryCountdown", () => {
      const res = calculateRiviaStatutoryCountdown({
        arrivalDate,
        currentDate: "2026-11-19",
      });
      expect(res.daysRemaining).toBe(30);
      expect(res.percentageElapsed).toBe(0);
      expect(res.status).toBe("healthy");
      expect(res.deadlineDate).toBe("2026-12-19");
    });

    it("evaluates future arrival date gracefully", () => {
      const res = calculateRiviaStatutoryCountdown({ arrivalDate: "2026-12-01", currentDate: "2026-11-19" });
      expect(res.daysRemaining).toBe(30);
      expect(res.percentageElapsed).toBe(0);
      expect(res.status).toBe("healthy");
    });

    it("evaluates urgent status when 10 days remain", () => {
      const res = calculateRiviaStatutoryCountdown({ arrivalDate, currentDate: "2026-12-09" });
      expect(res.daysRemaining).toBe(10);
      expect(res.status).toBe("urgent");
    });

    it("evaluates critical status when <= 5 days remain", () => {
      const res = calculateRiviaStatutoryCountdown({ arrivalDate, currentDate: "2026-12-15" });
      expect(res.daysRemaining).toBe(4);
      expect(res.status).toBe("critical");
    });

    it("evaluates expired status when 30-day window has passed", () => {
      const res = calculateRiviaStatutoryCountdown({ arrivalDate, currentDate: "2026-12-25" });
      expect(res.daysRemaining).toBe(0);
      expect(res.status).toBe("expired");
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
    });

    it("uses today's date when currentDate is omitted", () => {
      const res = calculateRiviaStatutoryCountdown({ arrivalDate: "2026-01-01" });
      expect(res.deadlineDate).toBe("2026-01-31");
    });
  });

  describe("Fee Breakdown", () => {
    it("charges only the vet registration for a cat, with no city dog register fee", () => {
      expect(calculateRiviaRegistrationFees()).toEqual({ veterinaryRiviaFeeEur: RIVIA_VET_FEE_ESTIMATE_EUR, totalEstimatedFeeEur: 25.0 });
    });
  });

  describe("Prerequisite Validation", () => {
    it("validates fully compliant canonical dossier", () => {
      const dossier = getDefaultRiviaDossier("2026-12-30", TEST_CAT);
      dossier.pet.passportNumber = "PL-0192837";
      Object.assign(dossier.owner, OWNER_CONTACT);
      const res = validateRiviaPrerequisites(dossier);
      expect(res.warnings.length).toBe(1); // Pending empadronamiento notice
    });

    it("has 0 warnings when empadronamiento is already obtained", () => {
      const dossier = getDefaultRiviaDossier("2026-12-30", TEST_CAT);
      dossier.hasEmpadronamiento = true;
      dossier.pet.passportNumber = "PL-0192837";
      Object.assign(dossier.owner, OWNER_CONTACT);
      const res = validateRiviaPrerequisites(dossier);
      expect(res.warnings.length).toBe(0);
    });
  });

  describe("Checklist & Clinic Directory", () => {
    it("generates 6 sequential administrative steps via getRiviaTransferChecklist, ending with the DIRA", () => {
      const steps = getRiviaTransferChecklist();
      expect(steps.length).toBe(6);
      expect(steps[0].id).toBe("step-chip-scan");
      expect(steps[5].id).toBe("step-receive-dira");
    });

    it("names every step office in Polish on the Polish checklist, keeping proper names", () => {
      expect(getRiviaTransferChecklist("pl").map((step) => step.authority)).toEqual([
        "Współpracująca klinika weterynaryjna (ICOVV)",
        "Urzędowa kontrola weterynaryjna UE",
        "Operator bazy RIVIA",
        "Consell Valencià de Col·legis Veterinaris (CVCV)",
        "Platforma RIVIA (https://www.rivia.org)",
        "Generalitat Valenciana & CVCV",
      ]);
    });

    it("retrieves veterinary clinics and filters by district via getCentralValenciaVetClinics", () => {
      const allClinics = getCentralValenciaVetClinics();
      expect(allClinics.length).toBe(CENTRAL_VALENCIA_VET_CLINICS.length);

      const ruzafaClinics = getCentralValenciaVetClinics("Ruzafa");
      expect(ruzafaClinics.length).toBeGreaterThan(0);
      expect(ruzafaClinics.every((c) => c.district.includes("Ruzafa"))).toBe(true);

      const allExplicit = getCentralValenciaVetClinics("all");
      expect(allExplicit.length).toBe(CENTRAL_VALENCIA_VET_CLINICS.length);

      const emptyClinics = getCentralValenciaVetClinics("NonExistentDistrict");
      expect(emptyClinics.length).toBe(0);
    });

    it("provides a default dossier with the saved cat and blanks for what Casita does not store", () => {
      const dossier = getDefaultRiviaDossier("2026-12-30", TEST_CAT);

      expect(dossier.owner).toMatchObject({ fullName: "", docNumber: "", nationality: "", phone: "", email: "", addressValencia: "", postalCode: "" });

      expect(dossier.pet).toMatchObject({ name: "Kot", species: "Felina", microchipNumber: "616093900123456", microchipImplantDate: "2026-06-10", passportNumber: "", breed: "" });
      expect(riviaPetFrom()).toMatchObject({ name: "", microchipNumber: "", rabiesVaccinationDate: "" });
    });
  });
});
