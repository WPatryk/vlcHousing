import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { describe, expect, it } from "vitest";
import { writeBackup } from "./backup";
import { restoreBackup } from "./restore";

const SCHEMA = [
  "CREATE TABLE relocation_expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, amount REAL, note TEXT)",
  "CREATE TABLE money_accounts (id INTEGER PRIMARY KEY, name TEXT)",
];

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
    ...SCHEMA,
    "INSERT INTO relocation_expenses VALUES (1, 'Van rental', 410.5, NULL), (4, 'Cat crate', 89, 'it''s paid')",
    "INSERT INTO money_accounts VALUES (7, 'Joint')",
  ]);
  const backupFile = path.join(directory, "backup.json");
  await writeBackup(sourceEnv, backupFile);
  return { directory, sourceEnv, backupFile };
}

describe("restoreBackup", () => {
  it("restores every row of a backup into an empty database", async () => {
    const { directory, sourceEnv, backupFile } = await createBackup();
    const targetEnv = await createDatabase(directory, "target.db", SCHEMA);

    await restoreBackup(targetEnv, backupFile);

    for (const sql of ["SELECT * FROM relocation_expenses ORDER BY id", "SELECT * FROM money_accounts ORDER BY id"]) {
      expect(await readRows(targetEnv, sql)).toEqual(await readRows(sourceEnv, sql));
    }
    expect(await readRows(targetEnv, "SELECT * FROM relocation_expenses ORDER BY id")).toEqual([
      { id: 1, title: "Van rental", amount: 410.5, note: null },
      { id: 4, title: "Cat crate", amount: 89, note: "it's paid" },
    ]);
  });

  it("refuses a database that already has rows and leaves them unchanged", async () => {
    const { directory, backupFile } = await createBackup();
    const targetEnv = await createDatabase(directory, "target.db", [...SCHEMA, "INSERT INTO money_accounts VALUES (1, 'Existing')"]);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/money_accounts already has rows/);
    expect(await readRows(targetEnv, "SELECT * FROM money_accounts")).toEqual([{ id: 1, name: "Existing" }]);
    expect(await readRows(targetEnv, "SELECT COUNT(*) AS n FROM relocation_expenses")).toEqual([{ n: 0 }]);
  });

  it("refuses when a backup table is missing in the database", async () => {
    const { directory, backupFile } = await createBackup();
    const targetEnv = await createDatabase(directory, "target.db", [SCHEMA[0]]);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/money_accounts is missing/);
    expect(await readRows(targetEnv, "SELECT COUNT(*) AS n FROM relocation_expenses")).toEqual([{ n: 0 }]);
  });

  it("refuses when a backup column is missing in the database", async () => {
    const { directory, backupFile } = await createBackup();
    const targetEnv = await createDatabase(directory, "target.db", [
      "CREATE TABLE relocation_expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, amount REAL)",
      SCHEMA[1],
    ]);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/relocation_expenses has no column note/);
    expect(await readRows(targetEnv, "SELECT COUNT(*) AS n FROM money_accounts")).toEqual([{ n: 0 }]);
  });

  it("refuses a file whose record counts disagree with its rows", async () => {
    const { directory, backupFile } = await createBackup();
    const snapshot = JSON.parse(readFileSync(backupFile, "utf8"));
    snapshot.recordCounts.relocation_expenses = 3;
    writeFileSync(backupFile, JSON.stringify(snapshot));
    const targetEnv = await createDatabase(directory, "target.db", SCHEMA);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/relocation_expenses: file has 2 rows but recordCounts says 3/);
    expect(await readRows(targetEnv, "SELECT COUNT(*) AS n FROM money_accounts")).toEqual([{ n: 0 }]);
  });

  it.each(["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"])("fails when %s is missing", async (missing) => {
    const { directory, backupFile } = await createBackup();
    const env: Record<string, string> = await createDatabase(directory, "target.db", SCHEMA);
    delete env[missing];

    await expect(restoreBackup(env, backupFile)).rejects.toThrow(missing);
  });
});
