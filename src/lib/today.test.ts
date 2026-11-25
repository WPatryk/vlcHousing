import { describe, expect, it } from "vitest";
import { nextPaper, nextPetStep, repairOrder, TODAY_BLOCKS } from "./today";

describe("repairOrder", () => {
  it("keeps a saved order that names every block once", () => {
    expect(repairOrder(["next", "week", "shopping", "settle", "budget"])).toEqual(["next", "week", "shopping", "settle", "budget"]);
  });

  it("falls back to the default order for missing, broken or incomplete saved orders", () => {
    const defaultOrder = ["week", "budget", "settle", "shopping", "next"];

    expect(TODAY_BLOCKS).toEqual(defaultOrder);
    expect(repairOrder(null)).toEqual(defaultOrder);
    expect(repairOrder("week")).toEqual(defaultOrder);
    expect(repairOrder(["week", "budget"])).toEqual(defaultOrder);
    expect(repairOrder(["week", "budget", "settle", "shopping", "films"])).toEqual(defaultOrder);
    expect(repairOrder(["week", "week", "settle", "shopping", "next"])).toEqual(defaultOrder);
  });
});

describe("nextPetStep", () => {
  const step = { status: "pending", daysFromFlight: null, targetDate: null };

  it("picks the earliest open step, counting flight-offset steps from the flight day and undated ones last", () => {
    const steps = [
      { ...step, id: 1 },
      { ...step, id: 2, targetDate: "2026-12-20" },
      { ...step, id: 3, daysFromFlight: -10 },
    ];

    expect(nextPetStep(steps, "2026-12-30")?.id).toBe(2);
    expect(nextPetStep(steps, "2026-12-29")?.id).toBe(3);
  });

  it("skips completed steps and breaks a date tie by id", () => {
    const steps = [
      { ...step, id: 4, targetDate: "2026-12-01" },
      { ...step, id: 2, targetDate: "2026-12-01" },
      { ...step, id: 1, targetDate: "2026-11-01", status: "completed" },
    ];

    expect(nextPetStep(steps, "2026-12-30")?.id).toBe(2);
  });

  it("returns an undated open step when it is the only one, and nothing when all are done", () => {
    expect(nextPetStep([{ ...step, id: 7 }], "2026-12-30")?.id).toBe(7);
    expect(nextPetStep([{ ...step, id: 7, status: "completed" }], "2026-12-30")).toBeUndefined();
  });
});

describe("nextPaper", () => {
  const paper = { doneAt: null, appointmentOn: null, deadlineOn: null };

  it("picks the open row with the earliest appointment or deadline, undated last, ties by id", () => {
    const papers = [
      { ...paper, id: 1 },
      { ...paper, id: 5, deadlineOn: "2026-12-10" },
      { ...paper, id: 3, appointmentOn: "2026-12-20", deadlineOn: "2026-12-10" },
      { ...paper, id: 2, appointmentOn: "2026-12-01", doneAt: "2026-11-20T10:00:00Z" },
    ];

    expect(nextPaper(papers)?.id).toBe(3);
    expect(nextPaper([{ ...paper, id: 9 }, { ...paper, id: 4 }])?.id).toBe(4);
    expect(nextPaper([{ ...paper, id: 2, doneAt: "2026-11-20T10:00:00Z" }])).toBeUndefined();
  });
});
