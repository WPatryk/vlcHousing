// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { addShoppingItemAction } from "@/app/shopping_actions";
import { ALREADY_ON_LIST } from "@/lib/shopping/items";
import { enqueue, flushQueue } from "./ShoppingList";

vi.mock("@/app/shopping_actions", () => ({ addShoppingItemAction: vi.fn() }));

const queued = () => JSON.parse(localStorage.getItem("casita.shopping.queue") ?? "[]");

it("keeps a queued item when the server fails for an unknown reason, and drops it once the server refuses it for good", async () => {
  vi.mocked(addShoppingItemAction).mockResolvedValue({ success: false, error: "SQLITE_BUSY: database is locked" });
  enqueue({ type: "add", item: { id: "4b1f6c2e-8d3a-4e5f-9a1b-2c3d4e5f6a7b", name: "Mleko", amount: "", shop: "" } });
  await flushQueue();
  expect(queued()).toHaveLength(1);

  vi.mocked(addShoppingItemAction).mockResolvedValue({ success: false, error: ALREADY_ON_LIST });
  await flushQueue();
  expect(queued()).toEqual([]);
});
