import { describe, it, expect } from "vitest";
import {
  calculatePartnerSettlement,
  calculateCategorySummaries,
  calculateIncomeProportionalSplit,
  RelocationExpenseItem,
} from "./relocation_runway";

describe("relocation_runway calculator", () => {
  describe("calculatePartnerSettlement with default 50/50 ratio", () => {
    it("calculates partner split and settlement balance when one partner pays more", () => {
      const expenses: RelocationExpenseItem[] = [
        { id: 1, category: "fuel_tolls", name: "Fuel PL/FR", amountEur: 300, payer: "Patryk" },
        { id: 2, category: "pet_transit", name: "Pet Passport", amountEur: 100, payer: "Marlena" },
        { id: 3, category: "rental_deposit", name: "Fianza deposit", amountEur: 1200, payer: "Both" },
      ];

      const result = calculatePartnerSettlement(expenses, 4.30);
      expect(result.totalExpensesEur).toBe(1600);
      expect(result.patrykPaidEur).toBe(300);
      expect(result.marlenaPaidEur).toBe(100);
      expect(result.jointPaidEur).toBe(1200);

      // Individual paid = 400. 50% = 200 each. Patryk paid 300 (100 over). Marlena paid 100 (100 under).
      expect(result.patrykTargetShareEur).toBe(200);
      expect(result.marlenaTargetShareEur).toBe(200);
      expect(result.netSettlementBalanceEur).toBe(100);
      expect(result.netSettlementBalancePln).toBe(430);
      expect(result.splitRatioPatrykPercent).toBe(50);
      expect(result.splitRatioMarlenaPercent).toBe(50);
      expect(result.debtor).toBe("Marlena");
      expect(result.creditor).toBe("Patryk");
      expect(result.settlementSummaryText).toContain("Marlena owes Patryk €100.00");
    });

    it("calculates balanced settlement when contributions are equal", () => {
      const expenses: RelocationExpenseItem[] = [
        { id: 1, category: "hotels_transit", name: "Hotel Valence", amountEur: 150, payer: "Patryk" },
        { id: 2, category: "hotels_transit", name: "Hotel Girona", amountEur: 150, payer: "Marlena" },
      ];

      const result = calculatePartnerSettlement(expenses, 4.30);
      expect(result.netSettlementBalanceEur).toBe(0);
      expect(result.netSettlementBalancePln).toBe(0);
      expect(result.debtor).toBe("None");
      expect(result.creditor).toBe("None");
      expect(result.settlementSummaryText).toContain("evenly balanced");
    });
  });

  describe("calculatePartnerSettlement with custom ratios", () => {
    const sampleExpenses: RelocationExpenseItem[] = [
      { id: 1, category: "fuel_tolls", name: "Fuel", amountEur: 700, payer: "Patryk" },
      { id: 2, category: "pet_transit", name: "Vet", amountEur: 300, payer: "Marlena" },
    ];

    it("calculates exact 70/30 split ratio resulting in 0 settlement", () => {
      const result = calculatePartnerSettlement(sampleExpenses, 4.30, 70);
      expect(result.patrykPaidEur).toBe(700);
      expect(result.marlenaPaidEur).toBe(300);
      expect(result.patrykTargetShareEur).toBe(700);
      expect(result.marlenaTargetShareEur).toBe(300);
      expect(result.netSettlementBalanceEur).toBe(0);
      expect(result.splitRatioPatrykPercent).toBe(70);
      expect(result.splitRatioMarlenaPercent).toBe(30);
      expect(result.debtor).toBe("None");
    });

    it("calculates 60/40 split ratio where Marlena owes Patryk", () => {
      // Total 1000. Patryk target = 600, Marlena target = 400. Patryk paid 700 (+100), Marlena paid 300 (-100).
      const result = calculatePartnerSettlement(sampleExpenses, 4.30, 60);
      expect(result.patrykTargetShareEur).toBe(600);
      expect(result.marlenaTargetShareEur).toBe(400);
      expect(result.netSettlementBalanceEur).toBe(100);
      expect(result.netSettlementBalancePln).toBe(430);
      expect(result.debtor).toBe("Marlena");
      expect(result.creditor).toBe("Patryk");
      expect(result.settlementSummaryText).toContain("Marlena owes Patryk €100.00");
    });

    it("calculates 80/20 split ratio where Patryk owes Marlena", () => {
      // Total 1000. Patryk target = 800, Marlena target = 200. Patryk paid 700 (-100), Marlena paid 300 (+100).
      const result = calculatePartnerSettlement(sampleExpenses, 4.30, 80);
      expect(result.patrykTargetShareEur).toBe(800);
      expect(result.marlenaTargetShareEur).toBe(200);
      expect(result.netSettlementBalanceEur).toBe(-100);
      expect(result.netSettlementBalancePln).toBe(-430);
      expect(result.debtor).toBe("Patryk");
      expect(result.creditor).toBe("Marlena");
      expect(result.settlementSummaryText).toContain("Patryk owes Marlena €100.00");
    });

    it("handles 100/0 boundary ratio", () => {
      const result = calculatePartnerSettlement(sampleExpenses, 4.30, 100);
      expect(result.patrykTargetShareEur).toBe(1000);
      expect(result.marlenaTargetShareEur).toBe(0);
      expect(result.netSettlementBalanceEur).toBe(-300);
      expect(result.debtor).toBe("Patryk");
    });

    it("handles 0/100 boundary ratio", () => {
      const result = calculatePartnerSettlement(sampleExpenses, 4.30, 0);
      expect(result.patrykTargetShareEur).toBe(0);
      expect(result.marlenaTargetShareEur).toBe(1000);
      expect(result.netSettlementBalanceEur).toBe(700);
      expect(result.debtor).toBe("Marlena");
    });

    it("clamps out-of-range split ratios safely", () => {
      const lowResult = calculatePartnerSettlement(sampleExpenses, 4.30, -25);
      expect(lowResult.splitRatioPatrykPercent).toBe(0);
      expect(lowResult.splitRatioMarlenaPercent).toBe(100);

      const highResult = calculatePartnerSettlement(sampleExpenses, 4.30, 150);
      expect(highResult.splitRatioPatrykPercent).toBe(100);
      expect(highResult.splitRatioMarlenaPercent).toBe(0);
    });
  });

  describe("calculateIncomeProportionalSplit helper", () => {
    it("computes accurate income ratio between partners", () => {
      // 4626 vs 1700 => 4626 / 6326 = 73.126% => 73.1%
      const ratio = calculateIncomeProportionalSplit(4626, 1700);
      expect(ratio).toBe(73.1);
    });

    it("returns 50/50 for equal incomes", () => {
      const ratio = calculateIncomeProportionalSplit(2500, 2500);
      expect(ratio).toBe(50);
    });

    it("returns 100 when Marlena has 0 income", () => {
      const ratio = calculateIncomeProportionalSplit(3000, 0);
      expect(ratio).toBe(100);
    });

    it("returns 0 when Patryk has 0 income", () => {
      const ratio = calculateIncomeProportionalSplit(0, 2000);
      expect(ratio).toBe(0);
    });

    it("returns default 50 if total household income is zero or negative", () => {
      expect(calculateIncomeProportionalSplit(0, 0)).toBe(50);
      expect(calculateIncomeProportionalSplit(-100, -200)).toBe(50);
    });
  });

  describe("calculateCategorySummaries", () => {
    it("calculates category summaries and percentage distributions", () => {
      const expenses: RelocationExpenseItem[] = [
        { id: 1, category: "rental_deposit", name: "Fianza", amountEur: 1200 },
        { id: 2, category: "rental_deposit", name: "Garantia", amountEur: 1200 },
        { id: 3, category: "fuel_tolls", name: "Tolls A2", amountEur: 32 },
        { id: 4, category: "fuel_tolls", name: "Tolls A9", amountEur: 92 },
      ];

      const summaries = calculateCategorySummaries(expenses, 4.30);
      expect(summaries.length).toBe(2);

      const rentalCat = summaries.find((s) => s.category === "rental_deposit");
      expect(rentalCat?.totalEur).toBe(2400);
      expect(rentalCat?.itemCount).toBe(2);
      expect(rentalCat?.percentageOfTotal).toBe(95);

      const fuelCat = summaries.find((s) => s.category === "fuel_tolls");
      expect(fuelCat?.totalEur).toBe(124);
      expect(fuelCat?.itemCount).toBe(2);
      expect(fuelCat?.percentageOfTotal).toBe(5);
    });
  });
});
