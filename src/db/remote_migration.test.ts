import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OLD_TABLES } from "./retire_old_tables";

const STEP_11_TABLES = ["papers", "paper_items", "pets", "pet_travel"];
const STEP_11_STEP_COLUMNS = ["days_from_flight", "updated_at"];

let database: typeof import("./index");

/** Loads ./index against an isolated local file; `remote` sets the flag only for this process, never a network URL. */
async function openDatabase(remote: boolean) {
  const directory = mkdtempSync(path.join(tmpdir(), "vlc-remote-"));
  vi.resetModules();
  vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "sim.db"));
  vi.stubEnv("TURSO_DATABASE_URL", remote ? `file:${directory.split(path.sep).join("/")}/remote-sim.db` : "");
  database = await import("./index");
  return database.client;
}

/** Rebuilds a step 10 production shape: no step 11 tables or pet step offset columns. */
async function seedStep10Shape() {
  const c = database.client;
  await database.createAllTables(c);
  for (const table of ["paper_items", "papers", "pets", "pet_travel"]) await c.execute(`DROP TABLE ${table}`);
  for (const column of STEP_11_STEP_COLUMNS) await c.execute(`ALTER TABLE pet_transit_steps DROP COLUMN ${column}`);
}

async function columnNames(table: string) {
  return (await database.client.execute(`PRAGMA table_info(${table})`)).rows.map(row => String(row.name));
}

async function tableNames() {
  return (await database.client.execute("SELECT name FROM sqlite_master WHERE type='table'")).rows.map(row => String(row.name));
}

afterEach(() => { database.client.close(); vi.unstubAllEnvs(); });

describe("additive startup migrations on a remote-mode database (simulated with a local file)", () => {
  beforeEach(async () => { await openDatabase(true); await seedStep10Shape(); });

  it("adds and seeds the Papers and Pets tables and pet step columns, and a second startup changes nothing", async () => {
    const c = database.client;
    const snapshot = async () => Promise.all(["papers", "paper_items", "pets", "pet_travel", "pet_transit_steps"].map(async table => (await c.execute(`SELECT * FROM ${table} ORDER BY id`)).rows));
    const tablesBefore = await tableNames();
    for (const table of STEP_11_TABLES) expect(tablesBefore).not.toContain(table);
    const stepColumnsBefore = await columnNames("pet_transit_steps");
    for (const column of STEP_11_STEP_COLUMNS) expect(stepColumnsBefore).not.toContain(column);

    await database.initializeDatabase();
    const afterFirst = await snapshot();
    await database.initializeDatabase();

    expect(await tableNames()).toEqual(expect.arrayContaining(STEP_11_TABLES));
    expect(await columnNames("pet_transit_steps")).toEqual(expect.arrayContaining(STEP_11_STEP_COLUMNS));
    expect((await c.execute("SELECT COUNT(*) AS n FROM papers")).rows[0].n).toBe(8);
    expect((await c.execute("SELECT id, flight_on FROM pet_travel")).rows).toEqual([expect.objectContaining({ id: 1, flight_on: "2026-12-30" })]);
    expect((await c.execute("SELECT days_from_flight FROM pet_transit_steps ORDER BY sort_order")).rows.map(row => row.days_from_flight)).toEqual([-35, -30, -21, -14, -2, 30]);
    expect(await snapshot()).toEqual(afterFirst);
  });

  it("leaves the old tables, their definitions and rows, and a saved Warsaw rent untouched, twice", async () => {
    const c = database.client;
    for (const table of OLD_TABLES) {
      await c.execute(`CREATE TABLE ${table} (id INTEGER PRIMARY KEY, note TEXT)`);
      await c.execute({ sql: `INSERT INTO ${table} (note) VALUES (?)`, args: [`kept ${table}`] });
    }
    await c.execute("INSERT INTO money_warsaw_rent (valid_from, rent_cents, admin_fee_cents, tax_rate_percent) VALUES ('2026-01', 410000, 95000, 8.5)");
    const snapshot = async () => ({
      definitions: (await c.execute("SELECT type, name, sql FROM sqlite_master ORDER BY name")).rows,
      oldRows: await Promise.all(OLD_TABLES.map(async table => (await c.execute(`SELECT * FROM ${table}`)).rows)),
      rent: (await c.execute("SELECT * FROM money_warsaw_rent")).rows,
    });
    await database.initializeDatabase();
    const afterFirst = await snapshot();

    await database.initializeDatabase();

    expect(afterFirst.definitions.filter(row => (OLD_TABLES as readonly string[]).includes(String(row.name))).map(row => String(row.sql)))
      .toEqual(OLD_TABLES.map(table => `CREATE TABLE ${table} (id INTEGER PRIMARY KEY, note TEXT)`).sort());
    expect(afterFirst.oldRows.map(rows => rows.map(row => row.note))).toEqual(OLD_TABLES.map(table => [`kept ${table}`]));
    expect(afterFirst.rent).toEqual([expect.objectContaining({ rent_cents: 410000, admin_fee_cents: 95000 })]);
    expect(await snapshot()).toEqual(afterFirst);
  });
});

describe("fresh databases", () => {
  it("creates none of the old tables and seeds the Warsaw rent from the fixed defaults", async () => {
    await openDatabase(false);

    await database.initializeDatabase();

    expect((await tableNames()).filter(table => (OLD_TABLES as readonly string[]).includes(table))).toEqual([]);
    expect((await database.client.execute("SELECT valid_from, rent_cents, admin_fee_cents, tax_rate_percent FROM money_warsaw_rent")).rows)
      .toEqual([expect.objectContaining({ valid_from: "2026-01", rent_cents: 300_000, admin_fee_cents: 80_000, tax_rate_percent: 8.5 })]);
  });
});
