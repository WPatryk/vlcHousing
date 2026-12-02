import { describe, expect, it } from "vitest";
import { jointOwed } from "./joint_debts";

const row = (kind: "purchase" | "repayment", person: "Patryk" | "Marlena", amountCents: number, isDeleted = false) => ({ kind, person, amountCents, isDeleted });

describe("jointOwed", () => {
  it("makes Marlena owe the joint account 19,77 € after a 19,77 € personal purchase with the joint card", () => {
    expect(jointOwed([row("purchase", "Marlena", 1_977)])).toEqual({ Patryk: 0, Marlena: 1_977 });
  });

  it("brings Marlena back to 0 once she repays the 19,77 €", () => {
    expect(jointOwed([row("purchase", "Marlena", 1_977), row("repayment", "Marlena", 1_977)])).toEqual({ Patryk: 0, Marlena: 0 });
  });

  it("never counts deleted purchases or repayments", () => {
    expect(jointOwed([row("purchase", "Marlena", 1_977), row("purchase", "Marlena", 500, true), row("repayment", "Marlena", 1_977, true)]))
      .toEqual({ Patryk: 0, Marlena: 1_977 });
  });

  it("keeps each person's amount apart", () => {
    expect(jointOwed([row("purchase", "Patryk", 3_000), row("purchase", "Marlena", 1_977), row("repayment", "Patryk", 1_000)]))
      .toEqual({ Patryk: 2_000, Marlena: 1_977 });
  });
});
