import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readFullSnapshot } from "./backup";
import { OLD_TABLES, retireOldTables } from "./retire_old_tables";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-retire-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "retire.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

const ALREADY_GONE = "neighborhoods";
const PRESENT = OLD_TABLES.filter((table) => table !== ALREADY_GONE);

const PINNED_WARSAW_RENT = { valid_from: "2026-01", rent_cents: 300_000, admin_fee_cents: 80_000, tax_rate_percent: 8.5 };

const definitionsAndCounts = async () => {
  const definitions = (await database.client.execute("SELECT type, name, sql FROM sqlite_master ORDER BY name")).rows.map((row) => ({ ...row }));
  const counts = await Promise.all(definitions.filter(({ type }) => type === "table").map(async ({ name }) =>
    [name, Number((await database.client.execute(`SELECT COUNT(*) AS n FROM "${name}"`)).rows[0].n)]));
  const warsawRent = (await database.client.execute("SELECT valid_from, rent_cents, admin_fee_cents, tax_rate_percent FROM money_warsaw_rent")).rows.map((row) => ({ ...row }));
  return { definitions, counts, warsawRent };
};

async function writeBackupFile(name: string, edit: (snapshot: Record<string, any>) => void = () => {}) {
  const snapshot = await readFullSnapshot(database.client);
  edit(snapshot);
  const file = path.join(directory, name);
  writeFileSync(file, JSON.stringify(snapshot));
  return file;
}

beforeAll(async () => {
  database = await import("./index");
  await database.initializeDatabase();
  await database.client.execute("CREATE TABLE properties (id INTEGER PRIMARY KEY, title TEXT)");
  await database.client.execute("CREATE TABLE viewings (id INTEGER PRIMARY KEY, property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE)");
  await database.client.execute("CREATE TABLE cargo_boxes (id INTEGER PRIMARY KEY, title TEXT)");
  await database.client.execute("CREATE TABLE cargo_items (id INTEGER PRIMARY KEY, box_id INTEGER REFERENCES cargo_boxes(id) ON DELETE CASCADE)");
  await database.client.execute("CREATE INDEX cargo_items_by_box ON cargo_items (box_id)");
  for (const table of PRESENT) {
    await database.client.execute(`CREATE TABLE IF NOT EXISTS ${table} (id INTEGER PRIMARY KEY, title TEXT)`);
    await database.client.execute(`INSERT INTO ${table} (id) VALUES (1), (2)`);
  }
});

describe("retireOldTables", () => {
  it("drops exactly the 14 old move tables, children before the tables they point to", () => {
    expect(OLD_TABLES).toEqual([
      "viewings", "properties", "neighborhoods", "cargo_items", "cargo_boxes", "warsaw_apartment_items", "transit_logs",
      "transit_receipts", "trip_plan", "trip_overnight_stays", "trip_checkins", "milestones", "relocation_expenses", "relocation_profile",
    ]);
  });

  it("lists each old table that exists with its row count and the ones already gone, and changes nothing without --write", async () => {
    const before = await definitionsAndCounts();

    const report = await retireOldTables(database.client, { isWrite: false });

    expect(report).toEqual({ counts: Object.fromEntries(PRESENT.map((table) => [table, 2])), alreadyGone: [ALREADY_GONE], isDropped: false });
    expect(await definitionsAndCounts()).toEqual(before);
  });

  it("refuses --write without --backup and drops nothing", async () => {
    const before = await definitionsAndCounts();

    await expect(retireOldTables(database.client, { isWrite: true })).rejects.toThrow("--write needs --backup <file>");
    expect(await definitionsAndCounts()).toEqual(before);
  });

  it.each([
    ["a row count that differs from the live table", (snapshot: Record<string, any>) => {
      snapshot.tables.trip_plan.pop();
      snapshot.recordCounts.trip_plan = 1;
    }, "trip_plan: backup has 1 rows but the database has 2"],
    ["an old table missing from the file", (snapshot: Record<string, any>) => {
      delete snapshot.tables.milestones;
      delete snapshot.recordCounts.milestones;
    }, "milestones: backup has no rows for this table"],
    ["record counts that disagree with its rows", (snapshot: Record<string, any>) => {
      snapshot.recordCounts.todos = 99;
    }, "todos: file has 0 rows but recordCounts says 99"],
    ["no table definitions", (snapshot: Record<string, any>) => {
      delete snapshot.schema;
    }, "Backup file has no table definitions"],
    ["matching counts but rows that do not fit their table, so it cannot restore", (snapshot: Record<string, any>) => {
      snapshot.tables.trip_plan[0].not_a_column = 1;
    }, "trip_plan row 1 has columns that differ from the table"],
  ])("refuses a backup with %s and drops nothing", async (_name, edit, message) => {
    const backupFile = await writeBackupFile("bad.json", edit);
    const before = await definitionsAndCounts();

    await expect(retireOldTables(database.client, { isWrite: true, backupFile })).rejects.toThrow(message);
    expect(await definitionsAndCounts()).toEqual(before);
  });

  it("drops every old table that exists in one go, keeps the current tables and their rows, and does nothing on a second run", async () => {
    const backupFile = await writeBackupFile("good.json");
    const before = await definitionsAndCounts();

    const report = await retireOldTables(database.client, { isWrite: true, backupFile });

    expect(report).toEqual({ counts: Object.fromEntries(PRESENT.map((table) => [table, 2])), alreadyGone: [ALREADY_GONE], isDropped: true });
    const isOld = (name: unknown) => (OLD_TABLES as readonly string[]).includes(String(name)) || name === "cargo_items_by_box";
    const after = await definitionsAndCounts();
    expect(after.definitions).toEqual(before.definitions.filter(({ name }) => !isOld(name)));
    expect(after.counts).toEqual(before.counts.filter(([name]) => !isOld(name)));
    expect(after.counts).toContainEqual(["papers", 8]);
    expect(after.warsawRent).toEqual([PINNED_WARSAW_RENT]);

    const secondRun = await retireOldTables(database.client, { isWrite: true, backupFile });

    expect(secondRun).toEqual({ counts: {}, alreadyGone: [...OLD_TABLES], isDropped: false });
    expect(await definitionsAndCounts()).toEqual(after);
  });
});
