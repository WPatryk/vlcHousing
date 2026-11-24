import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";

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

  expect(await actions.toggleTodoAction({ id: Number(id) })).toMatchObject({ success: true });

  expect(await readRows("SELECT due_on, done_at FROM todos")).toEqual([{ due_on: "2026-11-30", done_at: null }]);
  expect(await readRows("SELECT is_done FROM todo_items")).toEqual([{ is_done: 0 }]);
});
