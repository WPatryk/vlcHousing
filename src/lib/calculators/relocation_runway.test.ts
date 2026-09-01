import { describe, it, expect } from "vitest";
import {
  calculatePartnerSettlement,
  calculateCategorySummaries,
  RelocationExpenseItem,
} from "./relocation_runway";

describe("relocation_runway calculator", () => {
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

    // Individual paid = 400. Half = 200 each. Patryk paid 300 (100 over). Marlena paid 100 (100 under).
    expect(result.netSettlementBalanceEur).toBe(100);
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
    expect(result.debtor).toBe("None");
    expect(result.creditor).toBe("None");
    expect(result.settlementSummaryText).toContain("evenly balanced");
  });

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
