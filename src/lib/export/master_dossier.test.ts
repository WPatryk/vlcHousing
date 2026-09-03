import { describe, it, expect } from "vitest";
import {
  getMasterDossierCatalog,
  calculateMasterDossierBundleSummary,
  MasterDossierItem,
} from "./master_dossier";

describe("master_dossier bundle engine", () => {
  it("returns all 6 official statutory dossiers with correct metadata", () => {
    const catalog = getMasterDossierCatalog();
    expect(catalog.length).toBe(7);

    const ids = catalog.map((d) => d.id);
    expect(ids).toContain("solvency_dossier");
    expect(ids).toContain("warsaw_handover");
    expect(ids).toContain("pet_transit_pass");
    expect(ids).toContain("road_emergency_dossier");
    expect(ids).toContain("dgt_matriculation");
    expect(ids).toContain("lau_contract_audit");
    expect(ids).toContain("transit_pocket_card");

    const petPass = catalog.find((d) => d.id === "pet_transit_pass");
    expect(petPass?.jurisdiction).toContain("EU 576/2013");
    expect(petPass?.isReady).toBe(true);

    const dgt = catalog.find((d) => d.id === "dgt_matriculation");
    expect(dgt?.jurisdiction).toContain("DGT / AEAT");
  });

  it("calculates bundle readiness and page estimates accurately", () => {
    const summary = calculateMasterDossierBundleSummary("2026-11-15");
    expect(summary.totalDossiers).toBe(7);
    expect(summary.readyDossiersCount).toBe(7);
    expect(summary.totalPagesEstimate).toBeGreaterThanOrEqual(7);
    expect(summary.bundleRefCode).toBe("VLC-BUNDLE-20261115");
    expect(summary.generatedDate).toBe("2026-11-15");
  });

  it("handles empty or custom dossier lists gracefully", () => {
    const customList: MasterDossierItem[] = [
      {
        id: "d1",
        category: "housing",
        titleEn: "Doc 1",
        titlePl: "Dok 1",
        subtitleEn: "Sub",
        subtitlePl: "Pod",
        jurisdiction: "ES",
        pagesEstimate: 2,
        isReady: true,
        refPrefix: "D1",
      },
      {
        id: "d2",
        category: "transit",
        titleEn: "Doc 2",
        titlePl: "Dok 2",
        subtitleEn: "Sub",
        subtitlePl: "Pod",
        jurisdiction: "PL",
        pagesEstimate: 1,
        isReady: false,
        refPrefix: "D2",
      },
    ];

    const summary = calculateMasterDossierBundleSummary("2026-11-15", customList);
    expect(summary.totalDossiers).toBe(2);
    expect(summary.readyDossiersCount).toBe(1);
    expect(summary.totalPagesEstimate).toBe(3);
  });
});
