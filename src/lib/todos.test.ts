import { describe, expect, it } from "vitest";
import { nextDueOn, repeatDates } from "./todos";

describe("nextDueOn", () => {
  it("moves a weekly to-do by seven days, across a month end", () => {
    expect(nextDueOn({ dueOn: "2026-11-28", repeat: "weekly", repeatAnchorOn: "2026-11-28" })).toBe("2026-12-05");
  });

  it("moves a monthly to-do from the 31st to a short month's last day and back to the 31st later", () => {
    const anchor = { repeat: "monthly" as const, repeatAnchorOn: "2027-01-31" };

    expect(nextDueOn({ ...anchor, dueOn: "2027-01-31" })).toBe("2027-02-28");
    expect(nextDueOn({ ...anchor, dueOn: "2027-02-28" })).toBe("2027-03-31");
    expect(nextDueOn({ ...anchor, dueOn: "2027-03-31" })).toBe("2027-04-30");
  });

  it("keeps a yearly 29 February on 28 February in common years and on 29 February in leap years", () => {
    const anchor = { repeat: "yearly" as const, repeatAnchorOn: "2028-02-29" };

    expect(nextDueOn({ ...anchor, dueOn: "2028-02-29" })).toBe("2029-02-28");
    expect(nextDueOn({ ...anchor, dueOn: "2031-02-28" })).toBe("2032-02-29");
  });
});

describe("repeatDates", () => {
  it("lists every date from the current one up to the end, none before the start", () => {
    const todo = { dueOn: "2026-12-31", repeat: "monthly" as const, repeatAnchorOn: "2026-10-31" };

    expect(repeatDates(todo, "2027-01-01", "2027-04-30")).toEqual(["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"]);
  });
});
