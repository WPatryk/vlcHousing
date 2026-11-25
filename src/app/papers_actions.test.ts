import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";
import { VALIDATION_FAILED } from "@/lib/actions/safe_action";
import { AUTHENTICATION_REQUIRED } from "@/lib/signed_in_partner";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-papers-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "papers.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("E2E_NOW", "2026-11-25T10:00:00Z");

const session = vi.hoisted(() => ({ cookie: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => session.cookie && { value: session.cookie } }) }));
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
  session.cookie = generateSignedSessionCookie("Marlena");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("plans a padrón from the template with its documents copied in the language on screen", async () => {
  const result = await actions.addPaperAction({ ...blank, title: "Padrón Marlena", kind: "padron", language: "en", assignedTo: "Marlena", appointmentOn: "2026-12-02", appointmentTime: "09:15" });

  expect(result).toMatchObject({ success: true });
  const paper = await paperRow("Padrón Marlena");
  expect(paper).toMatchObject({ kind: "padron", assigned_to: "Marlena", appointment_on: "2026-12-02", appointment_time: "09:15", appointment_address: null, appointment_link: null, created_by: "Marlena", done_at: null });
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

it("refuses every procedure action from a signed-out caller and changes nothing", async () => {
  await actions.addPaperAction({ ...blank, title: "Bank", kind: "bank", language: "pl", assignedTo: "Both" });
  const paper = await paperRow("Bank");
  const [item] = await readRows(`SELECT * FROM paper_items WHERE paper_id = ${paper.id} ORDER BY id`);
  const papersBefore = await readRows("SELECT * FROM papers ORDER BY id");
  const itemsBefore = await readRows("SELECT * FROM paper_items ORDER BY id");
  session.cookie = undefined;

  const results = [
    await actions.addPaperAction({ ...blank, title: "Hacked", kind: "", language: "pl", assignedTo: "Both" }),
    await actions.editPaperAction({ ...blank, id: Number(paper.id), updatedAt: paper.updated_at, title: "Hacked", assignedTo: "Both" }),
    await actions.togglePaperAction({ id: Number(paper.id), updatedAt: paper.updated_at }),
    await actions.deletePaperAction({ id: Number(paper.id) }),
    await actions.addPaperItemAction({ paperId: Number(paper.id), title: "Hacked" }),
    await actions.renamePaperItemAction({ id: Number(item.id), title: "Hacked" }),
    await actions.togglePaperItemAction({ id: Number(item.id) }),
    await actions.deletePaperItemAction({ id: Number(item.id) }),
  ];

  session.cookie = generateSignedSessionCookie("Marlena");
  expect(results).toEqual(Array(8).fill({ success: false, error: AUTHENTICATION_REQUIRED }));
  expect(await readRows("SELECT * FROM papers ORDER BY id")).toEqual(papersBefore);
  expect(await readRows("SELECT * FROM paper_items ORDER BY id")).toEqual(itemsBefore);
});

it("adds no procedure when its template list cannot be saved", async () => {
  await database.client.execute("CREATE TRIGGER refuse_items BEFORE INSERT ON paper_items BEGIN SELECT RAISE(ABORT, 'refused'); END");

  const result = await actions.addPaperAction({ ...blank, title: "SIP Marlena", kind: "sip", language: "pl", assignedTo: "Marlena" });

  await database.client.execute("DROP TRIGGER refuse_items");
  expect(result.success).toBe(false);
  expect(await paperRow("SIP Marlena")).toBeUndefined();
});
