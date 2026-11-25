import { readFileSync } from "node:fs";
import { createClient, type InValue } from "@libsql/client";
import { USER_OBJECT_FILTER } from "./backup";

const quoteIdentifier = (name: string) => `"${name.replaceAll('"', '""')}"`;

type BackupFile = {
  schema?: string[];
  tables: Record<string, Record<string, InValue>[]>;
  recordCounts: Record<string, number>;
};

/** Reads a backup file and refuses one that restoreBackup could not load in full. */
export function readCheckedBackup(backupFile: string) {
  let backup: BackupFile;
  try {
    backup = JSON.parse(readFileSync(backupFile, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error("Backup file is not valid JSON");
    throw error;
  }
  const { schema, tables, recordCounts } = backup;
  if (!schema?.length) throw new Error("Backup file has no table definitions; it was made by an older version of the app");
  if (Object.keys(tables).length === 0) throw new Error("Backup file has no tables");
  if (Object.keys(tables).length !== Object.keys(recordCounts).length) throw new Error("tables and recordCounts list different tables");
  for (const [table, rows] of Object.entries(tables)) {
    if (rows.length !== recordCounts[table]) {
      throw new Error(`${table}: file has ${rows.length} rows but recordCounts says ${recordCounts[table]}`);
    }
  }
  if (Object.values(recordCounts).every((count) => count === 0)) throw new Error("Backup file holds 0 rows in total");
  return { schema, tables, recordCounts };
}

export async function restoreBackup(env: Record<string, string | undefined>, backupFile: string) {
  const url = env.TURSO_DATABASE_URL;
  const authToken = env.TURSO_AUTH_TOKEN;
  if (!url) throw new Error("TURSO_DATABASE_URL is missing");
  if (!authToken) throw new Error("TURSO_AUTH_TOKEN is missing");

  const { schema, tables, recordCounts } = readCheckedBackup(backupFile);
  const client = createClient({ url, authToken });
  try {
    const transaction = await client.transaction("write");
    try {
      const existing = await transaction.execute(`SELECT name FROM sqlite_master WHERE type = 'table' AND ${USER_OBJECT_FILTER}`);
      if (existing.rows.length > 0) throw new Error("Target database already has tables; restore only into an empty database");

      for (const statement of schema) await transaction.execute(statement);
      await transaction.execute("PRAGMA defer_foreign_keys = ON");
      for (const [table, rows] of Object.entries(tables)) {
        const columnList = await transaction.execute({ sql: "SELECT name FROM pragma_table_info(?)", args: [table] });
        const columns = columnList.rows.map(({ name }) => String(name));
        const sortedColumns = JSON.stringify([...columns].sort());
        const insertSql = `INSERT INTO ${quoteIdentifier(table)} (${columns.map(quoteIdentifier).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
        for (const [index, row] of rows.entries()) {
          if (JSON.stringify(Object.keys(row).sort()) !== sortedColumns) {
            throw new Error(`${table} row ${index + 1} has columns that differ from the table`);
          }
          await transaction.execute({ sql: insertSql, args: columns.map((column) => row[column]) });
        }
      }
      for (const table of Object.keys(tables)) {
        const count = await transaction.execute(`SELECT COUNT(*) AS row_count FROM ${quoteIdentifier(table)}`);
        if (Number(count.rows[0].row_count) !== recordCounts[table]) {
          throw new Error(`${table}: restored ${count.rows[0].row_count} rows but recordCounts says ${recordCounts[table]}`);
        }
      }
      await transaction.commit();
    } finally {
      transaction.close();
    }
  } finally {
    client.close();
  }
  return recordCounts;
}

if (process.argv[1]?.endsWith("restore.ts")) {
  const backupFile = process.argv[2];
  if (!backupFile) throw new Error("Usage: tsx src/db/restore.ts <backup.json>");
  restoreBackup(process.env, backupFile)
    .then((counts) => {
      for (const [table, count] of Object.entries(counts)) console.log(`${table}: ${count}`);
      console.log(`Restored ${backupFile}`);
    })
    .catch((error) => {
      // Driver errors can carry the server's response text, so only their code reaches the log.
      const reason = error?.code ?? (error instanceof Error ? error.message : "unknown error");
      console.error(`Restore failed: ${reason}`);
      process.exitCode = 1;
    });
}
