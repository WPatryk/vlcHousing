import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { describe, expect, it, vi } from "vitest";
import { writeBackup } from "./backup";
import { restoreBackup } from "./restore";

async function createDatabase(directory: string, name: string, statements: string[]) {
  const url = "file:" + path.join(directory, name);
  const client = createClient({ url });
  for (const statement of statements) await client.execute(statement);
  client.close();
  return { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: "local-test" };
}

async function readRows(env: { TURSO_DATABASE_URL: string }, sql: string) {
  const client = createClient({ url: env.TURSO_DATABASE_URL });
  try {
    return (await client.execute(sql)).rows.map((row) => ({ ...row }));
  } finally {
    client.close();
  }
}

async function createBackup() {
  const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-"));
  const sourceEnv = await createDatabase(directory, "source.db", [
    "CREATE TABLE relocation_expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, amount REAL, note TEXT, is_paid INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE money_accounts (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE)",
    "CREATE TABLE budget_lines (id INTEGER PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES money_accounts(id))",
    "CREATE INDEX budget_lines_by_account ON budget_lines (account_id)",
    "INSERT INTO relocation_expenses (id, title, amount, note) VALUES (1, 'Van rental', 410.5, NULL), (4, 'Cat crate', 89, 'it''s paid')",
    "INSERT INTO money_accounts VALUES (7, 'Joint')",
    "INSERT INTO budget_lines VALUES (2, 7)",
  ]);
  const backupFile = path.join(directory, "backup.json");
  await writeBackup(sourceEnv, backupFile);
  return { directory, sourceEnv, backupFile };
}

function editBackup(backupFile: string, edit: (snapshot: any) => void) {
  const snapshot = JSON.parse(readFileSync(backupFile, "utf8"));
  edit(snapshot);
  writeFileSync(backupFile, JSON.stringify(snapshot));
}

const USER_TABLES_SQL = "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'";

describe("restoreBackup", () => {
  it("rebuilds the source tables and rows in an empty database", async () => {
    const { directory, sourceEnv, backupFile } = await createBackup();
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    for (const sql of [
      "SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name",
      "SELECT * FROM sqlite_sequence",
      "SELECT * FROM relocation_expenses ORDER BY id",
      "SELECT * FROM money_accounts ORDER BY id",
      "SELECT * FROM budget_lines ORDER BY id",
    ]) {
      expect(await readRows(targetEnv, sql)).toEqual(await readRows(sourceEnv, sql));
    }
    expect(await readRows(targetEnv, "SELECT * FROM relocation_expenses ORDER BY id")).toEqual([
      { id: 1, title: "Van rental", amount: 410.5, note: null, is_paid: 0 },
      { id: 4, title: "Cat crate", amount: 89, note: "it's paid", is_paid: 0 },
    ]);
  });

  it("restores the shopping list and things to buy with the tables startup creates", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-shopping-"));
    vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "unused.db"));
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { createAllTables, client: unusedClient } = await import("./index");
    const sourceEnv = await createDatabase(directory, "source.db", []);
    const source = createClient({ url: sourceEnv.TURSO_DATABASE_URL });
    await createAllTables(source);
    await source.execute(`INSERT INTO shopping_items (id, name, amount, shop, created_by, created_at, updated_at, bought_at, bought_by) VALUES
      ('6f1d2c4e-1b2a-4c3d-8e9f-0a1b2c3d4e5f', 'Mleko owsiane', '2 szt.', 'Mercadona', 'Marlena', '2026-11-24T08:00:00.000Z', '2026-11-24T09:00:00.000Z', '2026-11-24T09:00:00.000Z', 'Patryk')`);
    await source.execute("INSERT INTO money_categories (id, name, sort_order) VALUES (1, 'Dom', 1)");
    await source.execute(`INSERT INTO money_expenses (id, amount_cents, category_id, spent_on, paid_by, entered_by, created_at, updated_at)
      VALUES (5, 4999, 1, '2026-11-24', 'joint', 'Patryk', '2026-11-24T10:00:00.000Z', '2026-11-24T10:00:00.000Z')`);
    await source.execute(`INSERT INTO shopping_things (id, name, price_cents, link, priority, note, created_by, created_at, updated_at, bought_expense_id) VALUES
      (3, 'Lampa', 4999, 'https://www.ikea.com/es/lampa', 'high', 'biała', 'Marlena', '2026-11-24T08:00:00.000Z', '2026-11-24T10:00:00.000Z', 5)`);
    source.close();
    unusedClient.close();
    vi.unstubAllEnvs();
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    expect(await readRows(targetEnv, "SELECT * FROM shopping_items")).toEqual([{
      id: "6f1d2c4e-1b2a-4c3d-8e9f-0a1b2c3d4e5f", name: "Mleko owsiane", amount: "2 szt.", shop: "Mercadona", created_by: "Marlena",
      created_at: "2026-11-24T08:00:00.000Z", updated_at: "2026-11-24T09:00:00.000Z", bought_at: "2026-11-24T09:00:00.000Z", bought_by: "Patryk",
    }]);
    expect(await readRows(targetEnv, "SELECT sql FROM sqlite_master WHERE name = 'shopping_items'"))
      .toEqual(await readRows(sourceEnv, "SELECT sql FROM sqlite_master WHERE name = 'shopping_items'"));
    expect(await readRows(targetEnv, "SELECT * FROM shopping_things")).toEqual([{
      id: 3, name: "Lampa", price_cents: 4999, link: "https://www.ikea.com/es/lampa", priority: "high", note: "biała", created_by: "Marlena",
      created_at: "2026-11-24T08:00:00.000Z", updated_at: "2026-11-24T10:00:00.000Z", bought_expense_id: 5,
    }]);
    expect(await readRows(targetEnv, "SELECT sql FROM sqlite_master WHERE name = 'shopping_things'"))
      .toEqual(await readRows(sourceEnv, "SELECT sql FROM sqlite_master WHERE name = 'shopping_things'"));
  });

  it("restores ideas, restaurants and films with the tables startup creates", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-ideas-"));
    vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "unused.db"));
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { createAllTables, client: unusedClient } = await import("./index");
    const sourceEnv = await createDatabase(directory, "source.db", []);
    const source = createClient({ url: sourceEnv.TURSO_DATABASE_URL });
    await createAllTables(source);
    await source.execute(`INSERT INTO ideas (id, title, type, timing, place, note, link, done_on, planned_on, planned_time, created_by, created_at, updated_at) VALUES
      (2, 'Targ w Ruzafie', 'targ', 'co sobotę', 'Mercado de Ruzafa', NULL, NULL, NULL, '2026-11-28', '10:30', 'Marlena', '2026-11-24T08:00:00.000Z', '2026-11-24T08:00:00.000Z'),
      (5, 'Albufera o zachodzie', 'wycieczka', NULL, 'https://maps.app.goo.gl/AbC123', 'weź kurtkę', 'https://albufera.example/rejs', '2026-11-22', NULL, NULL, 'Patryk', '2026-11-20T08:00:00.000Z', '2026-11-22T18:00:00.000Z')`);
    await source.execute(`INSERT INTO restaurants (id, name, cuisine, area, price, wanted_by, note, done_on, created_by, created_at, updated_at) VALUES
      (3, 'Casa Carmela', 'paella', 'Malvarrosa', 2, 'Both', 'rezerwacja', '2026-11-21', 'Patryk', '2026-11-20T08:00:00.000Z', '2026-11-21T20:00:00.000Z'),
      (4, 'Bar Ricardo', NULL, NULL, NULL, 'Marlena', NULL, NULL, 'Marlena', '2026-11-23T08:00:00.000Z', '2026-11-23T08:00:00.000Z')`);
    await source.execute(`INSERT INTO films (id, title, venue, service, wanted_by, note, done_on, created_by, created_at, updated_at) VALUES
      (6, 'Dune', 'vod', 'Max', 'Patryk', 'z napisami', NULL, 'Marlena', '2026-11-23T08:00:00.000Z', '2026-11-23T08:00:00.000Z'),
      (7, 'Paddington', 'cinema', NULL, 'Both', NULL, '2026-11-22', 'Patryk', '2026-11-20T08:00:00.000Z', '2026-11-22T21:00:00.000Z')`);
    source.close();
    unusedClient.close();
    vi.unstubAllEnvs();
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    expect(await readRows(targetEnv, "SELECT * FROM ideas ORDER BY id")).toEqual([
      { id: 2, title: "Targ w Ruzafie", type: "targ", timing: "co sobotę", place: "Mercado de Ruzafa", note: null, link: null, done_on: null,
        planned_on: "2026-11-28", planned_time: "10:30", created_by: "Marlena", created_at: "2026-11-24T08:00:00.000Z", updated_at: "2026-11-24T08:00:00.000Z" },
      { id: 5, title: "Albufera o zachodzie", type: "wycieczka", timing: null, place: "https://maps.app.goo.gl/AbC123", note: "weź kurtkę", link: "https://albufera.example/rejs",
        done_on: "2026-11-22", planned_on: null, planned_time: null, created_by: "Patryk", created_at: "2026-11-20T08:00:00.000Z", updated_at: "2026-11-22T18:00:00.000Z" },
    ]);
    expect(await readRows(targetEnv, "SELECT * FROM restaurants ORDER BY id")).toEqual([
      { id: 3, name: "Casa Carmela", cuisine: "paella", area: "Malvarrosa", price: 2, wanted_by: "Both", note: "rezerwacja", done_on: "2026-11-21",
        created_by: "Patryk", created_at: "2026-11-20T08:00:00.000Z", updated_at: "2026-11-21T20:00:00.000Z" },
      { id: 4, name: "Bar Ricardo", cuisine: null, area: null, price: null, wanted_by: "Marlena", note: null, done_on: null,
        created_by: "Marlena", created_at: "2026-11-23T08:00:00.000Z", updated_at: "2026-11-23T08:00:00.000Z" },
    ]);
    expect(await readRows(targetEnv, "SELECT * FROM films ORDER BY id")).toEqual([
      { id: 6, title: "Dune", venue: "vod", service: "Max", wanted_by: "Patryk", note: "z napisami", done_on: null,
        created_by: "Marlena", created_at: "2026-11-23T08:00:00.000Z", updated_at: "2026-11-23T08:00:00.000Z" },
      { id: 7, title: "Paddington", venue: "cinema", service: null, wanted_by: "Both", note: null, done_on: "2026-11-22",
        created_by: "Patryk", created_at: "2026-11-20T08:00:00.000Z", updated_at: "2026-11-22T21:00:00.000Z" },
    ]);
    const tableSql = "SELECT name, sql FROM sqlite_master WHERE name IN ('ideas', 'restaurants', 'films') ORDER BY name";
    expect(await readRows(targetEnv, tableSql)).toEqual(await readRows(sourceEnv, tableSql));
  });

  it("refuses a database that already has any table and leaves it unchanged", async () => {
    const { directory, backupFile } = await createBackup();
    const targetEnv = await createDatabase(directory, "target.db", ["CREATE TABLE notes (id INTEGER PRIMARY KEY)", "INSERT INTO notes VALUES (1)"]);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/restore only into an empty database/);
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([{ name: "notes" }]);
    expect(await readRows(targetEnv, "SELECT * FROM notes")).toEqual([{ id: 1 }]);
  });

  it.each([
    ["is missing a column", (row: Record<string, unknown>) => delete row.note],
    ["has an extra column", (row: Record<string, unknown>) => (row.category = "transport")],
  ])("refuses a row that %s and writes nothing", async (_kind, change) => {
    const { directory, backupFile } = await createBackup();
    editBackup(backupFile, (snapshot) => change(snapshot.tables.relocation_expenses[1]));
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/relocation_expenses row 2 has columns that differ from the table/);
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([]);
  });

  it("rolls back every table and row when an insert fails part way", async () => {
    const { directory, backupFile } = await createBackup();
    editBackup(backupFile, (snapshot) => (snapshot.tables.relocation_expenses[1].id = 1));
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow();
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([]);
  });

  it("refuses a file without table definitions, such as an older Settings download", async () => {
    const { directory, backupFile } = await createBackup();
    editBackup(backupFile, (snapshot) => delete snapshot.schema);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/has no table definitions/);
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([]);
  });

  it("refuses a file that is not valid JSON without echoing its content", async () => {
    const { directory, backupFile } = await createBackup();
    writeFileSync(backupFile, "secret-token-value");
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(new Error("Backup file is not valid JSON"));
  });

  it("refuses a file whose record counts disagree with its rows", async () => {
    const { directory, backupFile } = await createBackup();
    editBackup(backupFile, (snapshot) => (snapshot.recordCounts.relocation_expenses = 3));
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/relocation_expenses: file has 2 rows but recordCounts says 3/);
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([]);
  });

  it.each(["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"])("fails when %s is missing", async (missing) => {
    const { directory, backupFile } = await createBackup();
    const env: Record<string, string> = await createDatabase(directory, "target.db", []);
    delete env[missing];

    await expect(restoreBackup(env, backupFile)).rejects.toThrow(missing);
  });
});
