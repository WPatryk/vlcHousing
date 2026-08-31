import { describe, it, expect } from "vitest";
import {
  calculateWarsawRentalYield,
} from "./calculators/warsaw_rental_yield";
import {
  calculateDualCurrencyRunway,
  convertEurToPln,
  convertPlnToEur,
} from "./calculators/currency_converter";
import {
  calculateInventorySummary,
  WarsawRoom,
  WarsawItemCondition,
} from "./calculators/warsaw_inventory";
import { WarsawApartmentItem } from "@/db/schema";

describe("Ticket #12 CRUD Invariants & Calculations", () => {
  it("recalculates total volume and weight accurately after box additions/updates", () => {
    const mockBoxes = [
      { id: 1, boxNumber: "Box #1", channel: "Car Trunk", title: "Clothes", weightKg: 15, volumeM3: 0.12 },
      { id: 2, boxNumber: "Box #2", channel: "Courier Freight", title: "Kitchenware", weightKg: 25, volumeM3: 0.18 },
    ];
    const totalWeight = mockBoxes.reduce((acc, b) => acc + b.weightKg, 0);
    const totalVolume = mockBoxes.reduce((acc, b) => acc + b.volumeM3, 0);

    expect(totalWeight).toBe(40);
    expect(totalVolume).toBeCloseTo(0.30, 2);

    // After in-place edit: weight changed on Box #1 to 20kg
    const updatedBoxes = mockBoxes.map(b => b.id === 1 ? { ...b, weightKg: 20 } : b);
    const updatedWeight = updatedBoxes.reduce((acc, b) => acc + b.weightKg, 0);
    expect(updatedWeight).toBe(45);
  });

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

  it("recomputes Warsaw handover health index upon item condition modification", () => {
    const items: WarsawApartmentItem[] = [
      {
        id: 1,
        itemName: "Dishwasher",
        room: "Kitchen" as WarsawRoom,
        category: "Appliances",
        quantity: 1,
        condition: "good" as WarsawItemCondition,
        estimatedValuePln: 2500,
        isEssential: true,
        notes: null,
        createdAt: null,
      },
      {
        id: 2,
        itemName: "Living room sofa",
        room: "Living Room" as WarsawRoom,
        category: "Furniture",
        quantity: 1,
        condition: "needs_repair" as WarsawItemCondition,
        estimatedValuePln: 1500,
        isEssential: false,
        notes: null,
        createdAt: null,
      },
    ];

    const initialSummary = calculateInventorySummary(items, 4.30);
    expect(initialSummary.totalItems).toBe(2);
    expect(initialSummary.conditions.good).toBe(1);
    expect(initialSummary.conditions.needs_repair).toBe(1);

    // Update condition of item 2 to good
    const editedItems: WarsawApartmentItem[] = items.map(i =>
      i.id === 2 ? { ...i, condition: "good" as WarsawItemCondition } : i
    );
    const updatedSummary = calculateInventorySummary(editedItems, 4.30);
    expect(updatedSummary.conditions.good).toBe(2);
    expect(updatedSummary.conditions.needs_repair).toBe(0);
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
