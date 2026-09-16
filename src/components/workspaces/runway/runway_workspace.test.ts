import { describe, it, expect } from "vitest";
import {
  RunwaySummaryHUD,
  RunwaySettlementCard,
  RunwayCategoryLedger,
  RunwayB2BSimulator,
  RunwayExpenseModal,
  PartnerIncomeCard,
  WarsawRentalCard,
  HouseholdCommandCard,
  LiquidReservesPotsCard,
} from "./index";
import { RunwayWorkspace } from "../RunwayWorkspace";
import { calculatePartnerSettlement } from "@/lib/calculators/relocation_runway";
import {
  calculatePolishB2BNetEarnings,
  calculateDualCurrencyRunway,
  DEFAULT_EUR_PLN_RATE,
} from "@/lib/calculators/currency_converter";
import { calculateWarsawRentalYield } from "@/lib/calculators/warsaw_rental_yield";
import fs from "fs";
import path from "path";

describe("Runway Workspace Decomposition (#35.4)", () => {
  it("exports all modular subcomponents from runway barrel", () => {
    expect(RunwaySummaryHUD).toBeDefined();
    expect(typeof RunwaySummaryHUD).toBe("function");

    expect(RunwaySettlementCard).toBeDefined();
    expect(typeof RunwaySettlementCard).toBe("function");

    expect(RunwayCategoryLedger).toBeDefined();
    expect(typeof RunwayCategoryLedger).toBe("function");

    expect(RunwayB2BSimulator).toBeDefined();
    expect(typeof RunwayB2BSimulator).toBe("function");

    expect(RunwayExpenseModal).toBeDefined();
    expect(typeof RunwayExpenseModal).toBe("function");

    expect(PartnerIncomeCard).toBeDefined();
    expect(typeof PartnerIncomeCard).toBe("function");

    expect(WarsawRentalCard).toBeDefined();
    expect(typeof WarsawRentalCard).toBe("function");

    expect(HouseholdCommandCard).toBeDefined();
    expect(typeof HouseholdCommandCard).toBe("function");

    expect(LiquidReservesPotsCard).toBeDefined();
    expect(typeof LiquidReservesPotsCard).toBe("function");

    expect(RunwayWorkspace).toBeDefined();
    expect(typeof RunwayWorkspace).toBe("function");
  });

  it("enforces line count constraints across all extracted components", () => {
    const runwayDir = path.resolve(__dirname);
    const files = [
      { name: "RunwaySummaryHUD.tsx", maxLines: 250 },
      { name: "RunwaySettlementCard.tsx", maxLines: 250 },
      { name: "RunwayCategoryLedger.tsx", maxLines: 250 },
      { name: "RunwayB2BSimulator.tsx", maxLines: 250 },
      { name: "RunwayExpenseModal.tsx", maxLines: 250 },
      { name: "PartnerIncomeCard.tsx", maxLines: 250 },
      { name: "WarsawRentalCard.tsx", maxLines: 250 },
      { name: "HouseholdCommandCard.tsx", maxLines: 250 },
      { name: "LiquidReservesPotsCard.tsx", maxLines: 250 },
      { name: "index.ts", maxLines: 250 },
    ];

    for (const f of files) {
      const filePath = path.join(runwayDir, f.name);
      expect(fs.existsSync(filePath), `File ${f.name} must exist`).toBe(true);
      const lines = fs.readFileSync(filePath, "utf-8").split("\n").length;
      expect(lines, `${f.name} line count (${lines}) must be <= ${f.maxLines}`).toBeLessThanOrEqual(f.maxLines);
    }

    // Root coordinator RunwayWorkspace.tsx must be <= 200 lines
    const workspacePath = path.resolve(runwayDir, "..", "RunwayWorkspace.tsx");
    expect(fs.existsSync(workspacePath)).toBe(true);
    const workspaceLines = fs.readFileSync(workspacePath, "utf-8").split("\n").length;
    expect(workspaceLines, `RunwayWorkspace.tsx line count (${workspaceLines}) must be <= 200`).toBeLessThanOrEqual(200);
  });

  it("verifies multi-partner settlement calculation accuracy", () => {
    const expenses = [
      { id: 1, name: "Rental deposit", category: "rental_deposit", amountEur: 1200, payer: "Both", paymentStatus: "paid" },
      { id: 2, name: "Van rental", category: "freight_courier", amountEur: 800, payer: "Patryk", paymentStatus: "paid" },
      { id: 3, name: "Pet vaccinations", category: "pet_transit", amountEur: 200, payer: "Marlena", paymentStatus: "paid" },
    ];

    const split = calculatePartnerSettlement(expenses, DEFAULT_EUR_PLN_RATE);
    expect(split.totalExpensesEur).toBe(2200);
    expect(split.patrykPaidEur).toBe(800);
    expect(split.marlenaPaidEur).toBe(200);
    expect(split.jointPaidEur).toBe(1200);
    expect(split.netSettlementBalanceEur).toBe(300);
    expect(split.debtor).toBe("Marlena");
    expect(split.creditor).toBe("Patryk");
  });

  it("verifies dual-currency B2B and Warsaw rental surplus formulas", () => {
    const b2b = calculatePolishB2BNetEarnings({
      grossMonthlyPln: 25000,
      ryczaltTaxRate: 0.12,
      zusSocialPln: 1600,
      healthContributionPln: 700,
      exchangeRate: 4.30,
    });

    const warsawYield = calculateWarsawRentalYield({
      grossRentPln: 3000,
      czynszAdminFeePln: 800,
      ryczaltTaxRate: 0.085,
      maintenanceReservePln: 0,
      exchangeRate: 4.30,
    });

    const combinedEur = b2b.netMonthlyEur + warsawYield.netMonthlySurplusEur;
    expect(combinedEur).toBeGreaterThan(4500);

    const runway = calculateDualCurrencyRunway({
      totalRunwayEur: 9000,
      netMonthlyIncomeEur: combinedEur,
      valenciaMonthlyBurnEur: 2350,
      exchangeRate: 4.30,
    });

    expect(runway.monthlySavingsEur).toBeGreaterThan(2000);
    expect(Math.round(runway.monthlySavingsPln)).toBe(Math.round(runway.monthlySavingsEur * 4.30));

    // Seguro de Impago 35% DTI threshold check for €1,200 rent
    const maxAllowedRent35Percent = combinedEur * 0.35;
    expect(maxAllowedRent35Percent).toBeGreaterThan(1200);
    const solvencySafetyMargin = maxAllowedRent35Percent - 1200;
    expect(solvencySafetyMargin).toBeGreaterThan(0);
  });
});
