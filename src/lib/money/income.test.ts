import { describe, expect, it } from "vitest";
import { monthIncome, setupForMonth, socialZusFromTotal, ZUS_TOTAL_BELOW_HEALTH, type IncomeEntry, type IncomeSetup } from "./income";

const PATRYK_SETUP: IncomeSetup = { person: "Patryk", validFrom: "2026-01", taxForm: "ryczalt", currency: "EUR", ryczaltRatePercent: 12, socialZusCents: 192_676, healthCents: 83_058 };
const MARLENA_SETUP: IncomeSetup = { person: "Marlena", validFrom: "2026-01", taxForm: "skala", currency: "PLN", ryczaltRatePercent: null, socialZusCents: 0, healthCents: 32_441 };

const patryk = (month: string, grossCents: number, exchangeRate: number | null): IncomeEntry =>
  ({ month, person: "Patryk", grossCents, currency: exchangeRate ? "EUR" : "PLN", exchangeRate, costsCents: 0, socialZusCents: 0 });
const marlena = (month: string, grossPln: number, { costs = 0, social = 0 } = {}): IncomeEntry =>
  ({ month, person: "Marlena", grossCents: grossPln * 100, currency: "PLN", exchangeRate: null, costsCents: costs * 100, socialZusCents: social * 100 });

describe("ryczałt", () => {
  it("matches Patryk's hand check: 20,000 PLN gross leaves 15,123.66 PLN net", () => {
    const { result } = monthIncome({ month: "2026-11", person: "Patryk", setups: [{ ...PATRYK_SETUP, currency: "PLN" }], entries: [patryk("2026-11", 2_000_000, null)] });

    expect(result).toEqual({ grossPlnCents: 2_000_000, costsCents: 0, socialZusCents: 192_676, healthCents: 83_058, taxCents: 211_900, netCents: 1_512_366 });
  });

  it("turns an EUR entry into PLN with the entry's own rate before the tax", () => {
    const { result } = monthIncome({ month: "2026-11", person: "Patryk", setups: [PATRYK_SETUP], entries: [patryk("2026-11", 500_000, 4.2537)] });

    expect(result).toMatchObject({ grossPlnCents: 2_126_850, taxCents: 227_100, netCents: 1_624_016 });
  });

  it("keeps converting an EUR entry after the setup moves to PLN", () => {
    const { result } = monthIncome({ month: "2026-11", person: "Patryk", setups: [{ ...PATRYK_SETUP, currency: "PLN" }], entries: [patryk("2026-11", 500_000, 4.2537)] });

    expect(result?.grossPlnCents).toBe(2_126_850);
  });

  it("converts to the exact cent: €1,000.18 at 4.25 is 4,250.77 PLN", () => {
    const { result } = monthIncome({ month: "2026-11", person: "Patryk", setups: [PATRYK_SETUP], entries: [patryk("2026-11", 100_018, 4.25)] });

    expect(result?.grossPlnCents).toBe(425_077);
  });

  const handCheck = (entry: Partial<IncomeEntry>) =>
    monthIncome({ month: "2026-11", person: "Patryk", setups: [{ ...PATRYK_SETUP, currency: "PLN" }], entries: [{ ...patryk("2026-11", 2_000_000, null), ...entry }] }).result;

  it("uses the tax actually paid instead of the computed tax", () => {
    expect(handCheck({ taxPaidCents: 150_000 })).toMatchObject({ taxCents: 150_000, netCents: 1_574_266 });
  });

  it("takes a typed tax of 0 zł as a real 0, not as empty", () => {
    expect(handCheck({ taxPaidCents: 0 })).toMatchObject({ taxCents: 0, netCents: 1_724_266 });
  });

  it("lowers the net by own costs but keeps the ryczałt tax of the month without costs", () => {
    expect(handCheck({ costsCents: 300_000 })).toMatchObject({ costsCents: 300_000, taxCents: 211_900, netCents: 1_212_366 });
  });
});

describe("skala year to date", () => {
  const advances = (entries: IncomeEntry[], months: string[]) =>
    months.map((month) => monthIncome({ month, person: "Marlena", setups: [MARLENA_SETUP], entries }).result?.taxCents);

  it("pays each month the year's tax so far minus earlier advances, with health 9 % of the month's income", () => {
    const entries = [marlena("2026-01", 10_000, { costs: 1_000, social: 500 }), marlena("2026-02", 30_000, { social: 500 }), marlena("2026-03", 5_000, { social: 500 })];

    expect(advances(entries, ["2026-01", "2026-02", "2026-03"])).toEqual([0, 96_000, 54_000]);
    expect(monthIncome({ month: "2026-03", person: "Marlena", setups: [MARLENA_SETUP], entries }).result)
      .toEqual({ grossPlnCents: 500_000, costsCents: 0, socialZusCents: 50_000, healthCents: 40_500, taxCents: 54_000, netCents: 355_500 });
  });

  it("taxes income above 120,000 PLN at 32 %, counts a month without an entry as 0 and starts again in January", () => {
    const entries = [marlena("2026-01", 100_000), marlena("2026-02", 50_000), marlena("2026-04", 10_000), marlena("2027-01", 10_000)];

    expect(advances(entries, ["2026-01", "2026-02", "2026-04", "2027-01"])).toEqual([840_000, 1_200_000, 320_000, 0]);
  });

  it("charges at least the setup's health minimum", () => {
    const { result } = monthIncome({ month: "2026-05", person: "Marlena", setups: [MARLENA_SETUP], entries: [marlena("2026-05", 2_000)] });

    expect(result?.healthCents).toBe(32_441);
  });
});

describe("socialZusFromTotal", () => {
  const healthFor = (entry: IncomeEntry) => monthIncome({ month: entry.month, person: "Marlena", setups: [MARLENA_SETUP], entries: [entry] }).result?.healthCents;
  const MARLENA_MONTH: IncomeEntry = { ...marlena("2026-06", 7_020), costsCents: 43_659 };

  it("takes the health minimum off the total in a low month", () => {
    expect(socialZusFromTotal(MARLENA_SETUP, marlena("2026-05", 2_000), 43_254)).toBe(10_813);
  });

  it("finds the social ZUS whose 9 % health adds up to the typed total", () => {
    const social = socialZusFromTotal(MARLENA_SETUP, MARLENA_MONTH, 92_818);

    expect(social).toBe(36_887);
    expect(healthFor({ ...MARLENA_MONTH, socialZusCents: social })).toBe(55_931);
  });

  it("keeps the stored social ZUS and the net when a month is saved again with its own total", () => {
    const stored = { ...MARLENA_MONTH, socialZusCents: 36_887 };
    const social = socialZusFromTotal(MARLENA_SETUP, stored, 92_818);

    expect(social).toBe(36_887);
    expect(monthIncome({ month: "2026-06", person: "Marlena", setups: [MARLENA_SETUP], entries: [{ ...stored, socialZusCents: social }] }).result?.netCents).toBe(565_523);
  });

  it("keeps the stored social ZUS when two amounts give the same total", () => {
    expect(socialZusFromTotal(MARLENA_SETUP, MARLENA_MONTH, 92_822)).toBe(36_891);
    expect(socialZusFromTotal(MARLENA_SETUP, { ...MARLENA_MONTH, socialZusCents: 36_892 }, 92_822)).toBe(36_892);
  });

  it("reaches every total from the health at social 0, also when costs exceed the gross", () => {
    for (const [entry, lowest] of [[MARLENA_MONTH, 59_251], [{ ...MARLENA_MONTH, costsCents: 800_000 }, 32_441]] as const) {
      expect(() => socialZusFromTotal(MARLENA_SETUP, entry, lowest - 1)).toThrow(ZUS_TOTAL_BELOW_HEALTH);
      for (let total = lowest; total < lowest + 3_000; total++) {
        const social = socialZusFromTotal(MARLENA_SETUP, entry, total);
        expect(social + healthFor({ ...entry, socialZusCents: social })!).toBe(total);
      }
    }
  });

  it("refuses a total below the health at social 0", () => {
    expect(() => socialZusFromTotal(MARLENA_SETUP, marlena("2026-05", 2_000), 32_440)).toThrow(ZUS_TOTAL_BELOW_HEALTH);
  });
});

describe("setupForMonth", () => {
  const setups = [PATRYK_SETUP, { ...PATRYK_SETUP, validFrom: "2026-07", socialZusCents: 200_000 }, { ...MARLENA_SETUP, validFrom: "2026-03" }];

  it("uses the latest row valid from that month or earlier, and none before the first row", () => {
    expect(setupForMonth(setups, "Patryk", "2026-06")?.socialZusCents).toBe(192_676);
    expect(setupForMonth(setups, "Patryk", "2026-07")?.socialZusCents).toBe(200_000);
    expect(setupForMonth(setups, "Marlena", "2026-02")).toBeUndefined();
  });

  it("gives no result for a month without a setup, even with an entry", () => {
    expect(monthIncome({ month: "2026-02", person: "Marlena", setups, entries: [marlena("2026-02", 5_000)] }).result).toBeUndefined();
  });
});
