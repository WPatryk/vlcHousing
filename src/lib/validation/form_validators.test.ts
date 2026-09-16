import { describe, it, expect } from "vitest";
import {
  validateHousingForm,
  validateViewingForm,
  validateHandoverItemForm,
  validateCargoBoxForm,
  validateRunwayExpenseForm,
  validateMeterReading,
} from "./form_validators";

describe("validateHousingForm", () => {
  it("passes for valid housing property data", () => {
    const valid = {
      title: "Sunny 2BR in Ruzafa",
      price: 1200,
      neighborhood: "Ruzafa",
      usefulSqm: 80,
      bedrooms: 2,
      bathrooms: 1,
      guaranteeMonths: 1,
      assignedTo: "Both",
    };
    const result = validateHousingForm(valid);
    expect(result.isValid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it("fails on empty title or short title", () => {
    const res = validateHousingForm({ title: "A", price: 1200, neighborhood: "Ruzafa" });
    expect(res.isValid).toBe(false);
    expect(res.errors.title).toBeDefined();
  });

  it("fails on non-positive price or NaN", () => {
    const resNegative = validateHousingForm({ title: "Apartment", price: -100, neighborhood: "Ruzafa" });
    expect(resNegative.isValid).toBe(false);
    expect(resNegative.errors.price).toBeDefined();

    const resZero = validateHousingForm({ title: "Apartment", price: 0, neighborhood: "Ruzafa" });
    expect(resZero.isValid).toBe(false);
    expect(resZero.errors.price).toBeDefined();
  });

  it("fails on empty neighborhood", () => {
    const res = validateHousingForm({ title: "Apartment", price: 1200, neighborhood: "  " });
    expect(res.isValid).toBe(false);
    expect(res.errors.neighborhood).toBeDefined();
  });

  it("fails on invalid additional guarantee months exceeding LAU 2m cap", () => {
    const res = validateHousingForm({ title: "Apartment", price: 1200, neighborhood: "Ruzafa", guaranteeMonths: 3 });
    expect(res.isValid).toBe(false);
    expect(res.errors.guaranteeMonths).toContain("cannot exceed 2 months");
  });

  it("fails on invalid assignedTo partner", () => {
    const res = validateHousingForm({ title: "Apartment", price: 1200, neighborhood: "Ruzafa", assignedTo: "Invalid" });
    expect(res.isValid).toBe(false);
    expect(res.errors.assignedTo).toBeDefined();
  });
});

describe("validateViewingForm", () => {
  it("passes for valid date and time", () => {
    const res = validateViewingForm({ viewingDate: "2026-11-20", viewingTime: "17:00" });
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
  });

  it("fails for missing or malformed date", () => {
    const res = validateViewingForm({ viewingDate: "invalid-date", viewingTime: "17:00" });
    expect(res.isValid).toBe(false);
    expect(res.errors.viewingDate).toBeDefined();
  });

  it("fails for empty time slot", () => {
    const res = validateViewingForm({ viewingDate: "2026-11-20", viewingTime: "" });
    expect(res.isValid).toBe(false);
    expect(res.errors.viewingTime).toBeDefined();
  });
});

describe("validateHandoverItemForm", () => {
  it("passes for valid item input", () => {
    const res = validateHandoverItemForm({
      itemName: "Bosch Washing Machine",
      room: "Kitchen",
      quantity: 1,
      estimatedValuePln: 2500,
    });
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
  });

  it("fails on empty item name or missing room", () => {
    const res = validateHandoverItemForm({ itemName: "", room: "" });
    expect(res.isValid).toBe(false);
    expect(res.errors.itemName).toBeDefined();
    expect(res.errors.room).toBeDefined();
  });

  it("fails on quantity < 1 or negative replacement value", () => {
    const res = validateHandoverItemForm({
      itemName: "Table",
      room: "Living Room",
      quantity: 0,
      estimatedValuePln: -50,
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.quantity).toBeDefined();
    expect(res.errors.estimatedValuePln).toBeDefined();
  });
});

describe("validateCargoBoxForm", () => {
  it("passes for valid cargo box", () => {
    const res = validateCargoBoxForm({
      boxNumber: "Box #10",
      title: "Kitchen Cookware",
      weightKg: 18.5,
      channel: "Car Trunk",
    });
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
  });

  it("fails on missing boxNumber or empty title", () => {
    const res = validateCargoBoxForm({ boxNumber: "", title: "" });
    expect(res.isValid).toBe(false);
    expect(res.errors.boxNumber).toBeDefined();
    expect(res.errors.title).toBeDefined();
  });

  it("fails on weight <= 0 or invalid channel", () => {
    const res = validateCargoBoxForm({
      boxNumber: "Box #1",
      title: "Clothes",
      weightKg: -5,
      channel: "Airplane",
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.weightKg).toBeDefined();
    expect(res.errors.channel).toBeDefined();
  });
});

describe("validateRunwayExpenseForm", () => {
  it("passes for valid expense", () => {
    const res = validateRunwayExpenseForm({
      name: "Apartment Deposit",
      amountEur: 1200,
      category: "rental_deposit",
      payer: "Patryk",
    });
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
  });

  it("passes for valid dual-currency expense", () => {
    const res = validateRunwayExpenseForm({
      name: "DPD Courier Freight",
      amountEur: 232.56,
      amountOriginal: 1000,
      currencyOriginal: "PLN",
      exchangeRateUsed: 4.30,
      category: "freight_courier",
      payer: "Both",
    });
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
  });

  it("fails on empty name, zero amount, or missing category", () => {
    const res = validateRunwayExpenseForm({
      name: "",
      amountEur: 0,
      category: "",
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.name).toBeDefined();
    expect(res.errors.amountEur).toBeDefined();
    expect(res.errors.category).toBeDefined();
  });

  it("fails on invalid currency or non-positive exchange rate", () => {
    const resInvalidCurrency = validateRunwayExpenseForm({
      name: "IKEA Bed",
      amountEur: 500,
      category: "furniture_ikea",
      currencyOriginal: "USD",
    });
    expect(resInvalidCurrency.isValid).toBe(false);
    expect(resInvalidCurrency.errors.currencyOriginal).toBeDefined();

    const resNegativeRate = validateRunwayExpenseForm({
      name: "IKEA Bed",
      amountEur: 500,
      category: "furniture_ikea",
      currencyOriginal: "EUR",
      exchangeRateUsed: -1,
    });
    expect(resNegativeRate.isValid).toBe(false);
    expect(resNegativeRate.errors.exchangeRateUsed).toBeDefined();
  });
});

describe("validateMeterReading", () => {
  it("validates correct meter readings", () => {
    const res = validateMeterReading("1234.5", "1250.0");
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
    expect(res.warning).toBeUndefined();
  });

  it("detects non-numeric inputs", () => {
    const res = validateMeterReading("abc", "1200");
    expect(res.isValid).toBe(false);
    expect(res.errors.initialReading).toBeDefined();
  });

  it("warns when final reading is lower than baseline", () => {
    const res = validateMeterReading("1500.0", "1400.0");
    expect(res.isValid).toBe(true);
    expect(res.warning).toBeDefined();
  });
});
