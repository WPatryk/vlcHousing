import { describe, it, expect } from "vitest";
import {
  getIedmtTaxRate,
  calculateModelo06TaxSaving,
  calculateValenciaIvtm,
  getDefaultMatriculationSteps,
  getValenciaItvStations,
  getModelo06CountdownStatus,
  buildMatriculationPackage,
  CANONICAL_VEHICLE,
  VehicleProfile,
} from "./dgt_matriculation";

describe("dgt_matriculation calculator", () => {
  it("calculates statutory IEDMT tax rate based on CO2 WLTP brackets", () => {
    expect(getIedmtTaxRate(110)).toBe(0.0);
    expect(getIedmtTaxRate(120)).toBe(0.0);
    expect(getIedmtTaxRate(135)).toBe(4.75);
    expect(getIedmtTaxRate(159)).toBe(4.75);
    expect(getIedmtTaxRate(168)).toBe(9.75);
    expect(getIedmtTaxRate(199)).toBe(9.75);
    expect(getIedmtTaxRate(220)).toBe(14.75);
  });

  it("calculates Modelo 06 tax exemption savings under Ley 38/1992 Art. 66.1.d", () => {
    // €28,000 car with 168 g/km CO2 (9.75% tax rate) = €2,730 potential tax saved
    const result = calculateModelo06TaxSaving(CANONICAL_VEHICLE, 10, 24);
    expect(result.isExempt).toBe(true);
    expect(result.taxBracketPercentage).toBe(9.75);
    expect(result.potentialTaxEur).toBe(2730);
    expect(result.taxSavedEur).toBe(2730);
    expect(result.actualTaxDueEur).toBe(0);
    expect(result.statutoryDaysRemaining).toBe(50);
    expect(result.status).toBe("healthy");
  });

  it("calculates urgent and critical countdown statuses within 60-day window", () => {
    expect(getModelo06CountdownStatus(45)).toBe("healthy");
    expect(getModelo06CountdownStatus(20)).toBe("urgent");
    expect(getModelo06CountdownStatus(5)).toBe("critical");
    expect(getModelo06CountdownStatus(0)).toBe("expired");
  });

  it("denies tax exemption if filed after 60-day Empadronamiento window", () => {
    const expiredResult = calculateModelo06TaxSaving(CANONICAL_VEHICLE, 65, 24);
    expect(expiredResult.isExempt).toBe(false);
    expect(expiredResult.taxSavedEur).toBe(0);
    expect(expiredResult.actualTaxDueEur).toBe(2730);
    expect(expiredResult.statutoryDaysRemaining).toBe(0);
    expect(expiredResult.status).toBe("expired");
  });

  it("calculates Valencia Municipal Road Tax (IVTM) by CVF bracket", () => {
    const ivtm = calculateValenciaIvtm(13.8, 4); // 13.8 CVF in Q4
    expect(ivtm.annualRateEur).toBe(143.88);
    expect(ivtm.quarterlyProratedRateEur).toBe(35.97); // 143.88 / 4
    expect(ivtm.cvfBracket).toBe("12 to 15.99 CVF");
  });

  it("provides canonical 8-step matriculation workflow with fees and portal links", () => {
    const steps = getDefaultMatriculationSteps();
    expect(steps.length).toBe(8);
    expect(steps[0].title).toContain("Certificate of Conformity");
    expect(steps[1].portalUrl).toContain("sitval.com");
    expect(steps[3].title).toContain("Modelo 06");
    expect(steps[4].authority).toContain("Jefatura Provincial de Tráfico");
    expect(steps[7].title).toContain("Deregister Vehicle in Poland");
  });

  it("returns authorized Valencia ITV stations with phone and address", () => {
    const stations = getValenciaItvStations();
    expect(stations.length).toBeGreaterThanOrEqual(3);
    const campanar = stations.find((s) => s.id === "itv-campanar");
    expect(campanar?.name).toContain("Campanar");
    expect(campanar?.phone).toContain("+34");
    expect(campanar?.bookingUrl).toContain("sitval.com");
  });

  it("builds complete matriculation package with itemized total cost, ITV stations, and tax savings", () => {
    const pkg = buildMatriculationPackage(CANONICAL_VEHICLE, 15);
    expect(pkg.vehicle.makeModel).toContain("Volvo V60");
    expect(pkg.taxExemption.isExempt).toBe(true);
    expect(pkg.totalExemptionSavingsEur).toBe(2730);
    expect(pkg.totalEstimatedLegalizationCostEur).toBeGreaterThan(300);
    expect(pkg.officialDgtFeeEur).toBe(99.77);
    expect(pkg.itvStations.length).toBeGreaterThanOrEqual(3);
  });
});
