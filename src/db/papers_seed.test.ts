import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, expect, it, vi } from "vitest";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-papers-seed-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "fresh.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

const readRows = async (sql: string) => (await database.client.execute(sql)).rows.map((row) => ({ ...row }));
const readAll = async () => ({ papers: await readRows("SELECT * FROM papers ORDER BY id"), items: await readRows("SELECT * FROM paper_items ORDER BY id") });

it("starts a fresh database with each person's procedures and their open checklists", async () => {
  database = await import("./index");
  await database.initializeDatabase();

  expect(await readRows("SELECT assigned_to, kind, title, done_at IS NOT NULL AS is_done, appointment_on, appointment_time, appointment_address FROM papers ORDER BY id")).toEqual([
    { assigned_to: "Patryk", kind: "nie", title: "NIE Verde (EX-18)", is_done: 1, appointment_on: null, appointment_time: null, appointment_address: null },
    { assigned_to: "Patryk", kind: "bank", title: "Konto w hiszpańskim banku", is_done: 1, appointment_on: null, appointment_time: null, appointment_address: null },
    { assigned_to: "Patryk", kind: "padron", title: "Padrón (zameldowanie)", is_done: 0, appointment_on: "2026-11-27", appointment_time: "12:30", appointment_address: "Junta Marítim, C/ Barraca 53, València" },
    { assigned_to: "Patryk", kind: "sip", title: "Karta zdrowia SIP", is_done: 0, appointment_on: null, appointment_time: null, appointment_address: null },
    { assigned_to: "Marlena", kind: "nie", title: "NIE Verde (EX-18)", is_done: 0, appointment_on: null, appointment_time: null, appointment_address: null },
    { assigned_to: "Marlena", kind: "bank", title: "Konto w hiszpańskim banku", is_done: 0, appointment_on: null, appointment_time: null, appointment_address: null },
    { assigned_to: "Marlena", kind: "padron", title: "Padrón (zameldowanie)", is_done: 0, appointment_on: null, appointment_time: null, appointment_address: null },
    { assigned_to: "Marlena", kind: "sip", title: "Karta zdrowia SIP", is_done: 0, appointment_on: null, appointment_time: null, appointment_address: null },
  ]);
  expect(await readRows("SELECT title, is_done FROM paper_items WHERE paper_id = (SELECT id FROM papers WHERE assigned_to = 'Marlena' AND kind = 'padron') ORDER BY id")).toEqual([
    { title: "Oryginały paszportów (Patryk i Marlena)", is_done: 0 },
    { title: "Umowa najmu głównego mieszkania (Contrato de Arrendamiento de Vivienda Habitual) na co najmniej 6 miesięcy, podpisana przez wszystkich najemców", is_done: 0 },
    { title: "Kopia DNI/NIE wynajmującego", is_done: 0 },
    { title: "Formularz zameldowania (Hoja de Empadronamiento), wypełniony i podpisany", is_done: 0 },
  ]);
  expect(await readRows("SELECT COUNT(*) AS count FROM paper_items WHERE paper_id IN (SELECT id FROM papers WHERE done_at IS NOT NULL)")).toEqual([{ count: 0 }]);
});

it("adds nothing on a second startup", async () => {
  const before = await readAll();

  await database.initializeDatabase();

  expect(await readAll()).toEqual(before);
});

it("does not bring back a deleted checklist line or procedure after a restart", async () => {
  await database.client.execute("DELETE FROM paper_items WHERE paper_id = (SELECT id FROM papers WHERE assigned_to = 'Marlena' AND kind = 'sip')");
  await database.client.execute("DELETE FROM papers WHERE assigned_to = 'Marlena' AND kind = 'sip'");
  await database.client.execute("DELETE FROM paper_items WHERE title = 'Kopia DNI/NIE wynajmującego'");
  const before = await readAll();

  await database.initializeDatabase();

  expect(await readAll()).toEqual(before);
});
