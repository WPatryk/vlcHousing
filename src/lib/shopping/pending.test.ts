import { describe, expect, it } from "vitest";
import { applyPending, listedItems, type ListItem } from "./pending";

const milk: ListItem = { id: "milk", name: "Mleko", amount: "2 l", shop: "Mercadona", boughtAt: null };
const eggs: ListItem = { id: "eggs", name: "Jajka", amount: null, shop: null, boughtAt: "2026-11-24T09:00:00Z" };

describe("applyPending", () => {
  it("keeps the server list as it is when nothing waits to be sent", () => {
    expect(applyPending([milk, eggs], [])).toEqual([milk, eggs]);
  });

  it("shows an item added offline at the end, with empty details left blank", () => {
    expect(applyPending([milk], [{ type: "add", item: { id: "bread", name: " Chleb ", amount: "", shop: "  " } }])).toEqual([
      milk,
      { id: "bread", name: "Chleb", amount: null, shop: null, boughtAt: null },
    ]);
  });

  it("does not show an added item twice once the server already has it", () => {
    expect(applyPending([milk], [{ type: "add", item: { id: "milk", name: "Mleko", amount: "2 l", shop: "Mercadona" } }])).toEqual([milk]);
  });

  it("applies tick, untick, edit and delete in the order they were made", () => {
    expect(applyPending([milk, eggs], [
      { type: "tick", id: "milk", isBought: true, at: "2026-11-24T10:00:00Z" },
      { type: "tick", id: "eggs", isBought: false, at: "2026-11-24T10:01:00Z" },
      { type: "edit", item: { id: "eggs", name: "Jajka L", amount: "10", shop: "" } },
      { type: "delete", id: "milk" },
    ])).toEqual([{ id: "eggs", name: "Jajka L", amount: "10", shop: null, boughtAt: null }]);
  });

  it("ignores actions on an item someone else already deleted", () => {
    expect(applyPending([milk], [
      { type: "tick", id: "gone", isBought: true, at: "2026-11-24T10:00:00Z" },
      { type: "edit", item: { id: "gone", name: "Ser", amount: "", shop: "" } },
    ])).toEqual([milk]);
  });
});

describe("listedItems", () => {
  it("leaves out items bought before today, also when they come from the cached list", () => {
    const yesterdaysBread: ListItem = { id: "bread", name: "Chleb", amount: null, shop: null, boughtAt: "2026-11-23T18:00:00Z" };
    expect(listedItems([milk, eggs, yesterdaysBread], [], "2026-11-24")).toEqual([milk, eggs]);
  });
});
