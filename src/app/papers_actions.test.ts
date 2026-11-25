import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";
import { VALIDATION_FAILED } from "@/lib/actions/safe_action";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-papers-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "papers.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("E2E_NOW", "2026-11-25T10:00:00Z");

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: generateSignedSessionCookie("Marlena") }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let database: typeof import("@/db");
let actions: typeof import("./papers_actions");

const readRows = async (sql: string) => (await database.client.execute(sql)).rows.map((row) => ({ ...row }));
const paperRow = async (title: string) => (await readRows(`SELECT * FROM papers WHERE title = '${title}'`))[0];
const blank = { deadlineOn: "", appointmentOn: "", appointmentTime: "", appointmentAddress: "", appointmentLink: "", note: "" };

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  actions = await import("./papers_actions");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("plans a padrón from the template with its documents copied in the language on screen", async () => {
  const result = await actions.addPaperAction({ ...blank, title: "Padrón Marlena", kind: "padron", language: "en", assignedTo: "Marlena", appointmentOn: "2026-12-02", appointmentTime: "09:15" });

  expect(result).toMatchObject({ success: true });
  const paper = await paperRow("Padrón Marlena");
  expect(paper).toMatchObject({ kind: "padron", assigned_to: "Marlena", appointment_on: "2026-12-02", appointment_time: "09:15", created_by: "Marlena", done_at: null });
  expect(await readRows(`SELECT title, is_done FROM paper_items WHERE paper_id = ${paper.id} ORDER BY id`)).toEqual([
    { title: "Original passports (Patryk and Marlena)", is_done: 0 },
    { title: "Rental contract for your main home (Contrato de Arrendamiento de Vivienda Habitual), at least 6 months, signed by all tenants", is_done: 0 },
    { title: "Copy of the landlord's DNI/NIE", is_done: 0 },
    { title: "Registration form (Hoja de Empadronamiento), filled in and signed", is_done: 0 },
  ]);
});

it("starts an \"Other\" procedure with an empty list", async () => {
  await actions.addPaperAction({ ...blank, title: "Gestoría", kind: "", language: "pl", assignedTo: "Both" });

  const paper = await paperRow("Gestoría");
  expect(paper.kind).toBeNull();
  expect(await readRows(`SELECT id FROM paper_items WHERE paper_id = ${paper.id}`)).toEqual([]);
});

it("refuses an appointment time without its date", async () => {
  const result = await actions.addPaperAction({ ...blank, title: "Bez daty", kind: "", language: "pl", assignedTo: "Both", appointmentTime: "10:00" });

  expect(result).toMatchObject({ success: false, error: VALIDATION_FAILED });
  expect(await paperRow("Bez daty")).toBeUndefined();
});

it("refuses an edit or tick from a screen loaded before the other partner changed the procedure", async () => {
  await actions.addPaperAction({ ...blank, title: "Certificado", kind: "", language: "pl", assignedTo: "Both" });
  const loaded = await paperRow("Certificado");
  await database.client.execute(`UPDATE papers SET done_at = '2026-11-25T11:00:00Z', updated_at = '2026-11-25T11:00:00Z' WHERE id = ${loaded.id}`);

  const edit = await actions.editPaperAction({ ...blank, id: Number(loaded.id), updatedAt: loaded.updated_at, title: "Certificado nuevo", assignedTo: "Both" });
  const tick = await actions.togglePaperAction({ id: Number(loaded.id), updatedAt: loaded.updated_at });

  expect([edit, tick]).toEqual([{ success: false, error: EXPENSE_CHANGED }, { success: false, error: EXPENSE_CHANGED }]);
  expect(await readRows(`SELECT title, done_at FROM papers WHERE id = ${loaded.id}`)).toEqual([{ title: "Certificado", done_at: "2026-11-25T11:00:00Z" }]);
});

it("deletes a procedure together with its documents list", async () => {
  const paper = await paperRow("Padrón Marlena");

  expect(await actions.deletePaperAction({ id: Number(paper.id) })).toMatchObject({ success: true });

  expect(await readRows(`SELECT id FROM paper_items WHERE paper_id = ${paper.id}`)).toEqual([]);
  expect(await paperRow("Padrón Marlena")).toBeUndefined();
});
