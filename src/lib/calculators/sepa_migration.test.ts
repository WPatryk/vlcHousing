import { describe, it, expect } from "vitest";
import {
  validateSpanishIban,
  lookupSpanishBank,
  formatIbanDisplay,
  calculateSpanishControlDigits,
  getDefaultUtilityItems,
  calculateUtilityMigrationSummary,
  generateSepaMandate,
  UtilityItem,
  SepaMandateInput,
} from "./sepa_migration";

describe("sepa_migration domain calculator", () => {
  describe("calculateSpanishControlDigits", () => {
    it("correctly computes DC for valid bank, branch, and account numbers", () => {
      // CaixaBank test: Bank 2100, Branch 0418, Account 0200051332 -> DC 45
      const dc = calculateSpanishControlDigits("2100", "0418", "0200051332");
      expect(dc).toBe("45");
    });

    it("handles edge cases where remainder yields 10 or 11", () => {
      // 11 - (sum % 11) === 10 -> "1", 11 - (sum % 11) === 11 -> "0"
      const dc = calculateSpanishControlDigits("0000", "0000", "0000000000");
      expect(dc).toBe("00");
    });
  });

  describe("validateSpanishIban", () => {
    it("validates legitimate Spanish IBANs correctly", () => {
      // CaixaBank
      const res1 = validateSpanishIban("ES9121000418450200051332");
      expect(res1.isValid).toBe(true);
      expect(res1.bankCode).toBe("2100");
      expect(res1.branchCode).toBe("0418");
      expect(res1.controlDigits).toBe("45");
      expect(res1.accountNumber).toBe("0200051332");
      expect(res1.bankName).toContain("CaixaBank");
      expect(res1.bic).toBe("CAIXESBBXXX");
      expect(res1.errorMessage).toBeUndefined();

      // BBVA with spaces and lowercase
      const res2 = validateSpanishIban("es76 0182 1234 56 0200123456");
      expect(res2.normalizedIban.startsWith("ES")).toBe(true);
      expect(res2.bankCode).toBe("0182");
      expect(res2.bankName).toContain("BBVA");
    });

    it("rejects IBANs with incorrect length", () => {
      const shortIban = validateSpanishIban("ES912100041845020005133"); // 23 chars
      expect(shortIban.isValid).toBe(false);
      expect(shortIban.errorMessage).toContain("24");

      const longIban = validateSpanishIban("ES91210004184502000513321"); // 25 chars
      expect(longIban.isValid).toBe(false);
      expect(longIban.errorMessage).toContain("24");
    });

    it("rejects non-Spanish country codes", () => {
      const plIban = validateSpanishIban("PL61109010140000071219812874");
      expect(plIban.isValid).toBe(false);
      expect(plIban.errorMessage).toContain("ES");
    });

    it("rejects invalid Modulo-97 checksums", () => {
      // ES91 is valid for 21000418450200051332, so ES92 should fail mod-97
      const invalidChecksum = validateSpanishIban("ES9221000418450200051332");
      expect(invalidChecksum.isValid).toBe(false);
      expect(invalidChecksum.errorMessage).toContain("checksum");
    });

    it("rejects invalid characters", () => {
      const invalidChars = validateSpanishIban("ES912100041845020005133#");
      expect(invalidChars.isValid).toBe(false);
    });
  });

  describe("lookupSpanishBank", () => {
    it("correctly identifies major Spanish retail banks", () => {
      expect(lookupSpanishBank("0182").name).toContain("BBVA");
      expect(lookupSpanishBank("0049").name).toContain("Santander");
      expect(lookupSpanishBank("0081").name).toContain("Sabadell");
      expect(lookupSpanishBank("2100").name).toContain("CaixaBank");
      expect(lookupSpanishBank("0128").name).toContain("Bankinter");
      expect(lookupSpanishBank("0073").name).toContain("Openbank");
      expect(lookupSpanishBank("1465").name).toContain("ING");
      expect(lookupSpanishBank("2103").name).toContain("Unicaja");
      expect(lookupSpanishBank("3159").name).toContain("Caixa Popular");
    });

    it("returns safe fallback for unknown bank codes", () => {
      const unknown = lookupSpanishBank("9876");
      expect(unknown.name).toContain("Entidad Bancaria");
      expect(unknown.bic).toBe("ESXXXXXX");
    });
  });

  describe("formatIbanDisplay", () => {
    it("formats 24-character IBAN into 4-character chunks", () => {
      expect(formatIbanDisplay("ES9121000418450200051332")).toBe(
        "ES91 2100 0418 4502 0005 1332"
      );
    });

    it("gracefully handles unformatted or partial strings", () => {
      expect(formatIbanDisplay("ES912100")).toBe("ES91 2100");
      expect(formatIbanDisplay("")).toBe("");
    });
  });

  describe("getDefaultUtilityItems", () => {
    it("returns all standard Valencian utility services", () => {
      const items = getDefaultUtilityItems();
      expect(items.length).toBeGreaterThanOrEqual(6);

      const electricity = items.find((i) => i.id === "util-electric");
      expect(electricity).toBeDefined();
      expect(electricity?.providerName).toContain("Iberdrola");
      expect(electricity?.estimatedMonthlyEur).toBeGreaterThan(0);

      const water = items.find((i) => i.id === "util-water");
      expect(water).toBeDefined();
      expect(water?.providerName).toContain("Aguas de Valencia");

      const internet = items.find((i) => i.id === "util-internet");
      expect(internet).toBeDefined();
      expect(internet?.providerName).toContain("Digi");

      const rent = items.find((i) => i.id === "util-rent");
      expect(rent).toBeDefined();
      expect(rent?.estimatedMonthlyEur).toBe(1250);
    });
  });

  describe("calculateUtilityMigrationSummary", () => {
    it("calculates migration progress and monthly recurring totals correctly", () => {
      const items: UtilityItem[] = [
        {
          id: "util-electric",
          category: "electricity",
          serviceName: "Electricity & Gas",
          providerName: "Iberdrola Clientes",
          creditorIdentifier: "ES08000A95748375",
          estimatedMonthlyEur: 85,
          migrationStatus: "migrated",
          assignedPartner: "Patryk",
        },
        {
          id: "util-water",
          category: "water",
          serviceName: "Potable Water",
          providerName: "Aguas de Valencia",
          creditorIdentifier: "ES14000A46011980",
          estimatedMonthlyEur: 35,
          migrationStatus: "mandate_sent",
          assignedPartner: "Both",
        },
        {
          id: "util-internet",
          category: "telecom",
          serviceName: "Fiber Internet 1Gbps",
          providerName: "Digi Spain Telecom",
          creditorIdentifier: "ES35000B84798654",
          estimatedMonthlyEur: 25,
          migrationStatus: "pending",
          assignedPartner: "Patryk",
        },
        {
          id: "util-rent",
          category: "rent",
          serviceName: "Apartment Rent",
          providerName: "Arrendador",
          creditorIdentifier: "ES00000000000000",
          estimatedMonthlyEur: 1250,
          migrationStatus: "migrated",
          assignedPartner: "Both",
        },
      ];

      const validation = validateSpanishIban("ES9121000418450200051332");
      const summary = calculateUtilityMigrationSummary(items, validation);

      expect(summary.totalServices).toBe(4);
      expect(summary.migratedCount).toBe(2);
      expect(summary.inProgressCount).toBe(1);
      expect(summary.pendingCount).toBe(1);
      expect(summary.progressPercentage).toBe(50);
      expect(summary.totalMonthlyRecurringEur).toBe(1395);
      expect(summary.migratedMonthlyEur).toBe(1335);
      expect(summary.isIbanReady).toBe(true);
    });
  });

  describe("generateSepaMandate", () => {
    it("generates a complete EPC compliant SEPA Direct Debit Mandate", () => {
      const input: SepaMandateInput = {
        mandateReference: "VLC-SEPA-IBERDROLA-001",
        schemeType: "CORE",
        paymentType: "RCUR",
        creditorName: "Iberdrola Clientes, S.A.U.",
        creditorId: "ES08000A95748375",
        creditorAddress: "Plaza Euskadi 5, 48009 Bilbao, Bizkaia, España",
        debtorName: "Patryk Wieczorek",
        debtorDocNumber: "DL8392019",
        debtorAddress: "Gran Vía de les Germanies 15, pta 4, 46006 València",
        iban: "ES9121000418450200051332",
        bic: "CAIXESBBXXX",
        bankName: "CaixaBank",
        signCity: "València",
        signDate: "2026-11-20",
      };

      const mandate = generateSepaMandate(input);

      expect(mandate.mandateReference).toBe("VLC-SEPA-IBERDROLA-001");
      expect(mandate.formattedIban).toBe("ES91 2100 0418 4502 0005 1332");
      expect(mandate.creditorName).toBe("Iberdrola Clientes, S.A.U.");
      expect(mandate.debtorName).toBe("Patryk Wieczorek");
      expect(mandate.legalDisclaimerEs).toContain("8 semanas");
      expect(mandate.signDateFormatted).toContain("2026");
      expect(mandate.isB2B).toBe(false);
    });
  });
});
