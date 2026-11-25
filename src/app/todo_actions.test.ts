import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-todo-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "todos.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("E2E_NOW", "2026-11-24T10:00:00Z");

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: generateSignedSessionCookie("Marlena") }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let database: typeof import("@/db");
let actions: typeof import("./todo_actions");

const readRows = async (sql: string) => (await database.client.execute(sql)).rows.map((row) => ({ ...row }));

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  actions = await import("./todo_actions");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("moves a ticked repeating to-do to its next date and unticks its checklist", async () => {
  await actions.addTodoAction({ title: "Czynsz", assignedTo: "Both", dueOn: "2026-10-31", repeat: "monthly", note: "" });
  const [{ id }] = await readRows("SELECT id FROM todos");
  await actions.addTodoItemAction({ todoId: Number(id), title: "Przelew" });
  const [{ id: itemId }] = await readRows("SELECT id FROM todo_items");
  await actions.toggleTodoItemAction({ id: Number(itemId) });

  const [{ updated_at: updatedAt }] = await readRows("SELECT updated_at FROM todos");
  expect(await actions.toggleTodoAction({ id: Number(id), updatedAt })).toMatchObject({ success: true });

  expect(await readRows("SELECT due_on, done_at FROM todos")).toEqual([{ due_on: "2026-11-30", done_at: null }]);
  expect(await readRows("SELECT is_done FROM todo_items")).toEqual([{ is_done: 0 }]);
});

const todoRow = async (title: string) => (await readRows(`SELECT id, due_on, updated_at FROM todos WHERE title = '${title}'`))[0];

it("keeps a monthly to-do on the 31st after a title edit between two ticks", async () => {
  await actions.addTodoAction({ title: "Koniec miesiąca", assignedTo: "Both", dueOn: "2027-01-31", repeat: "monthly", note: "" });
  const added = await todoRow("Koniec miesiąca");
  await actions.toggleTodoAction({ id: Number(added.id), updatedAt: added.updated_at });
  const ticked = await todoRow("Koniec miesiąca");

  await actions.editTodoAction({ id: Number(ticked.id), updatedAt: ticked.updated_at, title: "Rachunki", assignedTo: "Both", dueOn: ticked.due_on, repeat: "monthly", note: "" });
  const edited = await todoRow("Rachunki");
  await actions.toggleTodoAction({ id: Number(edited.id), updatedAt: edited.updated_at });

  expect((await todoRow("Rachunki")).due_on).toBe("2027-03-31");
});

it("refuses an edit or tick from a screen loaded before the other partner changed the to-do", async () => {
  await actions.addTodoAction({ title: "Paczka", assignedTo: "Both", dueOn: "", repeat: "", note: "" });
  const loaded = await todoRow("Paczka");
  await database.client.execute(`UPDATE todos SET done_at = '2026-11-24T11:00:00Z', updated_at = '2026-11-24T11:00:00Z' WHERE id = ${loaded.id}`);

  const edit = await actions.editTodoAction({ id: Number(loaded.id), updatedAt: loaded.updated_at, title: "Paczka nowa", assignedTo: "Both", dueOn: "", repeat: "", note: "" });
  const tick = await actions.toggleTodoAction({ id: Number(loaded.id), updatedAt: loaded.updated_at });

  expect([edit, tick]).toEqual([{ success: false, error: EXPENSE_CHANGED }, { success: false, error: EXPENSE_CHANGED }]);
  expect(await readRows(`SELECT title, done_at FROM todos WHERE id = ${loaded.id}`)).toEqual([{ title: "Paczka", done_at: "2026-11-24T11:00:00Z" }]);
});
