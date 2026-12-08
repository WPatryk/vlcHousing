import { describe, expect, it } from "vitest";
import { currentSplit, incomeSplit, monthPaidInCents, suggestedContributions, warsawNetRentCents, type WarsawRent } from "./contributions";
import type { IncomeEntry, IncomeSetup, Person } from "./income";

const net = (month: string, person: Person, netCents: number) => ({ month, person, netCents });
const NETS = [
  net("2025-10", "Patryk", 100), net("2025-10", "Marlena", 9_999_999),
  net("2026-08", "Patryk", 900_000),
  net("2026-09", "Patryk", 1_000_000), net("2026-09", "Marlena", 500_000),
  net("2026-10", "Patryk", 1_400_000), net("2026-10", "Marlena", 300_000),
  net("2026-11", "Patryk", 1), net("2026-11", "Marlena", 9_000_000),
];

describe("currentSplit", () => {
  it("splits by the net after the tax actually paid and own costs of a ryczałt entry", () => {
    const setups: IncomeSetup[] = [
      { person: "Patryk", validFrom: "2026-01", taxForm: "ryczalt", currency: "PLN", ryczaltRatePercent: 12, socialZusCents: 192_676, healthCents: 83_058 },
      { person: "Marlena", validFrom: "2026-01", taxForm: "ryczalt", currency: "PLN", ryczaltRatePercent: 12, socialZusCents: 0, healthCents: 0 },
    ];
    const entry = (person: Person, extra: Partial<IncomeEntry> = {}): IncomeEntry =>
      ({ month: "2026-10", person, grossCents: 2_000_000, currency: "PLN", exchangeRate: null, costsCents: 0, socialZusCents: 0, ...extra });
    const entries = [entry("Patryk", { taxPaidCents: 100_000, costsCents: 312_366 }), entry("Marlena", { taxPaidCents: 0, costsCents: 800_000 })];

    expect(currentSplit({ month: "2026-11", basis: "lastMonth", setups, entries })?.averageNetCents).toEqual({ Patryk: 1_311_900, Marlena: 1_200_000 });
  });
});

describe("incomeSplit", () => {
  it("averages the 12 months before the month, counting only months where both people have a net", () => {
    expect(incomeSplit({ month: "2026-11", basis: "average12", nets: NETS })).toEqual({
      monthCount: 2, averageNetCents: { Patryk: 1_200_000, Marlena: 400_000 }, shares: { Patryk: 0.75, Marlena: 0.25 },
    });
  });

  it("uses only the month before with the last-month basis", () => {
    const split = incomeSplit({ month: "2026-11", basis: "lastMonth", nets: NETS });

    expect(split?.monthCount).toBe(1);
    expect(split?.shares.Patryk).toBeCloseTo(14 / 17);
    expect(split?.shares.Marlena).toBeCloseTo(3 / 17);
  });

  it("gives no split when the month before has only one person's net", () => {
    expect(incomeSplit({ month: "2026-09", basis: "lastMonth", nets: NETS })).toBeUndefined();
  });

  it("shows a negative average net as it is, while the shares count it as 0", () => {
    const nets = [net("2026-10", "Patryk", -50_000), net("2026-10", "Marlena", 300_000)];

    expect(incomeSplit({ month: "2026-11", basis: "lastMonth", nets })).toEqual({
      monthCount: 1, averageNetCents: { Patryk: -50_000, Marlena: 300_000 }, shares: { Patryk: 0, Marlena: 1 },
    });
  });

  it("gives no split without any earlier income", () => {
    expect(incomeSplit({ month: "2026-11", basis: "average12", nets: [] })).toBeUndefined();
    expect(incomeSplit({ month: "2026-11", basis: "average12", nets: [net("2026-10", "Patryk", 0), net("2026-10", "Marlena", 0)] })).toBeUndefined();
  });
});

const RENT: WarsawRent = { validFrom: "2026-01", rentCents: 300_000, adminFeeCents: 80_000, taxRatePercent: 8.5 };

describe("warsawNetRentCents", () => {
  it("takes the fee and 8.5 % of the rent off the rent, from the latest row valid that month", () => {
    const emptyFlat = { ...RENT, validFrom: "2026-12", rentCents: 0 };

    expect(warsawNetRentCents([RENT, emptyFlat], "2026-11")).toBe(194_500);
    expect(warsawNetRentCents([RENT, emptyFlat], "2026-12")).toBe(-80_000);
    expect(warsawNetRentCents([RENT], "2025-12")).toBe(0);
  });
});

describe("suggestedContributions", () => {
  it("matches the hand check: plan €3,000 minus 1,945 PLN rent at 4.40, split 75/25", () => {
    expect(suggestedContributions({ planCents: 300_000, netRentPlnCents: 194_500, rate: 4.4, shares: { Patryk: 0.75, Marlena: 0.25 } })).toEqual({
      rentEurCents: 44_205, neededCents: 255_795,
      Patryk: { eurCents: 191_846, plnCents: 844_122 },
      Marlena: { eurCents: 63_949, plnCents: 281_376 },
    });
  });

  it("asks for nothing when the rent covers the plan, and adds the fee of an empty flat", () => {
    const shares = { Patryk: 0.5, Marlena: 0.5 };

    expect(suggestedContributions({ planCents: 40_000, netRentPlnCents: 194_500, rate: 4.4, shares }).Patryk.eurCents).toBe(0);
    expect(suggestedContributions({ planCents: 300_000, netRentPlnCents: -80_000, rate: 4.4, shares }).Patryk.eurCents).toBe(159_091);
  });

  it("expects both contributions and the forwarded Warsaw rent in € to reach the joint account, and only the rent before there is a split", () => {
    const month = { month: "2026-11", basis: "lastMonth" as const, setups: [], entries: [], planCents: 300_000, rate: 4.4 };
    const warsawRent = [{ validFrom: "2026-01", rentCents: 194_500, adminFeeCents: 0, taxRatePercent: 0 }];

    expect(monthPaidInCents({ ...month, warsawRent, closedShares: { Patryk: 0.75, Marlena: 0.25 } })).toBe(300_000);
    expect(monthPaidInCents({ ...month, warsawRent })).toBe(44_205);
  });

  it("adds no rent for an empty flat, whose fee only raises the contributions", () => {
    const emptyFlat = [{ validFrom: "2026-01", rentCents: 0, adminFeeCents: 80_000, taxRatePercent: 8.5 }];

    expect(monthPaidInCents({
      month: "2026-11", basis: "lastMonth", setups: [], entries: [], planCents: 300_000, rate: 4.4, warsawRent: emptyFlat, closedShares: { Patryk: 0.5, Marlena: 0.5 },
    })).toBe(318_182);
  });

  it("splits an odd cent so the two contributions add up to what is needed", () => {
    const { Patryk, Marlena } = suggestedContributions({ planCents: 101, netRentPlnCents: 0, rate: 4.4, shares: { Patryk: 0.5, Marlena: 0.5 } });

    expect([Patryk.eurCents, Marlena.eurCents]).toEqual([51, 50]);
  });
});
