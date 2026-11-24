import { describe, expect, it } from "vitest";
import { fillTemplate } from "./trip_format";

describe("trip display formats", () => {
  it("fills every placeholder, including repeats", () => {
    expect(fillTemplate("{a} → {b} ({a})", { a: "x", b: 2 })).toBe("x → 2 (x)");
  });

  it("keeps typed text with $ signs as written", () => {
    expect(fillTemplate("Open: {title}", { title: "Rent $& $1" })).toBe("Open: Rent $& $1");
  });
});
