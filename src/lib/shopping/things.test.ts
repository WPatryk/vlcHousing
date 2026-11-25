import { expect, it } from "vitest";
import { openThingsTotalCents } from "./things";

it("adds up only the things not bought yet", () => {
  expect(openThingsTotalCents([
    { priceCents: 12_999, boughtExpenseId: null },
    { priceCents: 4_550, boughtExpenseId: null },
    { priceCents: 80_000, boughtExpenseId: 7 },
  ])).toBe(17_549);
});
