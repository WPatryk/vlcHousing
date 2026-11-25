import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-idea-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "ideas.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("E2E_NOW", "2026-11-24T23:30:00Z");

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: generateSignedSessionCookie("Marlena") }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let database: typeof import("@/db");
let actions: typeof import("./idea_actions");

const readRows = async (sql: string) => (await database.client.execute(sql)).rows.map((row) => ({ ...row }));
const ideaRow = async (title: string) => (await readRows(`SELECT id, updated_at FROM ideas WHERE title = '${title}'`))[0];
const blank = { timing: "", place: "", note: "", link: "" };

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  actions = await import("./idea_actions");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("saves who added the idea and stores empty fields as nothing", async () => {
  expect(await actions.addIdeaAction({ title: " Targ w Ruzafie ", type: "targ", ...blank, timing: "co sobotę" })).toMatchObject({ success: true });

  expect(await readRows("SELECT title, type, timing, place, note, link, done_on, created_by FROM ideas WHERE type = 'targ'")).toEqual([
    { title: "Targ w Ruzafie", type: "targ", timing: "co sobotę", place: null, note: null, link: null, done_on: null, created_by: "Marlena" },
  ]);
});

it("refuses a link that is not http(s)", async () => {
  const result = await actions.addIdeaAction({ title: "Zły link", type: "ruch", ...blank, link: "javascript:alert(1)" });

  expect(result).toMatchObject({ success: false, fieldErrors: { link: expect.any(Array) } });
  expect(await readRows("SELECT id FROM ideas WHERE title = 'Zły link'")).toEqual([]);
});

it("stores the Madrid date on Byliśmy and clears it on Przywróć", async () => {
  await actions.addIdeaAction({ title: "Albufera", type: "wycieczka", ...blank });
  const added = await ideaRow("Albufera");

  await actions.setIdeaDoneAction({ id: Number(added.id), updatedAt: added.updated_at, isDone: true });
  const done = await readRows(`SELECT done_on, updated_at FROM ideas WHERE id = ${added.id}`);
  await actions.setIdeaDoneAction({ id: Number(added.id), updatedAt: done[0].updated_at, isDone: false });

  expect(done[0].done_on).toBe("2026-11-25");
  expect(await readRows(`SELECT done_on FROM ideas WHERE id = ${added.id}`)).toEqual([{ done_on: null }]);
});

it("refuses an edit or Byliśmy from a screen loaded before the other partner changed the idea", async () => {
  await actions.addIdeaAction({ title: "Kino", type: "kultura", ...blank });
  const loaded = await ideaRow("Kino");
  await database.client.execute(`UPDATE ideas SET title = 'Kino plenerowe', updated_at = '2026-11-25T08:00:00Z' WHERE id = ${loaded.id}`);

  const edit = await actions.editIdeaAction({ id: Number(loaded.id), updatedAt: loaded.updated_at, title: "Kino nowe", type: "kultura", ...blank });
  const done = await actions.setIdeaDoneAction({ id: Number(loaded.id), updatedAt: loaded.updated_at, isDone: true });

  expect([edit, done]).toEqual([{ success: false, error: EXPENSE_CHANGED }, { success: false, error: EXPENSE_CHANGED }]);
  expect(await readRows(`SELECT title, done_on FROM ideas WHERE id = ${loaded.id}`)).toEqual([{ title: "Kino plenerowe", done_on: null }]);
});

it("deletes an idea for good", async () => {
  await actions.addIdeaAction({ title: "Paella", type: "jedzenie", ...blank });
  const added = await ideaRow("Paella");

  await actions.deleteIdeaAction({ id: Number(added.id) });

  expect(await readRows("SELECT id FROM ideas WHERE title = 'Paella'")).toEqual([]);
});
