import { describe, expect, it } from "vitest";
import { isBoughtToday, isOpenDuplicate, todaysShopsNote, usualItems } from "./items";

describe("isBoughtToday", () => {
  it.each([
    ["ticked late in the Valencia evening", "2026-11-24T22:59:00Z", true],
    ["ticked just after midnight in Valencia", "2026-11-23T23:00:00Z", true],
    ["ticked before midnight in Valencia, still the same UTC day", "2026-11-23T22:59:00Z", false],
    ["ticked yesterday", "2026-11-23T12:00:00Z", false],
  ])("treats an item %s against 24 November", (_case, boughtAt, expected) => {
    expect(isBoughtToday({ boughtAt }, "2026-11-24")).toBe(expected);
  });

  it("never treats an open item as bought", () => {
    expect(isBoughtToday({ boughtAt: null }, "2026-11-24")).toBe(false);
  });

  it("uses summer time in July", () => {
    expect(isBoughtToday({ boughtAt: "2026-07-14T22:30:00Z" }, "2026-07-15")).toBe(true);
  });
});

describe("isOpenDuplicate", () => {
  const items = [
    { id: "a", name: "Mleko owsiane", boughtAt: null },
    { id: "b", name: "Jajka", boughtAt: "2026-11-24T10:00:00Z" },
    { id: "c", name: "Żółty ser", boughtAt: null },
  ];

  it.each(["mleko OWSIANE", "  Mleko owsiane ", "ŻÓŁTY SER"])("finds %s already open", (name) => {
    expect(isOpenDuplicate(items, name)).toBe(true);
  });

  it("allows a name that was only bought", () => {
    expect(isOpenDuplicate(items, "jajka")).toBe(false);
  });

  it("lets an item keep its own name when it is edited", () => {
    expect(isOpenDuplicate(items, "mleko owsiane", "a")).toBe(false);
  });
});

describe("usualItems", () => {
  const bought = (name: string, boughtAt: string, times = 1) => Array.from({ length: times }, () => ({ name, boughtAt }));

  it("lists a name bought 3 times but not one bought twice", () => {
    expect(usualItems([...bought("Jajka", "2026-11-20T10:00:00Z", 3), ...bought("Kawa", "2026-11-20T10:00:00Z", 2)], "2026-11-24")).toEqual(["Jajka"]);
  });

  it("counts a purchase from the 90th day back in Valencia but not the 91st", () => {
    const items = [...bought("Jajka", "2026-11-20T10:00:00Z", 2), ...bought("Chleb", "2026-11-20T10:00:00Z", 2),
      { name: "Jajka", boughtAt: "2026-08-26T22:30:00Z" }, { name: "Chleb", boughtAt: "2026-08-26T21:30:00Z" }];
    expect(usualItems(items, "2026-11-24")).toEqual(["Jajka"]);
  });

  it("ignores items that are still open", () => {
    expect(usualItems([...bought("Jajka", "2026-11-20T10:00:00Z", 2), { name: "Jajka", boughtAt: null }], "2026-11-24")).toEqual([]);
  });

  it("joins upper and lower case and spaces under the most recent spelling", () => {
    const items = [{ name: "mleko", boughtAt: "2026-11-01T10:00:00Z" }, { name: " MLEKO ", boughtAt: "2026-11-22T10:00:00Z" }, { name: "Mleko", boughtAt: "2026-11-10T10:00:00Z" }];
    expect(usualItems(items, "2026-11-24")).toEqual(["MLEKO"]);
  });

  it("keeps the 12 most bought names, most bought first", () => {
    const items = Array.from({ length: 13 }, (_, index) => bought(`Produkt ${index}`, "2026-11-20T10:00:00Z", 3 + index)).flat();
    expect(usualItems(items, "2026-11-24")).toEqual(Array.from({ length: 12 }, (_, index) => `Produkt ${12 - index}`));
  });
});

describe("todaysShopsNote", () => {
  const item = (shop: string | null, boughtAt: string | null = "2026-11-24T10:00:00Z") => ({ shop, boughtAt });

  it("joins each shop bought from today once, in list order", () => {
    expect(todaysShopsNote([item("Mercadona"), item("Lidl"), item("Mercadona")], "2026-11-24")).toBe("Mercadona, Lidl");
  });

  it("leaves out items without a shop, still open or bought on another day", () => {
    expect(todaysShopsNote([item(null), item("Lidl", null), item("Consum", "2026-11-23T10:00:00Z"), item("Mercadona")], "2026-11-24")).toBe("Mercadona");
  });

  it("is empty when no item bought today has a shop", () => {
    expect(todaysShopsNote([item(null)], "2026-11-24")).toBe("");
  });
});
