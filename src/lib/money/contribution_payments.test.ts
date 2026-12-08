import { describe, expect, it } from "vitest";
import { contributionPaid, eurCentsFromPln, rentForwarded, type PaymentKind } from "./contribution_payments";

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

describe("rentForwarded", () => {
  const EXPECTED = 194_500;
  const rent = (amountPlnCents: number, { forMonth = DECEMBER, isDeleted = false } = {}) => ({ forMonth, kind: "warsawRent" as PaymentKind, amountPlnCents, isDeleted });

  it("leaves nothing missing when the forwarded rent matches the expected net rent exactly", () => {
    expect(rentForwarded({ forMonth: DECEMBER, payments: [rent(100_000), rent(94_500)], expectedPlnCents: EXPECTED })).toEqual({ forwardedPlnCents: 194_500, leftPlnCents: 0 });
  });

  it("gives what is still missing when less was forwarded", () => {
    expect(rentForwarded({ forMonth: DECEMBER, payments: [rent(100_000)], expectedPlnCents: EXPECTED })).toEqual({ forwardedPlnCents: 100_000, leftPlnCents: 94_500 });
  });

  it("gives a negative amount left when more was forwarded", () => {
    expect(rentForwarded({ forMonth: DECEMBER, payments: [rent(350_000)], expectedPlnCents: EXPECTED })).toEqual({ forwardedPlnCents: 350_000, leftPlnCents: -155_500 });
  });

  it.each([
    ["0,99 zł under", 194_401, 0],
    ["1,00 zł under", 194_400, 100],
    ["0,99 zł over", 194_599, 0],
    ["1,00 zł over", 194_600, -100],
  ])("counts a transfer %s the expected rent as forwarded only when less than 1 zł off", (_case, forwarded, left) => {
    expect(rentForwarded({ forMonth: DECEMBER, payments: [rent(forwarded)], expectedPlnCents: EXPECTED }).leftPlnCents).toBe(left);
  });

  it("never counts deleted transfers, transfers for another month or contribution payments", () => {
    const contribution = { forMonth: DECEMBER, kind: "contribution" as PaymentKind, amountPlnCents: null, isDeleted: false };
    const payments = [rent(100_000), rent(50_000, { isDeleted: true }), rent(50_000, { forMonth: "2026-11" }), contribution];
    expect(rentForwarded({ forMonth: DECEMBER, payments, expectedPlnCents: EXPECTED })).toEqual({ forwardedPlnCents: 100_000, leftPlnCents: 94_500 });
  });

  it.each([["no rent", 0], ["an empty flat's fee", -80_000]])("gives only what was forwarded when %s is expected", (_case, expectedPlnCents) => {
    expect(rentForwarded({ forMonth: DECEMBER, payments: [rent(30_000)], expectedPlnCents })).toEqual({ forwardedPlnCents: 30_000 });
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
