import { expect, it } from "vitest";
import { drivingAllowanceForDate, setDrivingAllowance } from "./day_driving_allowance";
import { DEFAULT_DRIVING_LIMITS } from "./trip_settings";

it("keeps completed dates and expires an exact-date exception over a future default", () => {
  const limits = { ...DEFAULT_DRIVING_LIMITS, dayDrivingAllowances: [
    { date: "2026-11-04", scope: "remaining" as const, minutes: 480 },
    { date: "2026-11-05", scope: "today" as const, minutes: 720 },
  ] };
  expect(drivingAllowanceForDate(limits, "2026-11-03")).toBe(600);
  expect(drivingAllowanceForDate(limits, "2026-11-04")).toBe(480);
  expect(drivingAllowanceForDate(limits, "2026-11-05")).toBe(720);
  expect(drivingAllowanceForDate(limits, "2026-11-06")).toBe(480);
});

it("replaces today's choice when applying a new default from today", () => {
  const rules = setDrivingAllowance([{ date: "2026-11-03", scope: "today", minutes: 720 }], { date: "2026-11-03", scope: "remaining", minutes: 480 });
  expect(drivingAllowanceForDate({ ...DEFAULT_DRIVING_LIMITS, dayDrivingAllowances: rules }, "2026-11-03")).toBe(480);
});
