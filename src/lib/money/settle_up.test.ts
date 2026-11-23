import { describe, expect, it, vi } from "vitest";
import type { IncomeEntry, IncomeSetup } from "./income";
import { expenseDebts, monthSplit, paybackDebts, settleBalance, settleTotal } from "./settle_up";

const expense = (id: number, spentOn: string, paidBy: "joint" | "Patryk" | "Marlena", amountCents: number, isDeleted = false) => ({ id, spentOn, paidBy, amountCents, isDeleted });
const SPLIT_68_32 = { shares: { Patryk: 0.68, Marlena: 0.32 }, isClosed: true };

describe("settle-up", () => {
  it("nets the worked example: Patryk pays IKEA €100, Marlena pays the vet €50 at 68/32, so Patryk owes Marlena €2", () => {
    const debts = expenseDebts([expense(1, "2026-11-05", "Patryk", 10_000), expense(2, "2026-11-09", "Marlena", 5_000)], () => SPLIT_68_32);

    expect(debts.map(({ owedBy, cents }) => [owedBy, cents])).toEqual([["Marlena", 3_200], ["Patryk", 3_400]]);
    expect(settleBalance(debts)).toEqual({ EUR: -200, PLN: 0 });
  });

  it("never counts deleted or joint-account expenses", () => {
    expect(expenseDebts([expense(1, "2026-11-05", "joint", 10_000), expense(2, "2026-11-05", "Patryk", 10_000, true)], () => SPLIT_68_32)).toEqual([]);
  });

  it("rounds each entry's share to the cent before adding", () => {
    const debts = expenseDebts([expense(1, "2026-11-05", "Patryk", 1), expense(2, "2026-11-06", "Patryk", 1)], () => SPLIT_68_32);

    expect(settleBalance(debts).EUR).toBe(0);
  });

  it("rounds a share that lands on half a cent up, despite float error (0,50 € × 29 % is 15 cents)", () => {
    const [debt] = expenseDebts([expense(1, "2026-11-05", "Patryk", 50)], () => ({ shares: { Patryk: 0.71, Marlena: 0.29 } }));

    expect(debt.cents).toBe(15);
  });

  it("works out each month's split once, not once per expense", () => {
    const splitOf = vi.fn().mockReturnValue(SPLIT_68_32);

    expenseDebts([expense(1, "2026-11-05", "Patryk", 100), expense(2, "2026-11-06", "Marlena", 100), expense(3, "2026-12-01", "Patryk", 100)], splitOf);

    expect(splitOf.mock.calls).toEqual([["2026-11"], ["2026-12"]]);
  });

  it("leaves a month without a split waiting and out of the balance", () => {
    const debts = expenseDebts([expense(1, "2026-12-02", "Marlena", 10_000)], () => undefined);

    expect(debts[0].cents).toBeUndefined();
    expect(settleBalance(debts)).toEqual({ EUR: 0, PLN: 0 });
  });

  it("keeps the zł opening balance apart from the € shares", () => {
    expect(settleBalance([{ owedBy: "Marlena", cents: 900_000, currency: "PLN" }, { owedBy: "Patryk", cents: 200, currency: "EUR" }]))
      .toEqual({ EUR: -200, PLN: 900_000 });
  });

  it("converts the zł part at the rate for the total", () => {
    expect(settleTotal({ EUR: -200, PLN: 900_000 }, 4.3)).toEqual({ owedBy: "Marlena", eurCents: 209_102, plnCents: 899_140 });
    expect(settleTotal({ EUR: 1_000, PLN: -4_300 }, 4.3)).toEqual({ owedBy: undefined, eurCents: 0, plnCents: 0 });
  });

  it("does not call a balance of a few grosze settled", () => {
    expect(settleTotal({ EUR: 0, PLN: 2 }, 4.3)).toEqual({ owedBy: "Marlena", eurCents: 0, plnCents: 2 });
    expect(settleTotal({ EUR: 0, PLN: -2 }, 4.3)).toEqual({ owedBy: "Patryk", eurCents: 0, plnCents: 2 });
  });

  it("brings the 9,000 zł opening balance to exactly 0 with a 9,000 zł payback from Marlena", () => {
    const paybacks = paybackDebts([{ paidBy: "Marlena", amountCents: 900_000, currency: "PLN", isDeleted: false }]);

    expect(settleBalance([{ owedBy: "Marlena", cents: 900_000, currency: "PLN" }, ...paybacks])).toEqual({ EUR: 0, PLN: 0 });
  });

  it("never counts a deleted payback", () => {
    expect(paybackDebts([{ paidBy: "Patryk", amountCents: 5_000, currency: "EUR", isDeleted: true }])).toEqual([]);
  });
});

describe("monthSplit", () => {
  const setup = (person: "Patryk" | "Marlena"): IncomeSetup => ({ person, validFrom: "2026-01", taxForm: "skala", currency: "PLN", ryczaltRatePercent: null, socialZusCents: 0, healthCents: 0 });
  const entry = (person: "Patryk" | "Marlena"): IncomeEntry => ({ month: "2026-10", person, grossCents: 1_000_000, currency: "PLN", exchangeRate: null, costsCents: 0, socialZusCents: 0 });
  const income = { basis: "lastMonth" as const, setups: [setup("Patryk"), setup("Marlena")], entries: [entry("Patryk"), entry("Marlena")] };
  const closed = [{ month: "2026-11", shares: { Patryk: 0.68, Marlena: 0.32 } }];

  it("uses the frozen shares of a closed month", () => {
    expect(monthSplit({ month: "2026-11", closed, ...income })).toEqual({ shares: { Patryk: 0.68, Marlena: 0.32 }, isClosed: true });
  });

  it("uses the live split of an open month", () => {
    expect(monthSplit({ month: "2026-11", closed: [], ...income })).toEqual({ shares: { Patryk: 0.5, Marlena: 0.5 }, isClosed: false });
  });

  it("gives no split to an open month without income before it", () => {
    expect(monthSplit({ month: "2026-10", closed, ...income })).toBeUndefined();
  });
});
