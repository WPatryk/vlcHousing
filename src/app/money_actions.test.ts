import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-money-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "money.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("E2E_NOW", "2026-11-23T17:02:00Z");

let partner: "Patryk" | "Marlena" | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (partner ? { value: generateSignedSessionCookie(partner) } : undefined) }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let database: typeof import("@/db");
let actions: typeof import("./money_actions");
let coffeeId: number;
let otherId: number;
let foodGroupId: number;
let hiddenId: number;

const readRows = async (table: string) => (await database.client.execute(`SELECT * FROM ${table} ORDER BY id`)).rows.map((row) => ({ ...row }));
const categoryId = async (name: string) => Number((await database.client.execute({ sql: "SELECT id FROM money_categories WHERE name = ? ORDER BY parent_id IS NOT NULL DESC", args: [name] })).rows[0].id);

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  actions = await import("./money_actions");
  coffeeId = await categoryId("Kawa i herbata");
  otherId = await categoryId("Inne");
  foodGroupId = Number((await database.client.execute("SELECT id FROM money_categories WHERE name = 'Jedzenie'")).rows[0].id);
  hiddenId = await categoryId("Netflix");
  await database.client.execute({ sql: "UPDATE money_categories SET is_hidden = 1 WHERE id = ?", args: [hiddenId] });
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });
beforeEach(() => { partner = "Patryk"; });

const VALID = { amountCents: 1200, categoryId: 0, spentOn: "2026-11-23", note: "", paidBy: "joint" };

it("writes one change-log row per add, edit, delete and restore with who did it and what changed", async () => {
  partner = "Marlena";
  const added = await actions.addExpenseAction({ ...VALID, categoryId: otherId });
  expect(added.success).toBe(true);
  const [expense] = await readRows("money_expenses");
  const id = Number(expense.id);

  partner = "Patryk";
  await actions.editExpenseAction({ id, ...VALID, amountCents: 2100, categoryId: coffeeId });
  partner = "Marlena";
  await actions.deleteExpenseAction({ id });
  partner = "Patryk";
  await actions.restoreExpenseAction({ id });

  const AT = "2026-11-23T17:02:00.000Z";
  expect((await readRows("money_expense_changes")).map(({ id: _rowId, ...change }) => change)).toEqual([
    { expense_id: id, changed_by: "Marlena", changed_at: AT, action: "add", old_values: null,
      new_values: JSON.stringify({ amountCents: 1200, categoryId: otherId, spentOn: "2026-11-23", note: null, paidBy: "joint" }) },
    { expense_id: id, changed_by: "Patryk", changed_at: AT, action: "edit",
      old_values: JSON.stringify({ amountCents: 1200, categoryId: otherId }),
      new_values: JSON.stringify({ amountCents: 2100, categoryId: coffeeId }) },
    { expense_id: id, changed_by: "Marlena", changed_at: AT, action: "delete", old_values: null, new_values: null },
    { expense_id: id, changed_by: "Patryk", changed_at: AT, action: "restore", old_values: null, new_values: null },
  ]);
  expect(await readRows("money_expenses")).toEqual([expect.objectContaining({ amount_cents: 2100, category_id: coffeeId, entered_by: "Marlena", is_deleted: 0, deleted_at: null })]);
});

it.each([
  ["a zero amount", { amountCents: 0 }],
  ["an amount above the limit", { amountCents: 10_000_001 }],
  ["a category group", { categoryId: "group" }],
  ["a hidden subcategory", { categoryId: "hidden" }],
  ["a missing category", { categoryId: 9999 }],
  ["an impossible date", { spentOn: "2026-02-30" }],
  ["an unknown payer", { paidBy: "Both" }],
  ["a note that is too long", { note: "x".repeat(501) }],
])("refuses %s and writes nothing", async (_name, change) => {
  const ids: Record<string, number> = { group: foodGroupId, hidden: hiddenId };
  const before = [await readRows("money_expenses"), await readRows("money_expense_changes")];
  const categoryChange = "categoryId" in change ? { categoryId: ids[change.categoryId as string] ?? change.categoryId } : {};

  const result = await actions.addExpenseAction({ ...VALID, categoryId: coffeeId, ...change, ...categoryChange });

  expect(result.success).toBe(false);
  expect([await readRows("money_expenses"), await readRows("money_expense_changes")]).toEqual(before);
});

it("refuses changes without a login", async () => {
  partner = undefined;
  const before = await readRows("money_expense_changes");

  expect((await actions.addExpenseAction({ ...VALID, categoryId: coffeeId })).success).toBe(false);
  expect(await readRows("money_expense_changes")).toEqual(before);
});


it("copies the latest earlier plan into a new month once, and later plan edits change only their own month", async () => {
  const { copyPlanForwardIfNeeded } = await import("@/db/money_plan");
  const plannedIn = async (month: string) => (await database.client.execute({
    sql: "SELECT category_id, amount_cents FROM money_plan WHERE month = ? AND amount_cents > 0", args: [month],
  })).rows.map((row) => ({ ...row }));
  const COFFEE_PLAN = { category_id: coffeeId, amount_cents: 4_000 };

  expect((await actions.savePlanAction({ month: "2026-10", amounts: [{ categoryId: coffeeId, amountCents: 4_000 }] })).success).toBe(true);
  await copyPlanForwardIfNeeded("2026-11");
  expect(await plannedIn("2026-11")).toEqual([COFFEE_PLAN]);

  await actions.savePlanAction({ month: "2026-11", amounts: [{ categoryId: coffeeId, amountCents: 6_000 }] });
  await copyPlanForwardIfNeeded("2026-11");
  await actions.savePlanAction({ month: "2026-10", amounts: [{ categoryId: coffeeId, amountCents: 1_000 }] });
  await copyPlanForwardIfNeeded("2026-11");

  expect(await plannedIn("2026-10")).toEqual([{ ...COFFEE_PLAN, amount_cents: 1_000 }]);
  expect(await plannedIn("2026-11")).toEqual([{ ...COFFEE_PLAN, amount_cents: 6_000 }]);
});

it("adds a subcategory at the end of its group; once hidden it takes no new expenses but its past ones still count", async () => {
  const { monthBudget } = await import("@/lib/money/month_budget");
  const subcategoriesOfFood = async () => (await database.client.execute({
    sql: "SELECT id, name FROM money_categories WHERE parent_id = ? ORDER BY sort_order", args: [foodGroupId],
  })).rows.map((row) => ({ id: Number(row.id), name: row.name }));

  expect((await actions.addCategoryAction({ parentId: foodGroupId, name: "  Lody " })).success).toBe(true);
  const iceCream = (await subcategoriesOfFood()).at(-1)!;
  expect(iceCream.name).toBe("Lody");
  await actions.addExpenseAction({ ...VALID, categoryId: iceCream.id, amountCents: 900, spentOn: "2026-11-20" });
  expect((await actions.setCategoryHiddenAction({ id: iceCream.id, isHidden: true })).success).toBe(true);

  expect((await actions.addExpenseAction({ ...VALID, categoryId: iceCream.id })).success).toBe(false);
  const categories = await database.db.query.moneyCategories.findMany();
  const expenses = await database.db.query.moneyExpenses.findMany();
  const november = monthBudget({ month: "2026-11", today: "2026-11-23", categories, plan: [], expenses });
  const food = november.groups.find((group) => group.id === foodGroupId)!;
  expect(food.subcategories.find((sub) => sub.id === iceCream.id)?.spentCents).toBe(900);
});

it.each([
  ["an empty name", () => actions.addCategoryAction({ parentId: foodGroupId, name: "   " })],
  ["a name longer than 40 characters", () => actions.addCategoryAction({ parentId: foodGroupId, name: "x".repeat(41) })],
  ["a name already in the group", () => actions.addCategoryAction({ parentId: foodGroupId, name: "kawa i HERBATA" })],
  ["a subcategory as the group", () => actions.addCategoryAction({ parentId: coffeeId, name: "Espresso" })],
  ["renaming to another subcategory's name in the group", () => actions.renameCategoryAction({ id: coffeeId, name: "Piekarnia" })],
  ["renaming to an empty name", () => actions.renameCategoryAction({ id: coffeeId, name: " " })],
])("refuses %s and changes no category", async (_name, change) => {
  const before = await readRows("money_categories");

  expect((await change()).success).toBe(false);
  expect(await readRows("money_categories")).toEqual(before);
});
