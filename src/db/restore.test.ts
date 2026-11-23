import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { describe, expect, it } from "vitest";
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
