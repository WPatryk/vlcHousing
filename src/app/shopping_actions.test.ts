import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { ALREADY_ON_LIST } from "@/lib/shopping/items";
import { thingRequestId } from "@/lib/shopping/things";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-shopping-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "shopping.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");

let partner: "Patryk" | "Marlena" | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (partner ? { value: generateSignedSessionCookie(partner) } : undefined) }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let database: typeof import("@/db");
let actions: typeof import("./shopping_actions");

const readItems = async () => (await database.client.execute("SELECT * FROM shopping_items ORDER BY created_at, name")).rows.map((row) => ({ ...row }));
const listedNames = async () => {
  const result = await actions.listShoppingAction();
  if (!result.success) throw new Error(result.error);
  return result.data.items.map((item) => `${item.name}${item.boughtAt ? " ✓" : ""}`);
};

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  actions = await import("./shopping_actions");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });
beforeEach(async () => {
  partner = "Patryk";
  vi.stubEnv("E2E_NOW", "2026-11-24T10:00:00Z");
  await database.client.execute("DELETE FROM shopping_items");
  await database.client.execute("DELETE FROM shopping_things");
});

it("adds an item once when the same id is sent again, and keeps who added it", async () => {
  const item = { id: randomUUID(), name: "Mleko", amount: "2 l", shop: "Mercadona" };
  partner = "Marlena";
  expect(await actions.addShoppingItemAction(item)).toMatchObject({ success: true });
  expect(await actions.addShoppingItemAction(item)).toMatchObject({ success: true });

  expect(await readItems()).toEqual([expect.objectContaining({
    id: item.id, name: "Mleko", amount: "2 l", shop: "Mercadona", created_by: "Marlena", bought_at: null, bought_by: null,
  })]);
});

it("refuses a name that is already open, whatever its case, but allows it again once bought", async () => {
  const id = randomUUID();
  await actions.addShoppingItemAction({ id, name: "Mleko", amount: "", shop: "" });

  expect(await actions.addShoppingItemAction({ id: randomUUID(), name: " mLEKO ", amount: "", shop: "" })).toEqual({ success: false, error: ALREADY_ON_LIST });
  await actions.tickShoppingItemAction({ id, isBought: true });
  expect(await actions.addShoppingItemAction({ id: randomUUID(), name: "mleko", amount: "", shop: "" })).toMatchObject({ success: true });
  expect(await listedNames()).toEqual(["Mleko ✓", "mleko"]);
});

it("keeps a ticked item in Kupione dziś until midnight in Valencia, and in the database after that", async () => {
  const id = randomUUID();
  await actions.addShoppingItemAction({ id, name: "Jajka", amount: "", shop: "" });
  partner = "Marlena";
  await actions.tickShoppingItemAction({ id, isBought: true });
  expect(await readItems()).toEqual([expect.objectContaining({ bought_at: "2026-11-24T10:00:00.000Z", bought_by: "Marlena" })]);

  vi.stubEnv("E2E_NOW", "2026-11-24T22:59:00Z");
  expect(await listedNames()).toEqual(["Jajka ✓"]);
  vi.stubEnv("E2E_NOW", "2026-11-24T23:00:00Z");
  expect(await listedNames()).toEqual([]);
  expect(await readItems()).toHaveLength(1);
});

it("unticks an item back to Do kupienia and forgets who bought it", async () => {
  const id = randomUUID();
  await actions.addShoppingItemAction({ id, name: "Chleb", amount: "", shop: "" });
  await actions.tickShoppingItemAction({ id, isBought: true });
  await actions.tickShoppingItemAction({ id, isBought: false });

  expect(await readItems()).toEqual([expect.objectContaining({ bought_at: null, bought_by: null })]);
});

it("edits name, amount and shop, refusing a name another open item has", async () => {
  const id = randomUUID();
  await actions.addShoppingItemAction({ id, name: "Kawa", amount: "", shop: "" });
  await actions.addShoppingItemAction({ id: randomUUID(), name: "Herbata", amount: "", shop: "" });

  expect(await actions.editShoppingItemAction({ id, name: "herbata", amount: "", shop: "" })).toEqual({ success: false, error: ALREADY_ON_LIST });
  expect(await actions.editShoppingItemAction({ id, name: "kawa", amount: "500 g", shop: "Lidl" })).toMatchObject({ success: true });
  expect(await readItems()).toEqual(expect.arrayContaining([expect.objectContaining({ id, name: "kawa", amount: "500 g", shop: "Lidl" })]));
});

it("lets a bought item be edited while an open item has the same name", async () => {
  const id = randomUUID();
  await actions.addShoppingItemAction({ id, name: "Mleko", amount: "", shop: "" });
  await actions.tickShoppingItemAction({ id, isBought: true });
  await actions.addShoppingItemAction({ id: randomUUID(), name: "mleko", amount: "", shop: "" });

  expect(await actions.editShoppingItemAction({ id, name: "Mleko", amount: "2 l", shop: "" })).toMatchObject({ success: true });
  expect(await readItems()).toEqual(expect.arrayContaining([expect.objectContaining({ id, amount: "2 l" })]));
});

it("ignores an untick of an item bought before today", async () => {
  const id = randomUUID();
  await actions.addShoppingItemAction({ id, name: "Ryż", amount: "", shop: "" });
  await actions.tickShoppingItemAction({ id, isBought: true });
  vi.stubEnv("E2E_NOW", "2026-11-25T10:00:00Z");

  expect(await actions.tickShoppingItemAction({ id, isBought: false })).toMatchObject({ success: true });
  expect(await readItems()).toEqual([expect.objectContaining({ bought_at: "2026-11-24T10:00:00.000Z", bought_by: "Patryk" })]);
});

it("deletes an item for good, and a later tick or edit of it changes nothing", async () => {
  const id = randomUUID();
  await actions.addShoppingItemAction({ id, name: "Banany", amount: "", shop: "" });
  await actions.deleteShoppingItemAction({ id });

  expect(await actions.tickShoppingItemAction({ id, isBought: true })).toMatchObject({ success: true });
  expect(await actions.editShoppingItemAction({ id, name: "Banany", amount: "", shop: "" })).toMatchObject({ success: true });
  expect(await readItems()).toEqual([]);
});

it("changes nothing when a queued action is sent a second time later", async () => {
  const item = { id: randomUUID(), name: "Mleko", amount: "", shop: "" };
  const sends = [
    () => actions.addShoppingItemAction(item),
    () => actions.tickShoppingItemAction({ id: item.id, isBought: true }),
    () => actions.tickShoppingItemAction({ id: item.id, isBought: false }),
    () => actions.editShoppingItemAction({ ...item, name: "Mleko owsiane" }),
    () => actions.deleteShoppingItemAction({ id: item.id }),
  ];
  for (const [index, send] of sends.entries()) {
    expect(await send()).toMatchObject({ success: true });
    const afterFirstSend = await readItems();
    vi.stubEnv("E2E_NOW", `2026-11-24T1${index}:30:00Z`);
    expect(await send()).toMatchObject({ success: true });
    expect(await readItems()).toEqual(afterFirstSend);
  }
});

it("suggests every shop used before, even on items no longer shown", async () => {
  const id = randomUUID();
  await actions.addShoppingItemAction({ id, name: "Ser", amount: "", shop: "Mercado Central" });
  await actions.addShoppingItemAction({ id: randomUUID(), name: "Woda", amount: "", shop: "Consum" });
  await actions.tickShoppingItemAction({ id, isBought: true });
  vi.stubEnv("E2E_NOW", "2026-11-26T10:00:00Z");

  const result = await actions.listShoppingAction();
  expect(result).toMatchObject({ success: true, data: { shops: ["Consum", "Mercado Central"] } });
});

it("refuses to read or change the list without a login", async () => {
  partner = undefined;
  expect(await actions.listShoppingAction()).toMatchObject({ success: false });
  expect(await actions.addShoppingItemAction({ id: randomUUID(), name: "Mleko", amount: "", shop: "" })).toMatchObject({ success: false });
  expect(await readItems()).toEqual([]);
});

const LAMP = { name: "Lampa do salonu", priceCents: 4_999, link: "https://www.ikea.com/es/lampa", priority: "medium", note: "" };
const readThings = async () => (await database.client.execute("SELECT name, price_cents, link, priority, note, bought_expense_id FROM shopping_things ORDER BY name")).rows.map((row) => ({ ...row }));
const listedThings = async () => {
  const result = await actions.listShoppingAction();
  if (!result.success) throw new Error(result.error);
  return result.data.things.map((thing) => thing.name);
};
const addExpense = async () => Number((await database.client.execute(`INSERT INTO money_expenses (amount_cents, category_id, spent_on, paid_by, entered_by, created_at, updated_at)
  VALUES (4999, (SELECT id FROM money_categories WHERE parent_id IS NOT NULL LIMIT 1), '2026-11-24', 'joint', 'Patryk', '2026-11-24T10:00:00Z', '2026-11-24T10:00:00Z') RETURNING id`)).rows[0].id);

it("lists things to buy by priority, then by when they were added", async () => {
  await actions.addThingAction({ ...LAMP, name: "Dywan", priority: "low" });
  vi.stubEnv("E2E_NOW", "2026-11-24T11:00:00Z");
  await actions.addThingAction({ ...LAMP, name: "Biurko", priority: "high" });
  await actions.addThingAction({ ...LAMP, name: "Krzesło", priority: "medium" });
  vi.stubEnv("E2E_NOW", "2026-11-24T09:00:00Z");
  await actions.addThingAction({ ...LAMP, name: "Szafka", priority: "medium" });

  expect(await listedThings()).toEqual(["Biurko", "Szafka", "Krzesło", "Dywan"]);
});

it("edits a thing and deletes it for good", async () => {
  await actions.addThingAction(LAMP);
  const [{ id }] = (await database.client.execute("SELECT id FROM shopping_things")).rows;

  expect(await actions.editThingAction({ id, name: "Lampa stojąca", priceCents: 6_500, link: "", priority: "high", note: "biała" })).toMatchObject({ success: true });
  expect(await readThings()).toEqual([{ name: "Lampa stojąca", price_cents: 6_500, link: null, priority: "high", note: "biała", bought_expense_id: null }]);
  await actions.deleteThingAction({ id });
  expect(await readThings()).toEqual([]);
});

it.each(["javascript:alert(1)", "ftp://example.com/plik", "www.ikea.com/es", "data:text/html,hello"])("refuses the link %s", async (link) => {
  expect(await actions.addThingAction({ ...LAMP, link })).toMatchObject({ success: false });
  expect(await readThings()).toEqual([]);
});

it("marks a thing bought with the saved expense, once, and refuses an expense that does not exist", async () => {
  await actions.addThingAction(LAMP);
  const [{ id }] = (await database.client.execute("SELECT id FROM shopping_things")).rows;
  const expenseId = await addExpense();

  expect(await actions.buyThingAction({ id, expenseId: expenseId + 1 })).toMatchObject({ success: false });
  expect(await actions.buyThingAction({ id, expenseId })).toMatchObject({ success: true });
  expect(await actions.buyThingAction({ id, expenseId: await addExpense() })).toMatchObject({ success: true });
  expect(await readThings()).toEqual([expect.objectContaining({ bought_expense_id: expenseId })]);
});

it("makes one expense when both partners buy the same thing", async () => {
  await actions.addThingAction(LAMP);
  const id = Number((await database.client.execute("SELECT id FROM shopping_things")).rows[0].id);
  const { addExpenseAction } = await import("./money_actions");
  const categoryId = Number((await database.client.execute("SELECT id FROM money_categories WHERE parent_id IS NOT NULL LIMIT 1")).rows[0].id);
  const expense = { amountCents: LAMP.priceCents, categoryId, spentOn: "2026-11-24", note: LAMP.name, paidBy: "joint", clientRequestId: thingRequestId(id) };
  const expenseCount = async () => Number((await database.client.execute("SELECT count(*) AS count FROM money_expenses")).rows[0].count);
  const before = await expenseCount();

  for (const buyer of ["Patryk", "Marlena"] as const) {
    partner = buyer;
    const saved = await addExpenseAction(expense);
    if (!saved.success) throw new Error(saved.error);
    expect(await actions.buyThingAction({ id, expenseId: saved.data })).toMatchObject({ success: true });
  }
  expect(await expenseCount()).toBe(before + 1);
});

it("refuses to change things to buy without a login", async () => {
  partner = undefined;
  expect(await actions.addThingAction(LAMP)).toMatchObject({ success: false });
  expect(await readThings()).toEqual([]);
});
