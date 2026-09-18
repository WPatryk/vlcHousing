import { describe, it, expect } from "vitest";
import {
  calculateSolvencyDossierMetrics,
  calculateSolvencyDTI,
  calculateLiquidReservesCoverage,
  deriveSolvencyInputFromProfile,
  buildSolvencyDossierPackage,
  getSolvencyRatingConfig,
  DEFAULT_PATRYK_SOLVENCY_PROFILE,
  DEFAULT_MARLENA_SOLVENCY_PROFILE,
  DEFAULT_WARSAW_YIELD_SOLVENCY,
  DEFAULT_SOLVENCY_CHECKLIST,
  SolvencyDossierInput,
} from "./solvency_dossier";
import { DEFAULT_RELOCATION_PROFILE, RelocationProfileData } from "./relocation_profile";

describe("Spanish Solvency Dossier & Seguro de Impago Calculator (Single Financial Source of Truth)", () => {
  const baseInput: SolvencyDossierInput = {
    patryk: DEFAULT_PATRYK_SOLVENCY_PROFILE,
    marlena: DEFAULT_MARLENA_SOLVENCY_PROFILE,
    warsawYield: DEFAULT_WARSAW_YIELD_SOLVENCY,
    includeWarsawYieldInSolvency: true,
    targetMonthlyRentEur: 1200,
    targetPropertyTitle: "Piso luminoso con terraza en Ruzafa",
    targetNeighborhood: "Ruzafa (L'Eixample)",
    liquidReservesEur: 15000,
    checklist: DEFAULT_SOLVENCY_CHECKLIST,
  };

  it("calculates combined baseline income and expanded income with Warsaw yield", () => {
    const metrics = calculateSolvencyDossierMetrics(baseInput);

    // Patryk €2,500 + Marlena €1,200 = €3,700 base net
    expect(metrics.monthlyBaseNetIncomeEur).toBe(3700);
    expect(metrics.annualBaseNetIncomeEur).toBe(44400);

    // Warsaw yield €452.33
    expect(metrics.monthlyWarsawNetYieldEur).toBe(452.33);

    // Total effective = €3,700 + €452.33 = €4,152.33
    expect(metrics.totalEffectiveMonthlyIncomeEur).toBe(4152.33);
    expect(metrics.totalEffectiveAnnualIncomeEur).toBe(49827.96);
  });

  it("evaluates DTI percentage and assigns 'approved' rating for DTI < 30%", () => {
    const metrics = calculateSolvencyDossierMetrics(baseInput);

    // 1200 / 4152.33 = 28.899% -> 28.9%
    expect(metrics.dtiPercentage).toBe(28.9);
    expect(metrics.rating).toBe("approved");
    expect(metrics.ratingConfig.isUnderwriteable).toBe(true);
    expect(metrics.solvencyMargin35Eur).toBeGreaterThan(0);
  });

  it("calculates baseline DTI when Warsaw yield is excluded", () => {
    const inputWithoutYield: SolvencyDossierInput = {
      ...baseInput,
      includeWarsawYieldInSolvency: false,
    };
    const metrics = calculateSolvencyDossierMetrics(inputWithoutYield);

    // 1200 / 3700 = 32.4%
    expect(metrics.dtiPercentage).toBe(32.4);
    expect(metrics.rating).toBe("acceptable"); // 30% - 35%
    expect(metrics.ratingConfig.isUnderwriteable).toBe(true);
  });

  it("assigns 'borderline' rating for 35% - 40% DTI and 'rejected' for > 40% DTI", () => {
    // €1,600 rent with €3,700 income = 43.2% DTI -> rejected
    const highRentInput: SolvencyDossierInput = {
      ...baseInput,
      includeWarsawYieldInSolvency: false,
      targetMonthlyRentEur: 1600,
    };
    const highMetrics = calculateSolvencyDossierMetrics(highRentInput);
    expect(highMetrics.dtiPercentage).toBe(43.2);
    expect(highMetrics.rating).toBe("rejected");
    expect(highMetrics.ratingConfig.isUnderwriteable).toBe(false);

    // €1,350 rent with €3,700 income = 36.5% DTI -> borderline
    const borderlineInput: SolvencyDossierInput = {
      ...baseInput,
      includeWarsawYieldInSolvency: false,
      targetMonthlyRentEur: 1350,
    };
    const borderlineMetrics = calculateSolvencyDossierMetrics(borderlineInput);
    expect(borderlineMetrics.dtiPercentage).toBe(36.5);
    expect(borderlineMetrics.rating).toBe("borderline");
  });

  it("calculates standalone calculateSolvencyDTI accurately across boundary conditions", () => {
    const dtiApproved = calculateSolvencyDTI(1000, 4000);
    expect(dtiApproved.dtiPercentage).toBe(25);
    expect(dtiApproved.rating).toBe("approved");
    expect(dtiApproved.maxRecommendedRent35Eur).toBe(1400);

    const dtiAcceptable = calculateSolvencyDTI(1300, 4000);
    expect(dtiAcceptable.dtiPercentage).toBe(32.5);
    expect(dtiAcceptable.rating).toBe("acceptable");

    const dtiBorderline = calculateSolvencyDTI(1500, 4000);
    expect(dtiBorderline.dtiPercentage).toBe(37.5);
    expect(dtiBorderline.rating).toBe("borderline");

    const dtiRejected = calculateSolvencyDTI(2000, 4000);
    expect(dtiRejected.dtiPercentage).toBe(50);
    expect(dtiRejected.rating).toBe("rejected");

    const dtiZeroIncome = calculateSolvencyDTI(1000, 0);
    expect(dtiZeroIncome.rating).toBe("rejected");
  });

  it("calculates liquid reserves coverage ratio correctly", () => {
    const coverage = calculateLiquidReservesCoverage(15000, 1200);
    expect(coverage).toBe(12.5);

    expect(calculateLiquidReservesCoverage(0, 1200)).toBe(0);
    expect(calculateLiquidReservesCoverage(15000, 0)).toBe(0);
  });

  it("derives unified solvency input from centralized relocation profile (Single Source of Truth)", () => {
    const customProfile: RelocationProfileData = {
      ...DEFAULT_RELOCATION_PROFILE,
      patrykGrossIncome: 25000,
      patrykIncomeCurrency: "PLN",
      patrykIncomeRegime: "b2b_ryczalt",
      patrykRyczaltRate: 0.12,
      patrykZusSocialPln: 1600,
      patrykHealthPln: 700,
      marlenaGrossIncome: 1700,
      marlenaNetIncome: 1700,
      marlenaIncomeRegime: "flat_net",
      marlenaIncomeCurrency: "EUR",
      warsawApartmentRentPln: 3000,
      warsawApartmentAdminFeePln: 800,
      warsawRyczaltTaxRate: 0.085,
      exchangeRateEurPln: 4.30,
      liquidReservesEur: 18000,
    };

    const derivedInput = deriveSolvencyInputFromProfile(customProfile, {
      targetMonthlyRentEur: 1300,
      targetNeighborhood: "Botànic (Extramurs)",
      targetPropertyTitle: "Ático reformado con terraza",
    });

    expect(derivedInput.targetMonthlyRentEur).toBe(1300);
    expect(derivedInput.targetNeighborhood).toBe("Botànic (Extramurs)");
    expect(derivedInput.targetPropertyTitle).toBe("Ático reformado con terraza");
    expect(derivedInput.liquidReservesEur).toBe(18000);
    expect(derivedInput.patryk.monthlyNetEur).toBeGreaterThan(4000);
    expect(derivedInput.marlena.monthlyNetEur).toBe(1700);
    expect(derivedInput.warsawYield.netMonthlySurplusEur).toBeCloseTo(452.33, 2);

    const metrics = calculateSolvencyDossierMetrics(derivedInput);
    expect(metrics.rating).toBe("approved");
    expect(metrics.dtiPercentage).toBeLessThan(30);
  });

  it("handles zero income gracefully without crashing or returning NaN", () => {
    const zeroInput: SolvencyDossierInput = {
      ...baseInput,
      patryk: { ...DEFAULT_PATRYK_SOLVENCY_PROFILE, monthlyNetEur: 0, annualNetEur: 0 },
      marlena: { ...DEFAULT_MARLENA_SOLVENCY_PROFILE, monthlyNetEur: 0, annualNetEur: 0 },
      warsawYield: { ...DEFAULT_WARSAW_YIELD_SOLVENCY, netMonthlySurplusEur: 0 },
      includeWarsawYieldInSolvency: false,
    };
    const metrics = calculateSolvencyDossierMetrics(zeroInput);
    expect(metrics.totalEffectiveMonthlyIncomeEur).toBe(0);
    expect(metrics.rating).toBe("rejected");
    expect(Number.isFinite(metrics.dtiPercentage)).toBe(true);
  });

  it("builds complete solvency dossier package with checklist audit and markdown export", () => {
    const pkg = buildSolvencyDossierPackage(baseInput);

    expect(pkg.documentSummary.totalDocuments).toBe(DEFAULT_SOLVENCY_CHECKLIST.length);
    expect(pkg.documentSummary.allRequiredAttached).toBe(true);
    expect(pkg.spanishExecutiveSummary).toContain("Ruzafa");
    expect(pkg.markdownSolvencyReport).toContain("DOSSIER DE SOLVENCIA Y GARANTÍAS DE ARRENDAMIENTO");
    expect(pkg.markdownSolvencyReport).toContain("Patryk Wieczorek");
    expect(pkg.markdownSolvencyReport).toContain("Marlena");
    expect(pkg.markdownSolvencyReport).toContain("LAU Art. 36.1");
  });
});