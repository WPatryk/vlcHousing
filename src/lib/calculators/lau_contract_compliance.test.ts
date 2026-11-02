import { describe, it, expect } from "vitest";
import {
  evaluateLauContractCompliance,
  getDefaultLauContractAuditInput,
  LauContractClauseInput,
} from "./lau_contract_compliance";

describe("lau_contract_compliance calculator", () => {
  it("evaluates a standard compliant Valencia habitual residence contract with 100 score", () => {
    const compliantInput: LauContractClauseInput = {
      agencyFeeChargedToTenantEur: 0,
      monthlyRentEur: 1200,
      fianzaMonths: 1,
      garantiaAdicionalMonths: 1,
      initialContractDurationYears: 1,
      landlordType: "natural_person",
      annualRentUpdateMethod: "irav_statutory_cap",
      earlyTerminationAllowedAfterMonths: 6,
      earlyTerminationPenaltyMonthsPerYear: 1,
      tenantRepairsAllMaintenance: false,
      communityIbiPassThroughSpecified: true,
    };

    const result = evaluateLauContractCompliance(compliantInput);
    expect(result.overallScore).toBe(100);
    expect(result.isFullyCompliant).toBe(true);
    expect(result.criticalIssuesCount).toBe(0);
    expect(result.warningIssuesCount).toBe(0);
    expect(result.clauses.every((c) => c.isCompliant)).toBe(true);
  });

  it("detects illegal tenant agency fee under Ley 12/2023 Art. 20.1", () => {
    const illegalAgencyInput: LauContractClauseInput = {
      ...getDefaultLauContractAuditInput(),
      agencyFeeChargedToTenantEur: 1200,
    };

    const result = evaluateLauContractCompliance(illegalAgencyInput);
    expect(result.isFullyCompliant).toBe(false);
    expect(result.criticalIssuesCount).toBeGreaterThanOrEqual(1);

    const agencyClause = result.clauses.find((c) => c.clauseId === "agency_fees");
    expect(agencyClause?.isCompliant).toBe(false);
    expect(agencyClause?.severity).toBe("critical");
    expect(agencyClause?.legalArticle).toContain("Art. 20.1");
    expect(agencyClause?.renegotiationTextEs).toContain("Ley 12/2023");
  });

  it("flags excessive garantia adicional exceeding 2 months cap under Art. 36.5", () => {
    const excessiveDepositInput: LauContractClauseInput = {
      ...getDefaultLauContractAuditInput(),
      fianzaMonths: 1,
      garantiaAdicionalMonths: 3, // Capped at 2 max
    };

    const result = evaluateLauContractCompliance(excessiveDepositInput);
    expect(result.overallScore).toBeLessThan(100);

    const depositClause = result.clauses.find((c) => c.clauseId === "deposit_caps");
    expect(depositClause?.isCompliant).toBe(false);
    expect(depositClause?.severity).toBe("critical");
    expect(depositClause?.legalArticle).toContain("Art. 36.5");
  });

  it("flags abusive early termination penalty and illegal repair clauses", () => {
    const abusiveInput: LauContractClauseInput = {
      ...getDefaultLauContractAuditInput(),
      earlyTerminationPenaltyMonthsPerYear: 3, // Capped at 1 month per year remaining
      tenantRepairsAllMaintenance: true, // Landlord must preserve habitability Art. 21
    };

    const result = evaluateLauContractCompliance(abusiveInput);
    expect(result.criticalIssuesCount).toBeGreaterThanOrEqual(2);

    const earlyExit = result.clauses.find((c) => c.clauseId === "early_termination");
    expect(earlyExit?.isCompliant).toBe(false);

    const repairs = result.clauses.find((c) => c.clauseId === "repairs_habitability");
    expect(repairs?.isCompliant).toBe(false);
    expect(repairs?.legalArticle).toContain("Art. 21");
  });

  it("evaluates default audit template with realistic baseline", () => {
    const defaultAudit = getDefaultLauContractAuditInput();
    const result = evaluateLauContractCompliance(defaultAudit);
    expect(result.clauses.length).toBe(7);
    expect(result.overallScore).toBeGreaterThanOrEqual(80);
  });

  it("states an illegal agency fee in euros in the Polish explanation", () => {
    const result = evaluateLauContractCompliance({ ...getDefaultLauContractAuditInput(), agencyFeeChargedToTenantEur: 1200 });
    const compliant = evaluateLauContractCompliance(getDefaultLauContractAuditInput());

    expect(result.clauses.find((c) => c.clauseId === "agency_fees")?.explanationPl).toContain("1200 €");
    expect(compliant.clauses.find((c) => c.clauseId === "agency_fees")?.explanationPl).not.toContain("zł");
  });
});
