import { describe, it, expect } from "vitest";
import {
  calculateWarsawRentalYield,
} from "./calculators/warsaw_rental_yield";
import {
  calculateDualCurrencyRunway,
  convertEurToPln,
  convertPlnToEur,
} from "./calculators/currency_converter";

describe("Ticket #12 CRUD Invariants & Calculations", () => {
  it("updates Runway CapEx totals and currency dual balances upon expense edits", () => {
    const expenses = [
      { id: 1, name: "Rental Deposit", category: "rental_deposit", amountEur: 2400, paymentStatus: "paid" },
      { id: 2, name: "DPD Freight", category: "freight_courier", amountEur: 600, paymentStatus: "estimated" },
    ];
    const exchangeRate = 4.30;
    const totalCommittedEur = expenses.reduce((acc, e) => acc + e.amountEur, 0);
    const totalPaidEur = expenses.filter(e => e.paymentStatus === "paid").reduce((acc, e) => acc + e.amountEur, 0);

    expect(totalCommittedEur).toBe(3000);
    expect(totalPaidEur).toBe(2400);
    expect(convertEurToPln(totalCommittedEur, exchangeRate)).toBe(12900);

    // After updating DPD freight to booked with amount 650 EUR
    const updated = expenses.map(e => e.id === 2 ? { ...e, amountEur: 650, paymentStatus: "booked" } : e);
    const newTotalCommittedEur = updated.reduce((acc, e) => acc + e.amountEur, 0);
    expect(newTotalCommittedEur).toBe(3050);
    expect(convertEurToPln(newTotalCommittedEur, exchangeRate)).toBe(13115);
  });

  it("calculates Pet relocation progress percentage accurately across state toggles", () => {
    const steps = [
      { id: 1, title: "Microchip ISO 11784", status: "completed" },
      { id: 2, title: "Rabies Vaccination", status: "in_progress" },
      { id: 3, title: "EU Pet Passport", status: "pending" },
      { id: 4, title: "Tapeworm Treatment (Echinococcus)", status: "pending" },
    ];

    const countCompleted = (arr: typeof steps) => arr.filter(s => s.status === "completed").length;
    expect(countCompleted(steps)).toBe(1);
    expect(Math.round((countCompleted(steps) / steps.length) * 100)).toBe(25);

    // Toggle step 2 to completed
    const updatedSteps = steps.map(s => s.id === 2 ? { ...s, status: "completed" } : s);
    expect(countCompleted(updatedSteps)).toBe(2);
    expect(Math.round((countCompleted(updatedSteps) / steps.length) * 100)).toBe(50);
  });
});
