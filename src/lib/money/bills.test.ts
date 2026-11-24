import { describe, expect, it } from "vitest";
import { billDueDates, pendingDueDates } from "./bills";

const monthly = (dayOfMonth: number, startsOn: string, endsOn: string | null = null) => ({ frequency: "monthly" as const, dayOfMonth, month: null, startsOn, endsOn });

describe("billDueDates", () => {
  it("moves a day past the month's end to its last day, in leap and common years", () => {
    expect(billDueDates(monthly(31, "2027-12-01"), "2028-04-30")).toEqual(["2027-12-31", "2028-01-31", "2028-02-29", "2028-03-31", "2028-04-30"]);
    expect(billDueDates(monthly(30, "2027-01-15"), "2027-03-30")).toEqual(["2027-01-30", "2027-02-28", "2027-03-30"]);
  });

  it("starts on the start date and stops at the end date or today, whichever is first", () => {
    expect(billDueDates(monthly(10, "2026-09-11"), "2026-12-09")).toEqual(["2026-10-10", "2026-11-10"]);
    expect(billDueDates(monthly(10, "2026-09-10", "2026-11-09"), "2027-02-01")).toEqual(["2026-09-10", "2026-10-10"]);
  });

  it("falls once a year on its day and month", () => {
    const yearly = { frequency: "yearly" as const, dayOfMonth: 29, month: 2, startsOn: "2026-03-01", endsOn: null };
    expect(billDueDates(yearly, "2029-03-01")).toEqual(["2027-02-28", "2028-02-29", "2029-02-28"]);
  });
});

describe("pendingDueDates", () => {
  it("skips months already recorded under another day and keeps an older month still waiting", () => {
    expect(pendingDueDates(monthly(20, "2026-08-01"), ["2026-08-05", "2026-10-05"], "2026-12-25")).toEqual(["2026-09-20", "2026-11-20", "2026-12-20"]);
  });
});
