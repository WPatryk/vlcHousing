import { describe, it, expect } from "vitest";
import {
  buildMockProperty,
  buildMockCargoBox,
  buildMockExpense,
  buildMockTask,
  buildMockProfile,
  buildMockHandoverItem,
} from "./factories";

describe("Test Fixture Mock Factories", () => {
  describe("buildMockProperty", () => {
    it("generates a valid default property entity", () => {
      const property = buildMockProperty();
      expect(property.id).toBe(1);
      expect(property.neighborhood).toBe("Ruzafa");
      expect(property.price).toBe(1350);
      expect(property.hasBalcony).toBe(true);
      expect(property.depositMonths).toBe(1.0);
    });

    it("respects partial overrides", () => {
      const customized = buildMockProperty({
        id: 99,
        title: "Penthouse in Benimaclet",
        price: 1800,
        hasTerrace: true,
        neighborhood: "Benimaclet",
      });
      expect(customized.id).toBe(99);
      expect(customized.title).toBe("Penthouse in Benimaclet");
      expect(customized.price).toBe(1800);
      expect(customized.hasTerrace).toBe(true);
      expect(customized.neighborhood).toBe("Benimaclet");
      // Other defaults remain intact
      expect(customized.listingType).toBe("rent");
    });
  });

  describe("buildMockCargoBox", () => {
    it("generates a valid default cargo box entity", () => {
      const box = buildMockCargoBox();
      expect(box.id).toBe(1);
      expect(box.boxNumber).toBe("Box #01");
      expect(box.channel).toBe("Car Trunk");
      expect(box.status).toBe("packed");
      expect(box.weightKg).toBe(18.5);
    });

    it("respects partial overrides", () => {
      const customized = buildMockCargoBox({
        boxNumber: "Box #42",
        channel: "Courier Freight",
        weightKg: 25.0,
        status: "in_transit",
        trackingCode: "GLS-123456",
      });
      expect(customized.boxNumber).toBe("Box #42");
      expect(customized.channel).toBe("Courier Freight");
      expect(customized.weightKg).toBe(25.0);
      expect(customized.status).toBe("in_transit");
      expect(customized.trackingCode).toBe("GLS-123456");
    });
  });

  describe("buildMockExpense", () => {
    it("generates a valid default relocation expense entity", () => {
      const expense = buildMockExpense();
      expect(expense.id).toBe(1);
      expect(expense.category).toBe("rental_deposit");
      expect(expense.amountEur).toBe(2700);
      expect(expense.paymentStatus).toBe("estimated");
      expect(expense.payer).toBe("Both");
    });

    it("respects partial overrides", () => {
      const customized = buildMockExpense({
        name: "French Tolls AP-7 / A9",
        category: "fuel_tolls",
        amountEur: 145.5,
        paymentStatus: "paid",
        paidDate: "2026-11-16",
      });
      expect(customized.name).toBe("French Tolls AP-7 / A9");
      expect(customized.category).toBe("fuel_tolls");
      expect(customized.amountEur).toBe(145.5);
      expect(customized.paymentStatus).toBe("paid");
      expect(customized.paidDate).toBe("2026-11-16");
    });
  });

  describe("buildMockTask", () => {
    it("generates a valid default timeline task / milestone entity", () => {
      const task = buildMockTask();
      expect(task.id).toBe(1);
      expect(task.phaseId).toBe(1);
      expect(task.track).toBe("housing");
      expect(task.title).toBe("Sign Valencia Habitual Rental Agreement");
      expect(task.isPriorityT30).toBe(true);
      expect(task.status).toBe("in_progress");
    });

    it("respects partial overrides", () => {
      const customized = buildMockTask({
        id: 7,
        title: "Submit Modelo 06 Tax Exemption",
        track: "finance",
        phaseId: 4,
        status: "pending",
        isPriorityT30: false,
      });
      expect(customized.id).toBe(7);
      expect(customized.title).toBe("Submit Modelo 06 Tax Exemption");
      expect(customized.track).toBe("finance");
      expect(customized.phaseId).toBe(4);
      expect(customized.status).toBe("pending");
      expect(customized.isPriorityT30).toBe(false);
    });
  });

  describe("buildMockProfile", () => {
    it("generates a valid default relocation profile entity", () => {
      const profile = buildMockProfile();
      expect(profile.id).toBe(1);
      expect(profile.originCity).toBe("Warsaw");
      expect(profile.destinationCity).toBe("Valencia");
      expect(profile.petsCount).toBe(2);
      expect(profile.vehicleModel).toBe("Skoda Octavia Combi");
      expect(profile.patrykMonthlyIncomePln).toBe(26000);
      expect(profile.marlenaMonthlyIncomePln).toBe(12000);
      expect(profile.liquidReservesEur).toBe(15000);
    });

    it("respects partial overrides", () => {
      const customized = buildMockProfile({
        moveDate: "2026-12-01",
        liquidReservesEur: 25000,
        exchangeRateEurPln: 4.25,
      });
      expect(customized.moveDate).toBe("2026-12-01");
      expect(customized.liquidReservesEur).toBe(25000);
      expect(customized.exchangeRateEurPln).toBe(4.25);
      expect(customized.originCity).toBe("Warsaw");
    });
  });

  describe("buildMockHandoverItem", () => {
    it("generates a valid default Warsaw handover inventory item", () => {
      const item = buildMockHandoverItem();
      expect(item.id).toBe(1);
      expect(item.itemName).toBe("Dining Table Oak");
      expect(item.room).toBe("Living Room");
      expect(item.category).toBe("Furniture");
      expect(item.condition).toBe("good");
      expect(item.isEssential).toBe(true);
    });

    it("respects partial overrides", () => {
      const customized = buildMockHandoverItem({
        id: 12,
        itemName: "Espresso Machine",
        room: "Kitchen",
        category: "Appliances",
        estimatedValuePln: 2500,
        condition: "brand_new",
      });
      expect(customized.id).toBe(12);
      expect(customized.itemName).toBe("Espresso Machine");
      expect(customized.room).toBe("Kitchen");
      expect(customized.category).toBe("Appliances");
      expect(customized.estimatedValuePln).toBe(2500);
      expect(customized.condition).toBe("brand_new");
    });
  });

  describe("Fixture immutability & independence", () => {
    it("produces fresh objects on subsequent invocations", () => {
      const first = buildMockProperty();
      const second = buildMockProperty();
      expect(first).not.toBe(second);
      expect(first).toEqual(second);

      first.price = 9999;
      expect(second.price).toBe(1350);
    });
  });
});
