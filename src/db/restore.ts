import { readFileSync } from "node:fs";
import { createClient, type InValue } from "@libsql/client";

const quoteIdentifier = (name: string) => `"${name.replaceAll('"', '""')}"`;

export async function restoreBackup(env: Record<string, string | undefined>, backupFile: string) {
  const url = env.TURSO_DATABASE_URL;
  const authToken = env.TURSO_AUTH_TOKEN;
  if (!url) throw new Error("TURSO_DATABASE_URL is missing");
  if (!authToken) throw new Error("TURSO_AUTH_TOKEN is missing");

  const { tables, recordCounts } = JSON.parse(readFileSync(backupFile, "utf8")) as {
    tables: Record<string, Record<string, InValue>[]>;
    recordCounts: Record<string, number>;
  };
  if (Object.keys(tables).length !== Object.keys(recordCounts).length) throw new Error("tables and recordCounts list different tables");
  for (const [table, rows] of Object.entries(tables)) {
    if (rows.length !== recordCounts[table]) {
      throw new Error(`${table}: file has ${rows.length} rows but recordCounts says ${recordCounts[table]}`);
    }
  }

  const client = createClient({ url, authToken });
  try {
    const transaction = await client.transaction("write");
    try {
      for (const [table, rows] of Object.entries(tables)) {
        const columnList = await transaction.execute({ sql: "SELECT name FROM pragma_table_info(?)", args: [table] });
        if (columnList.rows.length === 0) throw new Error(`${table} is missing in the target database`);
        const targetColumns = new Set(columnList.rows.map(({ name }) => String(name)));
        const missingColumn = Object.keys(rows[0] ?? {}).find((column) => !targetColumns.has(column));
        if (missingColumn) throw new Error(`${table} has no column ${missingColumn} in the target database`);
        const existing = await transaction.execute(`SELECT COUNT(*) AS row_count FROM ${quoteIdentifier(table)}`);
        if (Number(existing.rows[0].row_count) > 0) throw new Error(`${table} already has rows; restore only into an empty database`);
      }

      await transaction.execute("PRAGMA defer_foreign_keys = ON");
      for (const [table, rows] of Object.entries(tables)) {
        for (const row of rows) {
          const columns = Object.keys(row);
          await transaction.execute({
            sql: `INSERT INTO ${quoteIdentifier(table)} (${columns.map(quoteIdentifier).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
            args: Object.values(row),
          });
        }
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
