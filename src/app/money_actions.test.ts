import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import React from "react";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { EXPENSE_ALREADY_SAVED, EXPENSE_CHANGED, IMPORTED_MONTH } from "@/lib/money/expense_rules";
import { RECEIPT_NOTHING_TO_SAVE } from "@/lib/money/receipt";
import { INCOME_SETUP_MISSING, RATE_ONLY_FOR_EUR, TAX_FORM_CHANGE_NOT_JANUARY, ZUS_TOTAL_BELOW_HEALTH } from "@/lib/money/income";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-money-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "money.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("E2E_NOW", "2026-11-23T17:02:00Z");
vi.stubEnv("E2E_NBP_RATE", "4.3");

let partner: "Patryk" | "Marlena" | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (partner ? { value: generateSignedSessionCookie(partner) } : undefined) }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/components/CommandCenterApp", () => ({ CommandCenterApp: () => null }));
vi.stubGlobal("React", React);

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
  await actions.editExpenseAction({ id, ...VALID, amountCents: 2100, categoryId: coffeeId, updatedAt: expense.updated_at });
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
    { expense_id: id, changed_by: "Marlena", changed_at: AT, action: "delete", old_values: JSON.stringify({ isDeleted: false }), new_values: JSON.stringify({ isDeleted: true }) },
    { expense_id: id, changed_by: "Patryk", changed_at: AT, action: "restore", old_values: JSON.stringify({ isDeleted: true }), new_values: JSON.stringify({ isDeleted: false }) },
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
  ["a date after the end of next month", { spentOn: "2027-01-01" }],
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

it("refuses an edit when someone changed the expense after the sheet loaded it", async () => {
  await actions.addExpenseAction({ ...VALID, categoryId: coffeeId });
  const expense = (await readRows("money_expenses")).at(-1)!;
  const before = [await readRows("money_expenses"), await readRows("money_expense_changes")];

  const result = await actions.editExpenseAction({ id: Number(expense.id), ...VALID, categoryId: coffeeId, amountCents: 999, updatedAt: "2026-11-23T08:00:00.000Z" });

  expect(result).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect([await readRows("money_expenses"), await readRows("money_expense_changes")]).toEqual(before);
});

it("treats a repeated add with the same request id as saved and writes it once", async () => {
  const before = [(await readRows("money_expenses")).length, (await readRows("money_expense_changes")).length];
  const add = { ...VALID, categoryId: coffeeId, clientRequestId: "8f14e45f-ceea-467a-9f3e-2b9b1c4d5e6f" };

  const [first, retried] = [await actions.addExpenseAction(add), await actions.addExpenseAction(add)];
  expect([first.success, retried.success]).toEqual([true, true]);
  expect(retried).toEqual(first);
  expect(first).toEqual({ success: true, data: expect.any(Number) });
  expect([(await readRows("money_expenses")).length, (await readRows("money_expense_changes")).length]).toEqual([before[0] + 1, before[1] + 1]);
});

it("refuses a retried expense whose details changed", async () => {
  const add = { ...VALID, categoryId: coffeeId, clientRequestId: "3c9e2a7b-6d4f-4b1a-8e5c-0f1a2b3c4d5e" };
  expect((await actions.addExpenseAction(add)).success).toBe(true);
  const before = await readRows("money_expenses");

  expect((await actions.addExpenseAction({ ...add, amountCents: add.amountCents + 100 })).success).toBe(false);
  expect(await readRows("money_expenses")).toEqual(before);
});

it("refuses an expense or a bill start inside the imported Excel months", async () => {
  await database.client.execute({ sql: "INSERT INTO money_history (month, category_id, amount_cents) VALUES ('2025-03', ?, 5000)", args: [coffeeId] });
  const before = [await readRows("money_expenses"), await readRows("money_bills")];

  expect(await actions.addExpenseAction({ ...VALID, categoryId: coffeeId, spentOn: "2025-03-10" })).toEqual({ success: false, error: IMPORTED_MONTH });
  expect((await actions.addBillAction({ name: "Woda", categoryId: coffeeId, paidBy: "joint", frequency: "monthly", dayOfMonth: 5, month: null, amountCents: 3000, startsOn: "2025-03-01", endsOn: null })).success).toBe(false);
  expect([await readRows("money_expenses"), await readRows("money_bills")]).toEqual(before);
  await database.client.execute("DELETE FROM money_history");
});

it("refuses changes without a login", async () => {
  partner = undefined;
  const before = await readRows("money_expense_changes");

  expect((await actions.addExpenseAction({ ...VALID, categoryId: coffeeId })).success).toBe(false);
  expect(await readRows("money_expense_changes")).toEqual(before);
});

it("keeps a deleted payback as a row and brings it back on restore, entered by the signed-in partner", async () => {
  partner = "Marlena";
  const payback = { paidOn: "2026-11-23", paidBy: "Marlena", amountCents: 900_000, currency: "PLN", note: " BLIK ", clientRequestId: "0b6f4c1e-2f6a-4c3e-9d1a-7e8f9a0b1c2d" };
  expect([(await actions.addPaybackAction(payback)).success, (await actions.addPaybackAction(payback)).success]).toEqual([true, true]);
  const [row] = await readRows("money_paybacks");
  const id = Number(row.id);
  expect(row).toEqual(expect.objectContaining({ paid_on: "2026-11-23", paid_by: "Marlena", amount_cents: 900_000, currency: "PLN", note: "BLIK", entered_by: "Marlena", is_deleted: 0 }));

  partner = "Patryk";
  await actions.deletePaybackAction({ id });
  expect(await readRows("money_paybacks")).toEqual([expect.objectContaining({ id, is_deleted: 1, deleted_at: "2026-11-23T17:02:00.000Z" })]);

  await actions.restorePaybackAction({ id });
  expect(await readRows("money_paybacks")).toEqual([expect.objectContaining({ id, is_deleted: 0, deleted_at: null })]);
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

it("copies the plan into the month Money shows, and only when Money is shown", async () => {
  const { default: HomePage } = await import("./page");
  const planRowsIn = async (month: string) => Number((await database.client.execute({ sql: "SELECT count(*) AS count FROM money_plan WHERE month = ?", args: [month] })).rows[0].count);

  await HomePage({ searchParams: Promise.resolve({ month: "2026-12" }) });
  expect(await planRowsIn("2026-12")).toBe(0);
  await HomePage({ searchParams: Promise.resolve({ tab: "money", month: "2026-12" }) });
  expect(await planRowsIn("2026-12")).toBeGreaterThan(0);
});

it("still opens a month whose only expense was deleted, so it can be restored", async () => {
  const { default: HomePage } = await import("./page");
  await actions.addExpenseAction({ ...VALID, categoryId: coffeeId, spentOn: "2026-08-10" });
  const expense = (await readRows("money_expenses")).at(-1)!;
  await actions.deleteExpenseAction({ id: Number(expense.id) });

  const page = await HomePage({ searchParams: Promise.resolve({ tab: "money", month: "2026-08" }) });

  expect(page.props.money.month).toBe("2026-08");
});

it("refuses a retried payback whose details changed, but keeps the same retry a success", async () => {
  partner = "Patryk";
  const payback = { paidOn: "2026-11-20", paidBy: "Patryk", amountCents: 5_000, currency: "EUR", note: "", clientRequestId: "5d1c7f3a-8b2e-4f6d-9a0c-1e2f3a4b5c6d" };
  expect((await actions.addPaybackAction(payback)).success).toBe(true);
  const before = await readRows("money_paybacks");

  expect((await actions.addPaybackAction(payback)).success).toBe(true);
  expect((await actions.addPaybackAction({ ...payback, amountCents: 6_000 })).success).toBe(false);
  expect(await readRows("money_paybacks")).toEqual(before);
});

it("opens Rozliczenie on a month whose only entry is a deleted payback, before any budget month", async () => {
  partner = "Patryk";
  await actions.addPaybackAction({ paidOn: "2026-03-02", paidBy: "Patryk", amountCents: 1_000, currency: "EUR", note: "Marzec" });
  const id = Number((await readRows("money_paybacks")).at(-1)!.id);
  await actions.deletePaybackAction({ id });
  const { default: HomePage } = await import("./page");

  const page = await HomePage({ searchParams: Promise.resolve({ tab: "money", month: "2026-03" }) });

  expect(page.props.money.month).not.toBe("2026-03");
  expect(page.props.settle).toEqual(expect.objectContaining({ month: "2026-03", next: "2026-04" }));
  expect(page.props.settle.previous).toBeUndefined();
});

const settleChanges = async (kind: string, rowId: number) =>
  (await readRows("money_settle_changes")).filter((change) => change.kind === kind && change.row_id === rowId).map(({ id: _id, kind: _kind, row_id: _rowId, ...change }) => change);

it("edits a payback and keeps who added, changed, deleted and restored it, with only the changed fields", async () => {
  partner = "Marlena";
  await actions.addPaybackAction({ paidOn: "2026-11-21", paidBy: "Marlena", amountCents: 160_000, currency: "PLN", note: "BLIK" });
  const payback = (await readRows("money_paybacks")).at(-1)!;
  const id = Number(payback.id);
  const values = { id, paidOn: "2026-11-21", paidBy: "Marlena", amountCents: 160_000, currency: "PLN", note: "BLIK" };

  partner = "Patryk";
  expect((await actions.editPaybackAction({ ...values, updatedAt: payback.updated_at })).success).toBe(true);
  const unchanged = await readRows("money_paybacks");
  const edited = await actions.editPaybackAction({ ...values, amountCents: 170_000, note: "BLIK 2", updatedAt: payback.updated_at });
  await actions.deletePaybackAction({ id });
  partner = "Marlena";
  await actions.restorePaybackAction({ id });

  expect(edited.success).toBe(true);
  expect(unchanged.find((row) => row.id === id)).toEqual(payback);
  expect((await readRows("money_paybacks")).find((row) => row.id === id)).toEqual(expect.objectContaining({ amount_cents: 170_000, note: "BLIK 2", is_deleted: 0 }));
  const AT = "2026-11-23T17:02:00.000Z";
  expect(await settleChanges("payback", id)).toEqual([
    { changed_by: "Marlena", changed_at: AT, action: "add", old_values: null,
      new_values: JSON.stringify({ paidOn: "2026-11-21", paidBy: "Marlena", amountCents: 160_000, currency: "PLN", note: "BLIK" }) },
    { changed_by: "Patryk", changed_at: AT, action: "edit", old_values: JSON.stringify({ amountCents: 160_000, note: "BLIK", amountCurrency: "PLN" }), new_values: JSON.stringify({ amountCents: 170_000, note: "BLIK 2", amountCurrency: "PLN" }) },
    { changed_by: "Patryk", changed_at: AT, action: "delete", old_values: JSON.stringify({ isDeleted: false }), new_values: JSON.stringify({ isDeleted: true }) },
    { changed_by: "Marlena", changed_at: AT, action: "restore", old_values: JSON.stringify({ isDeleted: true }), new_values: JSON.stringify({ isDeleted: false }) },
  ]);
});

it("refuses a payback edit when the payback changed after the sheet loaded it", async () => {
  await actions.addPaybackAction({ paidOn: "2026-11-21", paidBy: "Patryk", amountCents: 2_000, currency: "EUR", note: "" });
  const id = Number((await readRows("money_paybacks")).at(-1)!.id);
  const before = [await readRows("money_paybacks"), await readRows("money_settle_changes")];

  const result = await actions.editPaybackAction({ id, paidOn: "2026-11-21", paidBy: "Patryk", amountCents: 3_000, currency: "EUR", note: "", updatedAt: "2026-11-23T08:00:00.000Z" });

  expect(result).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect([await readRows("money_paybacks"), await readRows("money_settle_changes")]).toEqual(before);
});

const jointChanges = async (rowId: number) =>
  (await readRows("money_joint_debt_changes")).filter((change) => change.row_id === rowId).map(({ id: _id, row_id: _rowId, ...change }) => change);

it("adds, edits, deletes and restores a joint-account purchase and keeps who did it, with only the changed fields", async () => {
  partner = "Patryk";
  const purchase = { kind: "purchase", paidOn: "2026-11-22", person: "Marlena", amountCents: 1_977, note: "Alcampo", clientRequestId: "0b6f6c1e-2a7d-4c3b-9e1f-5a6b7c8d9e0f" };
  expect((await actions.addJointDebtAction(purchase)).success).toBe(true);
  const row = (await readRows("money_joint_debts")).at(-1)!;
  const id = Number(row.id);
  const values = { id, paidOn: "2026-11-22", person: "Marlena", amountCents: 1_977, note: "Alcampo" };

  partner = "Marlena";
  expect((await actions.editJointDebtAction({ ...values, updatedAt: row.updated_at })).success).toBe(true);
  const unchanged = await readRows("money_joint_debts");
  expect((await actions.editJointDebtAction({ ...values, amountCents: 2_077, note: "Alcampo, prezenty", updatedAt: row.updated_at })).success).toBe(true);
  await actions.deleteJointDebtAction({ id });
  partner = "Patryk";
  await actions.restoreJointDebtAction({ id });

  expect(unchanged.find((saved) => saved.id === id)).toEqual(row);
  expect((await readRows("money_joint_debts")).find((saved) => saved.id === id))
    .toEqual(expect.objectContaining({ kind: "purchase", person: "Marlena", amount_cents: 2_077, note: "Alcampo, prezenty", entered_by: "Patryk", is_deleted: 0 }));
  const AT = "2026-11-23T17:02:00.000Z";
  expect(await jointChanges(id)).toEqual([
    { changed_by: "Patryk", changed_at: AT, action: "add", old_values: null,
      new_values: JSON.stringify({ kind: "purchase", paidOn: "2026-11-22", person: "Marlena", amountCents: 1_977, note: "Alcampo" }) },
    { changed_by: "Marlena", changed_at: AT, action: "edit", old_values: JSON.stringify({ amountCents: 1_977, note: "Alcampo" }), new_values: JSON.stringify({ amountCents: 2_077, note: "Alcampo, prezenty" }) },
    { changed_by: "Marlena", changed_at: AT, action: "delete", old_values: JSON.stringify({ isDeleted: false }), new_values: JSON.stringify({ isDeleted: true }) },
    { changed_by: "Patryk", changed_at: AT, action: "restore", old_values: JSON.stringify({ isDeleted: true }), new_values: JSON.stringify({ isDeleted: false }) },
  ]);
});

it("adds nothing when a joint-account entry is retried with the same request id, and refuses other details under it", async () => {
  const repayment = { kind: "repayment", paidOn: "2026-11-23", person: "Marlena", amountCents: 1_977, note: "", clientRequestId: "7e8f9a0b-1c2d-4e3f-8a4b-5c6d7e8f9a0b" };
  expect((await actions.addJointDebtAction(repayment)).success).toBe(true);
  const before = [await readRows("money_joint_debts"), await readRows("money_joint_debt_changes")];

  expect((await actions.addJointDebtAction(repayment)).success).toBe(true);
  expect((await actions.addJointDebtAction({ ...repayment, kind: "purchase" })).success).toBe(false);
  expect((await actions.addJointDebtAction({ ...repayment, amountCents: 2_000 })).success).toBe(false);
  expect([await readRows("money_joint_debts"), await readRows("money_joint_debt_changes")]).toEqual(before);
});

it("refuses a joint-account entry edit when the entry changed after the sheet loaded it", async () => {
  await actions.addJointDebtAction({ kind: "purchase", paidOn: "2026-11-21", person: "Patryk", amountCents: 500, note: "" });
  const id = Number((await readRows("money_joint_debts")).at(-1)!.id);
  const before = [await readRows("money_joint_debts"), await readRows("money_joint_debt_changes")];

  const result = await actions.editJointDebtAction({ id, paidOn: "2026-11-21", person: "Patryk", amountCents: 600, note: "", updatedAt: "2026-11-23T08:00:00.000Z" });

  expect(result).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect([await readRows("money_joint_debts"), await readRows("money_joint_debt_changes")]).toEqual(before);
});

it("reads an edit or delete of a payback, joint entry, expense, opening balance or bill the other partner deleted as changed, so the screen reloads", async () => {
  await actions.addPaybackAction({ paidOn: "2026-11-21", paidBy: "Patryk", amountCents: 2_000, currency: "EUR", note: "" });
  const payback = (await readRows("money_paybacks")).at(-1)!;
  await actions.addJointDebtAction({ kind: "purchase", paidOn: "2026-11-21", person: "Patryk", amountCents: 500, note: "" });
  const joint = (await readRows("money_joint_debts")).at(-1)!;
  const added = await actions.addExpenseAction({ ...VALID, categoryId: coffeeId });
  const expense = (await readRows("money_expenses")).at(-1)!;
  partner = "Marlena";
  await actions.deletePaybackAction({ id: Number(payback.id) });
  await actions.deleteJointDebtAction({ id: Number(joint.id) });
  await actions.deleteExpenseAction({ id: Number(expense.id) });
  partner = "Patryk";

  expect(added.success).toBe(true);
  expect(await actions.editPaybackAction({ id: Number(payback.id), paidOn: "2026-11-21", paidBy: "Patryk", amountCents: 3_000, currency: "EUR", note: "", updatedAt: payback.updated_at }))
    .toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.deletePaybackAction({ id: Number(payback.id) })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.editJointDebtAction({ id: Number(joint.id), paidOn: "2026-11-21", person: "Patryk", amountCents: 600, note: "", updatedAt: joint.updated_at }))
    .toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.deleteJointDebtAction({ id: Number(joint.id) })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.editExpenseAction({ ...VALID, categoryId: coffeeId, id: Number(expense.id), updatedAt: expense.updated_at })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.deleteExpenseAction({ id: Number(expense.id) })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.editOpeningBalanceAction({ id: 999, owedOn: "2026-11-15", owedBy: "Patryk", amountCents: 1, currency: "EUR", updatedAt: "2026-11-23T08:00:00.000Z" }))
    .toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.editBillAction({ id: 999, name: "Luz", categoryId: coffeeId, paidBy: "joint", frequency: "monthly", dayOfMonth: 1, month: null, amountCents: 100, startsOn: "2026-12-01", endsOn: null, updatedAt: "2026-11-23T08:00:00.000Z" }))
    .toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.endBillAction({ id: 999 })).toEqual({ success: false, error: EXPENSE_CHANGED });
});

it("refuses a joint-account entry dated after today", async () => {
  const before = await readRows("money_joint_debts");

  expect((await actions.addJointDebtAction({ kind: "purchase", paidOn: "2026-11-24", person: "Patryk", amountCents: 500, note: "" })).success).toBe(false);
  expect(await readRows("money_joint_debts")).toEqual(before);
});

const PAYMENT = { paidOn: "2026-11-23", forMonth: "2026-11", person: "Patryk", amountCents: 180_000, note: "przelew", clientRequestId: "3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f" };

it("adds a joint-account payment entered by the signed-in partner", async () => {
  partner = "Marlena";
  expect((await actions.addContributionPaymentAction(PAYMENT)).success).toBe(true);

  expect((await readRows("money_contribution_payments")).at(-1)).toEqual({
    id: expect.any(Number), paid_on: "2026-11-23", for_month: "2026-11", person: "Patryk", amount_cents: 180_000, note: "przelew", entered_by: "Marlena",
    is_deleted: 0, deleted_at: null, created_at: "2026-11-23T17:02:00.000Z", client_request_id: "3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f", updated_at: "2026-11-23T17:02:00.000Z",
    kind: "contribution", amount_pln_cents: null, exchange_rate: null,
  });
});

it("adds nothing when a joint-account payment is retried with the same request id, and refuses other details under it", async () => {
  const payment = { ...PAYMENT, clientRequestId: "4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a" };
  expect((await actions.addContributionPaymentAction(payment)).success).toBe(true);
  const before = [await readRows("money_contribution_payments"), await readRows("money_contribution_payment_changes")];

  expect((await actions.addContributionPaymentAction(payment)).success).toBe(true);
  expect((await actions.addContributionPaymentAction({ ...payment, forMonth: "2026-10" })).success).toBe(false);
  expect((await actions.addContributionPaymentAction({ ...payment, amountCents: 2_000 })).success).toBe(false);
  expect([await readRows("money_contribution_payments"), await readRows("money_contribution_payment_changes")]).toEqual(before);
});

it.each([
  ["dated after today", { paidOn: "2026-11-24" }],
  ["for a month more than 12 months back", { forMonth: "2025-10" }],
  ["for a month more than one month ahead", { forMonth: "2027-01" }],
  ["of 0 €", { amountCents: 0 }],
  ["over the amount limit", { amountCents: 10_000_001 }],
])("refuses a joint-account payment %s", async (_case, change) => {
  const before = await readRows("money_contribution_payments");

  expect((await actions.addContributionPaymentAction({ ...PAYMENT, clientRequestId: undefined, ...change })).success).toBe(false);
  expect(await readRows("money_contribution_payments")).toEqual(before);
});

it("accepts a joint-account payment for the first and last month Dochody i wpłaty shows", async () => {
  const first = await actions.addContributionPaymentAction({ ...PAYMENT, clientRequestId: undefined, forMonth: "2025-11" });
  const last = await actions.addContributionPaymentAction({ ...PAYMENT, clientRequestId: undefined, forMonth: "2026-12" });

  expect([first.success, last.success]).toEqual([true, true]);
  expect((await readRows("money_contribution_payments")).slice(-2).map((row) => row.for_month)).toEqual(["2025-11", "2026-12"]);
});

it("refuses a joint-account payment from someone who is not signed in", async () => {
  partner = undefined;
  const before = await readRows("money_contribution_payments");

  expect((await actions.addContributionPaymentAction({ ...PAYMENT, clientRequestId: undefined })).success).toBe(false);
  expect(await readRows("money_contribution_payments")).toEqual(before);
});

const paymentChanges = async (rowId: number) =>
  (await readRows("money_contribution_payment_changes")).filter((change) => change.row_id === rowId).map(({ id: _id, row_id: _rowId, ...change }) => change);

it("adds, edits, deletes and restores a joint-account payment and keeps who did it, with only the changed fields", async () => {
  partner = "Patryk";
  expect((await actions.addContributionPaymentAction({ ...PAYMENT, clientRequestId: "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b" })).success).toBe(true);
  const row = (await readRows("money_contribution_payments")).at(-1)!;
  const id = Number(row.id);
  const values = { id, paidOn: "2026-11-23", forMonth: "2026-11", person: "Patryk", amountCents: 180_000, note: "przelew" };

  partner = "Marlena";
  expect((await actions.editContributionPaymentAction({ ...values, updatedAt: row.updated_at })).success).toBe(true);
  const unchanged = await readRows("money_contribution_payments");
  expect((await actions.editContributionPaymentAction({ ...values, forMonth: "2026-12", amountCents: 175_050, updatedAt: row.updated_at })).success).toBe(true);
  expect((await actions.deleteContributionPaymentAction({ id })).success).toBe(true);
  partner = "Patryk";
  expect((await actions.restoreContributionPaymentAction({ id })).success).toBe(true);

  expect(unchanged.find((saved) => saved.id === id)).toEqual(row);
  expect((await readRows("money_contribution_payments")).find((saved) => saved.id === id))
    .toEqual(expect.objectContaining({ paid_on: "2026-11-23", for_month: "2026-12", person: "Patryk", amount_cents: 175_050, note: "przelew", entered_by: "Patryk", is_deleted: 0, deleted_at: null }));
  const AT = "2026-11-23T17:02:00.000Z";
  expect(await paymentChanges(id)).toEqual([
    { changed_by: "Patryk", changed_at: AT, action: "add", old_values: null,
      new_values: JSON.stringify({ paidOn: "2026-11-23", forMonth: "2026-11", kind: "contribution", person: "Patryk", amountPlnCents: null, exchangeRate: null, amountCents: 180_000, note: "przelew" }) },
    { changed_by: "Marlena", changed_at: AT, action: "edit", old_values: JSON.stringify({ forMonth: "2026-11", amountCents: 180_000 }), new_values: JSON.stringify({ forMonth: "2026-12", amountCents: 175_050 }) },
    { changed_by: "Marlena", changed_at: AT, action: "delete", old_values: JSON.stringify({ isDeleted: false }), new_values: JSON.stringify({ isDeleted: true }) },
    { changed_by: "Patryk", changed_at: AT, action: "restore", old_values: JSON.stringify({ isDeleted: true }), new_values: JSON.stringify({ isDeleted: false }) },
  ]);
});

it("refuses a joint-account payment edit when the payment changed after the sheet loaded it", async () => {
  await actions.addContributionPaymentAction({ ...PAYMENT, clientRequestId: undefined });
  const id = Number((await readRows("money_contribution_payments")).at(-1)!.id);
  const before = [await readRows("money_contribution_payments"), await readRows("money_contribution_payment_changes")];

  const result = await actions.editContributionPaymentAction({ id, paidOn: "2026-11-23", forMonth: "2026-11", person: "Patryk", amountCents: 1_000, note: "", updatedAt: "2026-11-23T08:00:00.000Z" });

  expect(result).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect([await readRows("money_contribution_payments"), await readRows("money_contribution_payment_changes")]).toEqual(before);
});

it("reads an edit or delete of a joint-account payment the other partner deleted, a second restore or an unknown payment as changed", async () => {
  await actions.addContributionPaymentAction({ ...PAYMENT, clientRequestId: undefined });
  const payment = (await readRows("money_contribution_payments")).at(-1)!;
  const id = Number(payment.id);
  partner = "Marlena";
  await actions.deleteContributionPaymentAction({ id });
  partner = "Patryk";
  const before = [await readRows("money_contribution_payments"), await readRows("money_contribution_payment_changes")];

  expect(await actions.editContributionPaymentAction({ id, paidOn: "2026-11-23", forMonth: "2026-11", person: "Patryk", amountCents: 1_000, note: "", updatedAt: payment.updated_at }))
    .toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.deleteContributionPaymentAction({ id })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect([await readRows("money_contribution_payments"), await readRows("money_contribution_payment_changes")]).toEqual(before);
  expect((await actions.restoreContributionPaymentAction({ id })).success).toBe(true);
  expect(await actions.restoreContributionPaymentAction({ id })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.deleteContributionPaymentAction({ id: 999_999 })).toEqual({ success: false, error: EXPENSE_CHANGED });
});

const RENT = { paidOn: "2026-11-23", forMonth: "2026-11", kind: "warsawRent", person: "Marlena", amountCents: 1, amountPlnCents: 350_000, exchangeRate: 4.2345, note: "", clientRequestId: undefined };

it("adds a forwarded Warsaw rent transfer as Patryk's money with the € worked out on the server", async () => {
  partner = "Marlena";
  expect((await actions.addContributionPaymentAction(RENT)).success).toBe(true);

  const row = (await readRows("money_contribution_payments")).at(-1)!;
  expect(row).toEqual(expect.objectContaining({ kind: "warsawRent", person: "Patryk", amount_cents: 82_654, amount_pln_cents: 350_000, exchange_rate: 4.2345, entered_by: "Marlena" }));
  expect((await paymentChanges(Number(row.id)))[0].new_values)
    .toBe(JSON.stringify({ paidOn: "2026-11-23", forMonth: "2026-11", kind: "warsawRent", person: "Patryk", amountPlnCents: 350_000, exchangeRate: 4.2345, amountCents: 82_654, note: null }));
});

it.each([
  ["without a zł amount", { amountPlnCents: undefined }],
  ["without a rate", { exchangeRate: undefined }],
  ["with a rate under the range", { exchangeRate: 0.001 }],
  ["with a rate over the range", { exchangeRate: 101 }],
  ["that comes to 0 €", { amountPlnCents: 1, exchangeRate: 4.2 }],
])("refuses a forwarded Warsaw rent transfer %s", async (_case, change) => {
  const before = await readRows("money_contribution_payments");

  expect((await actions.addContributionPaymentAction({ ...RENT, ...change })).success).toBe(false);
  expect(await readRows("money_contribution_payments")).toEqual(before);
});

it("refuses a Warsaw rent transfer retried with the same request id and another rate", async () => {
  const rent = { ...RENT, clientRequestId: "6f7a8b9c-0d1e-4f2a-8b3c-4d5e6f7a8b9c" };
  expect((await actions.addContributionPaymentAction(rent)).success).toBe(true);
  const before = await readRows("money_contribution_payments");

  expect((await actions.addContributionPaymentAction(rent)).success).toBe(true);
  expect((await actions.addContributionPaymentAction({ ...rent, exchangeRate: 4.3 })).success).toBe(false);
  expect(await readRows("money_contribution_payments")).toEqual(before);
});

it("switches a payment to Warsaw rent and back, clearing the zł and rate, and logs each switch", async () => {
  partner = "Patryk";
  await actions.addContributionPaymentAction({ ...PAYMENT, person: "Marlena", clientRequestId: undefined });
  const row = (await readRows("money_contribution_payments")).at(-1)!;
  const id = Number(row.id);
  const values = { id, paidOn: "2026-11-23", forMonth: "2026-11", note: "przelew" };

  expect((await actions.editContributionPaymentAction({ ...values, kind: "warsawRent", person: "Marlena", amountPlnCents: 350_000, exchangeRate: 4.2345, updatedAt: row.updated_at })).success).toBe(true);
  const rent = (await readRows("money_contribution_payments")).find((saved) => saved.id === id)!;
  expect((await actions.editContributionPaymentAction({ ...values, kind: "contribution", person: "Marlena", amountCents: 90_000, amountPlnCents: 350_000, exchangeRate: 4.2345, updatedAt: rent.updated_at })).success).toBe(true);

  expect(rent).toEqual(expect.objectContaining({ kind: "warsawRent", person: "Patryk", amount_cents: 82_654, amount_pln_cents: 350_000, exchange_rate: 4.2345 }));
  expect((await readRows("money_contribution_payments")).find((saved) => saved.id === id))
    .toEqual(expect.objectContaining({ kind: "contribution", person: "Marlena", amount_cents: 90_000, amount_pln_cents: null, exchange_rate: null }));
  const contribution = { kind: "contribution", person: "Marlena", amountPlnCents: null, exchangeRate: null };
  const rentValues = { kind: "warsawRent", person: "Patryk", amountPlnCents: 350_000, exchangeRate: 4.2345, amountCents: 82_654 };
  expect((await paymentChanges(id)).slice(1).map((change) => [change.old_values, change.new_values])).toEqual([
    [JSON.stringify({ ...contribution, amountCents: 180_000 }), JSON.stringify(rentValues)],
    [JSON.stringify(rentValues), JSON.stringify({ ...contribution, amountCents: 90_000 })],
  ]);
});

it("edits the opening balance's date, who owes, amount and currency, keeps the change, and refuses a stale edit", async () => {
  partner = "Marlena";
  const [opening] = await readRows("money_opening_balance");
  const edit = { id: 1, owedOn: "2026-11-15", owedBy: "Patryk", amountCents: 50_000, currency: "EUR" };

  expect((await actions.editOpeningBalanceAction({ ...edit, updatedAt: opening.updated_at })).success).toBe(true);
  const stale = await actions.editOpeningBalanceAction({ ...edit, amountCents: 1, updatedAt: opening.updated_at });

  expect(stale).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await readRows("money_opening_balance")).toEqual([{ id: 1, owed_on: "2026-11-15", owed_by: "Patryk", amount_cents: 50_000, currency: "EUR", updated_at: "2026-11-23T17:02:00.000Z" }]);
  expect(await settleChanges("opening", 1)).toEqual([{
    changed_by: "Marlena", changed_at: "2026-11-23T17:02:00.000Z", action: "edit",
    old_values: JSON.stringify({ owedOn: "2026-11-14", owedBy: "Marlena", amountCents: 900_000, currency: "PLN", amountCurrency: "PLN" }),
    new_values: JSON.stringify({ owedOn: "2026-11-15", owedBy: "Patryk", amountCents: 50_000, currency: "EUR", amountCurrency: "EUR" }),
  }]);
});

const incomeRows = async () => (await readRows("money_income_entries")).map(({ id: _rowId, ...row }) => row);
const setupRows = async () => (await readRows("money_income_setups")).map(({ id: _rowId, ...row }) => row);

it("saves each person's monthly income once per month in the currency it was typed in, with costs for both forms and tax paid only for ryczałt", async () => {
  partner = "Marlena";
  await actions.saveIncomeAction({ month: "2026-09", person: "Patryk", grossCents: 480_000, currency: "EUR", exchangeRate: 4.25, costsCents: 35_000, taxPaidCents: 210_000 });
  await actions.saveIncomeAction({ month: "2026-10", person: "Patryk", grossCents: 500_000, currency: "EUR", exchangeRate: 4.25, costsCents: 1_000, zusTotalCents: 2_000 });
  await actions.saveIncomeAction({ month: "2026-10", person: "Marlena", grossCents: 900_000, currency: "PLN", costsCents: 30_000, zusTotalCents: 114_700, taxPaidCents: 50_000 });
  partner = "Patryk";
  expect((await actions.saveIncomeAction({ month: "2026-10", person: "Patryk", grossCents: 520_000, currency: "EUR", exchangeRate: 4.2611 })).success).toBe(true);

  expect(await incomeRows()).toEqual([
    { month: "2026-09", person: "Patryk", gross_cents: 480_000, exchange_rate: 4.25, costs_cents: 35_000, social_zus_cents: 0, currency: "EUR", tax_paid_cents: 210_000 },
    { month: "2026-10", person: "Patryk", gross_cents: 520_000, exchange_rate: 4.2611, costs_cents: 0, social_zus_cents: 0, currency: "EUR", tax_paid_cents: null },
    { month: "2026-10", person: "Marlena", gross_cents: 900_000, exchange_rate: null, costs_cents: 30_000, social_zus_cents: 40_000, currency: "PLN", tax_paid_cents: null },
  ]);
});

it("derives Marlena's social ZUS from the ZUS total and keeps the stored one when a re-save still adds up", async () => {
  const june = { month: "2027-06", person: "Marlena", grossCents: 702_000, currency: "PLN", costsCents: 43_659, zusTotalCents: 92_822 };
  const juneSocial = async () => (await incomeRows()).find((row) => row.month === "2027-06")?.social_zus_cents;

  expect((await actions.saveIncomeAction(june)).success).toBe(true);
  expect(await juneSocial()).toBe(36_891);
  await database.client.execute("UPDATE money_income_entries SET social_zus_cents = 36892 WHERE month = '2027-06' AND person = 'Marlena'");
  expect((await actions.saveIncomeAction(june)).success).toBe(true);
  expect(await juneSocial()).toBe(36_892);
});

it("refuses a ZUS total below the health contribution and writes nothing", async () => {
  const before = await incomeRows();

  expect(await actions.saveIncomeAction({ month: "2026-05", person: "Marlena", grossCents: 200_000, currency: "PLN", zusTotalCents: 32_440 }))
    .toEqual({ success: false, error: ZUS_TOTAL_BELOW_HEALTH });
  expect(await incomeRows()).toEqual(before);
});

const VALID_INCOME = { month: "2026-09", person: "Patryk", grossCents: 100_000, currency: "EUR", exchangeRate: 4.3 };

it.each([
  ["an EUR entry without a rate", { exchangeRate: undefined }],
  ["a PLN entry with a rate", { currency: "PLN" }],
])("refuses %s with a message the screen can translate", async (_name, change) => {
  const before = await incomeRows();

  expect(await actions.saveIncomeAction({ ...VALID_INCOME, ...change })).toEqual({ success: false, error: RATE_ONLY_FOR_EUR });
  expect(await incomeRows()).toEqual(before);
});

it.each([
  ["a negative amount", { grossCents: -1 }],
  ["a rate of 0", { exchangeRate: 0 }],
  ["a rate below 0.01", { exchangeRate: 0.009 }],
  ["a rate above 100", { exchangeRate: 1e308 }],
  ["a rate with more than 4 decimals", { exchangeRate: 4.12345 }],
  ["an unknown currency", { currency: "USD" }],
  ["an impossible month", { month: "2026-13" }],
  ["an unknown person", { person: "Both" }],
  ["negative business costs", { person: "Marlena", costsCents: -100 }],
  ["a negative tax paid", { taxPaidCents: -1 }],
])("refuses an income entry with %s and writes nothing", async (_name, change) => {
  const before = await incomeRows();

  expect((await actions.saveIncomeAction({ ...VALID_INCOME, ...change })).success).toBe(false);
  expect(await incomeRows()).toEqual(before);
});

it("refuses income for a month before the first tax setup", async () => {
  expect(await actions.saveIncomeAction({ ...VALID_INCOME, month: "2025-12" })).toEqual({ success: false, error: INCOME_SETUP_MISSING });
});

it("refuses income without a login", async () => {
  partner = undefined;
  const before = await incomeRows();

  expect((await actions.saveIncomeAction(VALID_INCOME)).success).toBe(false);
  expect(await incomeRows()).toEqual(before);
});

const VALID_SETUP = { person: "Patryk", validFrom: "2027-01", taxForm: "ryczalt", currency: "EUR", ryczaltRatePercent: 12, socialZusCents: 200_000, healthCents: 90_000 };

it("adds a tax setup row from a month on, and saving the same month again replaces it", async () => {
  const seeded = [
    { person: "Patryk", valid_from: "2026-01", tax_form: "ryczalt", currency: "EUR", ryczalt_rate_percent: 12, social_zus_cents: 192_676, health_cents: 83_058 },
    { person: "Marlena", valid_from: "2026-01", tax_form: "skala", currency: "PLN", ryczalt_rate_percent: null, social_zus_cents: 0, health_cents: 32_441 },
  ];
  expect(await setupRows()).toEqual(seeded);

  await actions.saveIncomeSetupAction(VALID_SETUP);
  expect((await actions.saveIncomeSetupAction({ ...VALID_SETUP, healthCents: 95_000 })).success).toBe(true);

  expect(await setupRows()).toEqual([...seeded,
    { person: "Patryk", valid_from: "2027-01", tax_form: "ryczalt", currency: "EUR", ryczalt_rate_percent: 12, social_zus_cents: 200_000, health_cents: 95_000 }]);
});

it.each([
  ["a ryczałt without a rate", { ryczaltRatePercent: null }],
  ["a ryczałt rate above 100 %", { ryczaltRatePercent: 101 }],
  ["a negative health amount", { healthCents: -1 }],
  ["an impossible month", { validFrom: "2027-00" }],
  ["an unknown tax form", { taxForm: "liniowy" }],
  ["no login", {}, true],
])("refuses a tax setup with %s and writes nothing", async (_name, change, isSignedOut = false) => {
  if (isSignedOut) partner = undefined;
  const before = await setupRows();

  expect((await actions.saveIncomeSetupAction({ ...VALID_SETUP, validFrom: "2027-02", ...change })).success).toBe(false);
  expect(await setupRows()).toEqual(before);
});

it("saves the split basis, replacing the earlier choice", async () => {
  await actions.saveContributionSettingsAction({ basis: "lastMonth" });
  expect((await actions.saveContributionSettingsAction({ basis: "average12", fixedRate: 4.41 })).success).toBe(true);

  expect(await readRows("money_income_split")).toEqual([{ id: 1, basis: "average12" }]);
});

it.each([
  ["an unknown basis", { basis: "median" }],
  ["no login", {}, true],
])("refuses split settings with %s and writes nothing", async (_name, change, isSignedOut = false) => {
  if (isSignedOut) partner = undefined;
  const before = await readRows("money_income_split");

  expect((await actions.saveContributionSettingsAction({ basis: "lastMonth", ...change })).success).toBe(false);
  expect(await readRows("money_income_split")).toEqual(before);
});

const rentRows = async () => (await readRows("money_warsaw_rent")).map(({ id: _rowId, ...row }) => row);
const VALID_RENT = { validFrom: "2027-01", rentCents: 0, adminFeeCents: 85_000, taxRatePercent: 8.5 };

it("starts the Warsaw rent from the fixed defaults and replaces a row saved for the same month", async () => {
  const seeded = { valid_from: "2026-01", rent_cents: 300_000, admin_fee_cents: 80_000, tax_rate_percent: 8.5 };
  expect(await rentRows()).toEqual([seeded]);

  await actions.saveWarsawRentAction(VALID_RENT);
  expect((await actions.saveWarsawRentAction({ ...VALID_RENT, adminFeeCents: 90_000 })).success).toBe(true);

  expect(await rentRows()).toEqual([seeded, { valid_from: "2027-01", rent_cents: 0, admin_fee_cents: 90_000, tax_rate_percent: 8.5 }]);
});

it.each([
  ["a negative rent", { rentCents: -1 }],
  ["a tax rate above 100 %", { taxRatePercent: 101 }],
  ["an impossible month", { validFrom: "2027-13" }],
  ["no login", {}, true],
])("refuses a Warsaw rent row with %s and writes nothing", async (_name, change, isSignedOut = false) => {
  if (isSignedOut) partner = undefined;
  const before = await rentRows();

  expect((await actions.saveWarsawRentAction({ ...VALID_RENT, validFrom: "2027-02", ...change })).success).toBe(false);
  expect(await rentRows()).toEqual(before);
});

const closedSplitShownFor = async (month: string) => {
  const { default: HomePage } = await import("./page");
  return (await HomePage({ searchParams: Promise.resolve({ tab: "money", month }) })).props.income.closed;
};
const CLOSED_AT = "2026-11-23T17:02:00.000Z";
// Nets by hand: Patryk Oct 17,022.38 and Nov 12,659.66 (ryczałt, EUR); Marlena Oct 7,553.00 and Nov 8,190.00 (skala, PLN)
const AVERAGE_OF_OCTOBER_AND_NOVEMBER = {
  basis: "average12", monthCount: 2, averageNetCents: { Patryk: 1_484_102, Marlena: 787_150 },
  shares: { Patryk: 2_968_204 / 4_542_504, Marlena: 1_574_300 / 4_542_504 },
};
// Patryk's November raised to €15,000: net 54,283.66
const NOVEMBER_AFTER_RAISE = {
  basis: "lastMonth", monthCount: 1, averageNetCents: { Patryk: 5_428_366, Marlena: 819_000 },
  shares: { Patryk: 5_428_366 / 6_247_366, Marlena: 819_000 / 6_247_366 },
};

it("freezes a closed month's split against later income and split-setting changes until it is reopened", async () => {
  await actions.saveContributionSettingsAction({ basis: "average12" });
  await actions.saveIncomeAction({ month: "2026-11", person: "Patryk", grossCents: 400_000, currency: "EUR", exchangeRate: 4.3 });
  await actions.saveIncomeAction({ month: "2026-11", person: "Marlena", grossCents: 900_000, currency: "PLN", zusTotalCents: 81_000 });

  partner = "Marlena";
  expect((await actions.closeMonthAction({ month: "2026-12" })).success).toBe(true);
  partner = "Patryk";
  await actions.saveIncomeAction({ month: "2026-11", person: "Patryk", grossCents: 1_500_000, currency: "EUR", exchangeRate: 4.3 });
  await actions.saveContributionSettingsAction({ basis: "lastMonth" });
  expect((await actions.closeMonthAction({ month: "2026-12" })).success).toBe(true);
  expect(await closedSplitShownFor("2026-12")).toEqual({ ...AVERAGE_OF_OCTOBER_AND_NOVEMBER, closedBy: "Marlena", closedAt: CLOSED_AT });

  expect((await actions.reopenMonthAction({ month: "2026-12" })).success).toBe(true);
  expect(await closedSplitShownFor("2026-12")).toBeUndefined();

  await actions.closeMonthAction({ month: "2026-12" });
  expect(await closedSplitShownFor("2026-12")).toEqual({ ...NOVEMBER_AFTER_RAISE, closedBy: "Patryk", closedAt: CLOSED_AT });
});

it("keeps a closed month closed when it is closed again after its split is gone", async () => {
  await actions.saveContributionSettingsAction({ basis: "average12" });
  expect((await actions.closeMonthAction({ month: "2027-03" })).success).toBe(true);
  await actions.saveContributionSettingsAction({ basis: "lastMonth" });

  expect(await actions.closeMonthAction({ month: "2027-03" })).toEqual({ success: true, data: undefined });
  expect((await database.client.execute("SELECT basis FROM money_closed_months WHERE month = '2027-03'")).rows.map((row) => row.basis)).toEqual(["average12"]);
});

it.each([
  ["a month with no income split", { month: "2020-01" }],
  ["an impossible month", { month: "2027-13" }],
  ["no login", { month: "2026-09" }, true],
])("refuses to close %s and writes nothing", async (_name, input, isSignedOut = false) => {
  if (isSignedOut) partner = undefined;
  const before = await database.client.execute("SELECT * FROM money_closed_months ORDER BY month");

  expect((await actions.closeMonthAction(input)).success).toBe(false);
  expect((await database.client.execute("SELECT * FROM money_closed_months ORDER BY month")).rows).toEqual(before.rows);
});

it("refuses to reopen a month without a login", async () => {
  partner = undefined;

  expect((await actions.reopenMonthAction({ month: "2026-12" })).success).toBe(false);
  expect((await database.client.execute("SELECT month FROM money_closed_months WHERE month = '2026-12'")).rows).toHaveLength(1);
});

it("refuses a change of tax form that does not start in January, before or after the new row", async () => {
  const MARLENA_RYCZALT = { ...VALID_SETUP, person: "Marlena", currency: "PLN", ryczaltRatePercent: 8.5, socialZusCents: 0, healthCents: 32_441 };

  expect(await actions.saveIncomeSetupAction({ ...MARLENA_RYCZALT, validFrom: "2027-03" })).toEqual({ success: false, error: TAX_FORM_CHANGE_NOT_JANUARY });
  expect((await actions.saveIncomeSetupAction({ ...MARLENA_RYCZALT, validFrom: "2027-01" })).success).toBe(true);
  expect((await actions.saveIncomeSetupAction({ ...MARLENA_RYCZALT, validFrom: "2027-04" })).success).toBe(true);
  expect(await actions.saveIncomeSetupAction({ ...MARLENA_RYCZALT, validFrom: "2027-01", taxForm: "skala" })).toEqual({ success: false, error: TAX_FORM_CHANGE_NOT_JANUARY });
  expect((await setupRows()).filter((row) => row.person === "Marlena").map((row) => [row.valid_from, row.tax_form])).toEqual([["2026-01", "skala"], ["2027-01", "ryczalt"], ["2027-04", "ryczalt"]]);
});

const BILL = { name: "Rachunek testowy", paidBy: "joint", frequency: "monthly", month: null, startsOn: "2026-09-15", endsOn: null };
const latestBillId = async () => Number((await readRows("money_bills")).at(-1)!.id);

it("adds each fixed bill once per due date when Pieniądze opens, entered by its creator, and never brings back a deleted one", async () => {
  const { default: HomePage } = await import("./page");
  partner = "Marlena";
  expect((await actions.addBillAction({ ...BILL, categoryId: coffeeId, dayOfMonth: 31, amountCents: 3000 })).success).toBe(true);
  const billId = await latestBillId();
  partner = "Patryk";
  const billRows = async () => (await readRows("money_expenses")).filter((row) => row.bill_id === billId)
    .map(({ spent_on, bill_due_on, amount_cents, paid_by, entered_by, note, is_deleted }) => ({ spent_on, bill_due_on, amount_cents, paid_by, entered_by, note, is_deleted }));
  const added = { amount_cents: 3000, paid_by: "joint", entered_by: "Marlena", note: "Rachunek testowy" };

  await HomePage({ searchParams: Promise.resolve({ tab: "money" }) });
  await HomePage({ searchParams: Promise.resolve({ tab: "money" }) });
  const rows = await billRows();
  expect(rows).toEqual([
    { ...added, spent_on: "2026-09-30", bill_due_on: "2026-09-30", is_deleted: 0 },
    { ...added, spent_on: "2026-10-31", bill_due_on: "2026-10-31", is_deleted: 0 },
  ]);
  const ids = (await readRows("money_expenses")).filter((row) => row.bill_id === billId).map((row) => row.id);
  expect((await readRows("money_expense_changes")).filter((change) => ids.includes(change.expense_id)).map((change) => [change.action, change.changed_by, JSON.parse(String(change.new_values)).isAutomatic]))
    .toEqual([["add", "Marlena", true], ["add", "Marlena", true]]);

  await actions.deleteExpenseAction({ id: Number(ids[1]) });
  await HomePage({ searchParams: Promise.resolve({ tab: "money" }) });
  expect(await billRows()).toEqual([rows[0], { ...rows[1], is_deleted: 1 }]);
});

it("shows a variable bill with Wpisz kwotę until its expense is saved", async () => {
  const { default: HomePage } = await import("./page");
  await actions.addBillAction({ ...BILL, categoryId: coffeeId, dayOfMonth: 5, amountCents: null, startsOn: "2026-11-01" });
  const billId = await latestBillId();
  const reminders = async () => (await HomePage({ searchParams: Promise.resolve({ tab: "money" }) })).props.money.billReminders;

  expect(await reminders()).toEqual([{ billId, dueOn: "2026-11-05", name: "Rachunek testowy", categoryId: coffeeId, paidBy: "joint" }]);
  expect((await readRows("money_expenses")).filter((row) => row.bill_id === billId)).toEqual([]);

  expect((await actions.addExpenseAction({ ...VALID, categoryId: coffeeId, spentOn: "2026-11-05", billId, billDueOn: "2026-11-05" })).success).toBe(true);
  expect(await reminders()).toEqual([]);
});

const RECEIPT_ID = "7b1d4e2a-9c3f-4a8b-b6d5-1e2f3a4b5c6d";
const receiptRowsOf = async (table: string, id = RECEIPT_ID) => (await readRows(table)).filter((row) => String(row.client_request_id).startsWith(id));
const receipt = (overrides: object = {}) => ({
  clientRequestId: RECEIPT_ID, spentOn: "2026-11-20", shop: "Mercadona", paidBy: "joint",
  lines: [
    { label: "Mleko", amountCents: 445, categoryId: otherId },
    { label: "Kawa", amountCents: 600, categoryId: coffeeId },
    { label: "Chleb", amountCents: 155, categoryId: otherId },
    { label: "Czekolada", amountCents: 299, categoryId: coffeeId, personal: "Marlena" },
  ],
  ...overrides,
});

it("saves a receipt as one expense per subcategory and a joint-account purchase per person, once for a retried request id", async () => {
  partner = "Marlena";
  expect(await actions.saveReceiptAction(receipt())).toEqual({ success: true, data: undefined });
  expect(await actions.saveReceiptAction(receipt())).toEqual({ success: true, data: undefined });

  const expenses = await receiptRowsOf("money_expenses");
  expect(expenses).toEqual([
    expect.objectContaining({ amount_cents: 600, category_id: otherId, spent_on: "2026-11-20", note: "Mercadona", paid_by: "joint", entered_by: "Marlena" }),
    expect.objectContaining({ amount_cents: 600, category_id: coffeeId, spent_on: "2026-11-20", note: "Mercadona", paid_by: "joint", entered_by: "Marlena" }),
  ]);
  expect(await receiptRowsOf("money_joint_debts")).toEqual([
    expect.objectContaining({ kind: "purchase", paid_on: "2026-11-20", person: "Marlena", amount_cents: 299, note: "Mercadona: Czekolada", entered_by: "Marlena" }),
  ]);
  const expenseChanges = (await readRows("money_expense_changes")).filter((change) => expenses.some((expense) => expense.id === change.expense_id));
  expect(expenseChanges.map((change) => [change.action, change.changed_by, change.new_values])).toEqual([
    ["add", "Marlena", JSON.stringify({ amountCents: 600, categoryId: otherId, spentOn: "2026-11-20", note: "Mercadona", paidBy: "joint" })],
    ["add", "Marlena", JSON.stringify({ amountCents: 600, categoryId: coffeeId, spentOn: "2026-11-20", note: "Mercadona", paidBy: "joint" })],
  ]);
  const [debt] = await receiptRowsOf("money_joint_debts");
  expect((await readRows("money_joint_debt_changes")).filter((change) => change.row_id === debt.id).map((change) => [change.action, change.new_values])).toEqual([
    ["add", JSON.stringify({ kind: "purchase", paidOn: "2026-11-20", person: "Marlena", amountCents: 299, note: "Mercadona: Czekolada" })],
  ]);
});

it.each([
  ["a line removed", (lines: ReturnType<typeof receipt>["lines"]) => lines.slice(1)],
  ["a price changed", (lines: ReturnType<typeof receipt>["lines"]) => lines.map((line, index) => (index === 1 ? { ...line, amountCents: 700 } : line))],
  ["a personal item renamed", (lines: ReturnType<typeof receipt>["lines"]) => lines.map((line, index) => (index === 3 ? { ...line, label: "Baton" } : line))],
])("refuses a retried receipt with %s and adds nothing", async (_name, change) => {
  const before = [await receiptRowsOf("money_expenses"), await receiptRowsOf("money_joint_debts")];
  expect(await actions.saveReceiptAction(receipt({ lines: change(receipt().lines) }))).toEqual({ success: false, error: EXPENSE_ALREADY_SAVED });
  expect([await receiptRowsOf("money_expenses"), await receiptRowsOf("money_joint_debts")]).toEqual(before);
});

it("leaves personal lines out when a partner paid", async () => {
  const id = "0e8f6a1b-2c3d-4e5f-8a9b-0c1d2e3f4a5b";
  expect((await actions.saveReceiptAction(receipt({ clientRequestId: id, paidBy: "Patryk" }))).success).toBe(true);
  expect((await receiptRowsOf("money_expenses", id)).map((row) => [row.category_id, row.amount_cents, row.paid_by])).toEqual([[otherId, 600, "Patryk"], [coffeeId, 600, "Patryk"]]);
  expect(await receiptRowsOf("money_joint_debts", id)).toEqual([]);
});

it.each([
  ["inside the imported Excel months", { spentOn: "2025-03-10" }, IMPORTED_MONTH],
  ["with nothing to save", { paidBy: "Marlena", lines: [{ label: "Krem", amountCents: 1250, categoryId: 1, personal: "Marlena" }] }, RECEIPT_NOTHING_TO_SAVE],
])("refuses a receipt %s and saves nothing", async (_name, overrides, error) => {
  await database.client.execute({ sql: "INSERT INTO money_history (month, category_id, amount_cents) VALUES ('2025-03', ?, 5000)", args: [coffeeId] });
  const id = "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d";
  expect(await actions.saveReceiptAction(receipt({ clientRequestId: id, ...overrides }))).toEqual({ success: false, error });
  expect([await receiptRowsOf("money_expenses", id), await receiptRowsOf("money_joint_debts", id)]).toEqual([[], []]);
  await database.client.execute("DELETE FROM money_history");
});
