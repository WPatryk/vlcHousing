import { describe, expect, it } from "vitest";
import { balanceCheckRows, paidInPrefillCents } from "./balance_checks";

const check = (id: number, checkedOn: string, balanceCents: number, paidInCents = 0) => ({ id, checkedOn, balanceCents, paidInCents });
const spent = (spentOn: string, amountCents: number, paidBy: "joint" | "Patryk" | "Marlena" = "joint", isDeleted = false) => ({ spentOn, amountCents, paidBy, isDeleted });

describe("balanceCheckRows", () => {
  it("leaves the first check as a starting point and expects the next from the previous balance, money paid in and joint spending", () => {
    const rows = balanceCheckRows([check(2, "2026-12-01", 150_000, 200_000), check(1, "2026-11-01", 100_000)], [spent("2026-11-15", 120_000)], []);

    expect(rows).toEqual([
      check(1, "2026-11-01", 100_000),
      { ...check(2, "2026-12-01", 150_000, 200_000), expectedCents: 180_000, differenceCents: -30_000 },
    ]);
  });

  it("counts spending after the previous check's date up to and including the check's date", () => {
    const expenses = [spent("2026-11-01", 1), spent("2026-11-02", 10), spent("2026-11-30", 100), spent("2026-12-01", 1_000)];

    const [, second] = balanceCheckRows([check(1, "2026-11-01", 10_000), check(2, "2026-11-30", 9_890)], expenses, []);

    expect(second).toMatchObject({ expectedCents: 9_890, differenceCents: 0 });
  });

  it("ignores deleted expenses and expenses paid by one partner", () => {
    const expenses = [spent("2026-11-10", 500, "joint", true), spent("2026-11-10", 700, "Patryk"), spent("2026-11-10", 900, "Marlena")];

    const [, second] = balanceCheckRows([check(1, "2026-11-01", 10_000), check(2, "2026-11-30", 10_000)], expenses, []);

    expect(second).toMatchObject({ expectedCents: 10_000, differenceCents: 0 });
  });

  it("counts personal purchases with the joint card as money out and repayments to the joint account as money in", () => {
    const jointDebts = [
      { kind: "purchase" as const, paidOn: "2026-11-10", amountCents: 1_977, isDeleted: false },
      { kind: "repayment" as const, paidOn: "2026-11-20", amountCents: 1_000, isDeleted: false },
      { kind: "purchase" as const, paidOn: "2026-11-20", amountCents: 5_000, isDeleted: true },
      { kind: "repayment" as const, paidOn: "2026-12-01", amountCents: 977, isDeleted: false },
    ];

    const [, second] = balanceCheckRows([check(1, "2026-11-01", 10_000), check(2, "2026-11-30", 9_023)], [], jointDebts);

    expect(second).toMatchObject({ expectedCents: 9_023, differenceCents: 0 });
  });
});

describe("paidInPrefillCents", () => {
  const suggestions = [{ month: "2026-11", cents: 1 }, { month: "2026-12", cents: 10 }, { month: "2027-01", cents: 100 }, { month: "2027-02", cents: 1_000 }];
  const payment = (paidOn: string, amountCents: number, isDeleted = false) => ({ paidOn, amountCents, isDeleted });

  it("adds the payments dated after the previous check up to and including the new check, whatever month they are for", () => {
    const payments = [payment("2026-11-01", 1), payment("2026-11-02", 10), payment("2026-11-30", 100), payment("2026-12-01", 1_000)];

    expect(paidInPrefillCents("2026-11-01", "2026-11-30", payments, suggestions)).toBe(110);
  });

  it("counts a forwarded Warsaw rent transfer's € like any payment", () => {
    const rent = { ...payment("2026-11-10", 82_654), kind: "warsawRent", person: "Patryk", amountPlnCents: 350_000, exchangeRate: 4.2345 };

    expect(paidInPrefillCents("2026-11-01", "2026-11-30", [payment("2026-11-09", 10), rent], suggestions)).toBe(82_664);
  });

  it("leaves out deleted payments", () => {
    const payments = [payment("2026-11-10", 10), payment("2026-11-11", 100, true)];

    expect(paidInPrefillCents("2026-11-01", "2026-11-30", payments, suggestions)).toBe(10);
  });

  it("falls back to the months whose 1st day is after the previous check and on or before the new check when no payment is dated in between", () => {
    const payments = [payment("2026-11-01", 5), payment("2027-01-02", 50), payment("2026-12-15", 500, true)];

    expect(paidInPrefillCents("2026-11-01", "2027-01-01", payments, suggestions)).toBe(110);
    expect(paidInPrefillCents("2026-10-31", "2026-12-31", [], suggestions)).toBe(11);
  });

  it("adds nothing when no month started in between", () => {
    expect(paidInPrefillCents("2026-12-01", "2026-12-31", [], suggestions)).toBe(0);
  });

  it("has no pre-fill without payments in between or suggestions", () => {
    expect(paidInPrefillCents("2026-12-01", "2026-12-31", [payment("2026-12-01", 5)])).toBeUndefined();
  });
});
