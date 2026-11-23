import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { describe, expect, it } from "vitest";
import { writeBackup } from "./backup";

async function createDatabase(statements: string[]) {
  const directory = mkdtempSync(path.join(tmpdir(), "vlc-backup-"));
  const url = "file:" + path.join(directory, "source.db");
  const client = createClient({ url });
  for (const statement of statements) await client.execute(statement);
  client.close();
  return { url, outFile: path.join(directory, "backup.json") };
}

describe("writeBackup", () => {
  it("copies every table with its rows, counts and table definitions", async () => {
    const { url, outFile } = await createDatabase([
      "CREATE TABLE relocation_expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, amount REAL)",
      "INSERT INTO relocation_expenses VALUES (1, 'Van rental', 410.5), (2, 'Cat crate', 89)",
      "CREATE TABLE money_accounts (id INTEGER PRIMARY KEY, name TEXT UNIQUE)",
      "CREATE INDEX money_accounts_by_name ON money_accounts (name)",
      "INSERT INTO money_accounts VALUES (7, 'Joint')",
      "CREATE TABLE neighborhoods (id INTEGER PRIMARY KEY)",
    ]);

    await writeBackup({ TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: "local-test" }, outFile);

    const snapshot = JSON.parse(readFileSync(outFile, "utf8"));
    expect(snapshot.recordCounts).toEqual({ money_accounts: 1, neighborhoods: 0, relocation_expenses: 2 });
    expect(snapshot.tables.relocation_expenses).toEqual([
      { id: 1, title: "Van rental", amount: 410.5 },
      { id: 2, title: "Cat crate", amount: 89 },
    ]);
    expect(snapshot.schema).toEqual([
      "CREATE TABLE money_accounts (id INTEGER PRIMARY KEY, name TEXT UNIQUE)",
      "CREATE TABLE neighborhoods (id INTEGER PRIMARY KEY)",
      "CREATE TABLE relocation_expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, amount REAL)",
      "CREATE INDEX money_accounts_by_name ON money_accounts (name)",
    ]);
  });

  it("fails and writes nothing when the database has no tables", async () => {
    const { url, outFile } = await createDatabase([]);

    await expect(writeBackup({ TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: "local-test" }, outFile)).rejects.toThrow(/no tables/);
    expect(existsSync(outFile)).toBe(false);
  });

  it("fails and writes nothing when every table is empty", async () => {
    const { url, outFile } = await createDatabase([
      "CREATE TABLE relocation_expenses (id INTEGER PRIMARY KEY)",
      "CREATE TABLE milestones (id INTEGER PRIMARY KEY)",
    ]);

    await expect(writeBackup({ TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: "local-test" }, outFile)).rejects.toThrow(/0 rows/);
    expect(existsSync(outFile)).toBe(false);
  });

  it.each([
    ["binary", "X'0102'"],
    ["infinite", "9e999"],
  ])("fails and writes nothing when a table holds a %s value", async (_kind, sqlValue) => {
    const { url, outFile } = await createDatabase([
      "CREATE TABLE attachments (id INTEGER PRIMARY KEY, content)",
      `INSERT INTO attachments VALUES (1, ${sqlValue})`,
    ]);

    await expect(writeBackup({ TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: "local-test" }, outFile)).rejects.toThrow(/JSON cannot store/);
    expect(existsSync(outFile)).toBe(false);
  });

  it("fails and writes nothing when the database cannot be opened", async () => {
    const { outFile } = await createDatabase([]);
    const url = "file:" + path.join(path.dirname(outFile), "missing-folder", "source.db");

    await expect(writeBackup({ TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: "local-test" }, outFile)).rejects.toThrow();
    expect(existsSync(outFile)).toBe(false);
  });

  it.each(["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"])("fails when %s is missing", async (missing) => {
    const { url, outFile } = await createDatabase(["CREATE TABLE milestones (id INTEGER PRIMARY KEY)", "INSERT INTO milestones VALUES (1)"]);
    const env: Record<string, string> = { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: "local-test" };
    delete env[missing];

    await expect(writeBackup(env, outFile)).rejects.toThrow(missing);
    expect(existsSync(outFile)).toBe(false);
  });
});
