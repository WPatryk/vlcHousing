import { describe, expect, it } from "vitest";
import { contributionPaid, eurCentsFromPln, type PaymentKind } from "./contribution_payments";

const DECEMBER = "2026-12";
const TARGETS = { Patryk: 180_000, Marlena: 95_000 };
const payment = (person: "Patryk" | "Marlena", amountCents: number, { forMonth = DECEMBER, isDeleted = false, kind = "contribution" as PaymentKind } = {}) =>
  ({ forMonth, person, amountCents, isDeleted, kind });

describe("contributionPaid", () => {
  it("marks a person paid when the payments match the target exactly", () => {
    expect(contributionPaid({ forMonth: DECEMBER, payments: [payment("Patryk", 100_000), payment("Patryk", 80_000)], targetCents: TARGETS }))
      .toEqual({ Patryk: { paidCents: 180_000, leftCents: 0 }, Marlena: { paidCents: 0, leftCents: 95_000 } });
  });

  it("leaves what is still to pay when the payments are under the target", () => {
    expect(contributionPaid({ forMonth: DECEMBER, payments: [payment("Marlena", 50_000)], targetCents: TARGETS }).Marlena).toEqual({ paidCents: 50_000, leftCents: 45_000 });
  });

  it("gives a negative amount left when a person paid more than the target", () => {
    expect(contributionPaid({ forMonth: DECEMBER, payments: [payment("Patryk", 200_000)], targetCents: TARGETS }).Patryk).toEqual({ paidCents: 200_000, leftCents: -20_000 });
  });

  it.each([
    ["0,99 € under", 179_901, 0],
    ["1,00 € under", 179_900, 100],
    ["0,99 € over", 180_099, 0],
    ["1,00 € over", 180_100, -100],
  ])("counts a payment %s the target as paid only when less than 1 € off", (_case, paid, left) => {
    expect(contributionPaid({ forMonth: DECEMBER, payments: [payment("Patryk", paid)], targetCents: TARGETS }).Patryk.leftCents).toBe(left);
  });

  it("gives only what was paid when there is no target", () => {
    expect(contributionPaid({ forMonth: DECEMBER, payments: [payment("Patryk", 30_000)] })).toEqual({ Patryk: { paidCents: 30_000 }, Marlena: { paidCents: 0 } });
  });

  it("never counts deleted payments or payments for another month", () => {
    const payments = [payment("Marlena", 40_000), payment("Marlena", 55_000, { isDeleted: true }), payment("Marlena", 55_000, { forMonth: "2026-11" })];
    expect(contributionPaid({ forMonth: DECEMBER, payments, targetCents: TARGETS }).Marlena).toEqual({ paidCents: 40_000, leftCents: 55_000 });
  });

  it("never counts a forwarded Warsaw rent transfer toward Patryk's share", () => {
    const payments = [payment("Patryk", 100_000), payment("Patryk", 82_654, { kind: "warsawRent" })];
    expect(contributionPaid({ forMonth: DECEMBER, payments, targetCents: TARGETS }).Patryk).toEqual({ paidCents: 100_000, leftCents: 80_000 });
  });
});

describe("eurCentsFromPln", () => {
  it.each([
    ["a transfer at the NBP rate", 350_000, 4.2345, 82_654],
    ["half a cent up", 1, 2, 1],
    ["under half a cent down", 1, 4.2, 0],
  ])("rounds %s to the cent", (_case, plnCents, rate, eurCents) => {
    expect(eurCentsFromPln(plnCents, rate)).toBe(eurCents);
  });
});
