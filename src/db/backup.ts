import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient, type Client, type Value } from "@libsql/client";
import { buildBackupSnapshot } from "../lib/diagnostics/health";

export const USER_OBJECT_FILTER = `
  name NOT LIKE 'sqlite\\_%' ESCAPE '\\'
  AND name NOT LIKE 'libsql\\_%' ESCAPE '\\'
  AND name NOT LIKE '\\_litestream%' ESCAPE '\\'`;

const quoteIdentifier = (name: string) => `"${name.replaceAll('"', '""')}"`;

const isJsonSafe = (value: Value) =>
  !(value instanceof ArrayBuffer) && !(typeof value === "number" && !Number.isFinite(value));

export async function readFullSnapshot(client: Client, url?: string) {
  const tables: Record<string, Record<string, Value>[]> = {};
  const transaction = await client.transaction("read");
  try {
    const tableList = await transaction.execute(`SELECT name FROM sqlite_master WHERE type = 'table' AND ${USER_OBJECT_FILTER} ORDER BY name`);
    if (tableList.rows.length === 0) throw new Error("Database has no tables");

    for (const { name } of tableList.rows) {
      const table = String(name);
      const result = await transaction.execute(`SELECT * FROM ${quoteIdentifier(table)}`);
      const count = await transaction.execute(`SELECT COUNT(*) AS row_count FROM ${quoteIdentifier(table)}`);
      const expectedRows = Number(count.rows[0].row_count);
      if (result.rows.length !== expectedRows) {
        throw new Error(`${table}: read ${result.rows.length} rows but COUNT(*) is ${expectedRows}`);
      }
      if (result.rows.some((row) => !Array.from(row).every(isJsonSafe))) {
        throw new Error(`${table} holds binary or infinite values that JSON cannot store`);
      }
      tables[table] = result.rows.map((row) => Object.fromEntries(result.columns.map((column, i) => [column, row[i]])));
    }
    const schemaList = await transaction.execute(
      `SELECT sql FROM sqlite_master WHERE type IN ('table', 'index') AND sql IS NOT NULL AND ${USER_OBJECT_FILTER} ORDER BY type DESC, name`,
    );
    const schema = schemaList.rows.map(({ sql }) => String(sql));
    await transaction.commit();
    return { ...buildBackupSnapshot(tables, url), schema };
  } finally {
    transaction.close();
  }
}

export async function writeBackup(env: Record<string, string | undefined>, outFile: string) {
  const url = env.TURSO_DATABASE_URL;
  const authToken = env.TURSO_AUTH_TOKEN;
  if (!url) throw new Error("TURSO_DATABASE_URL is missing");
  if (!authToken) throw new Error("TURSO_AUTH_TOKEN is missing");

  const client = createClient({ url, authToken });
  const snapshot = await readFullSnapshot(client, url).finally(() => client.close());
  const total = Object.values(snapshot.recordCounts).reduce((sum, n) => sum + n, 0);
  if (total === 0) throw new Error("Backup holds 0 rows in total");

  mkdirSync(path.dirname(outFile), { recursive: true });
  writeFileSync(outFile, JSON.stringify(snapshot, null, 2));
  return snapshot.recordCounts;
}

if (process.argv[1]?.endsWith("backup.ts")) {
  const outFile = process.argv[2];
  if (!outFile) throw new Error("Usage: tsx src/db/backup.ts <output.json>");
  writeBackup(process.env, outFile)
    .then((counts) => {
      for (const [table, count] of Object.entries(counts)) console.log(`${table}: ${count}`);
      console.log(`Backup written to ${outFile}`);
    })
    .catch((error) => {
      // Driver errors can carry the server's response text, so only their code reaches the log.
      const reason = error?.code ?? (error instanceof Error ? error.message : "unknown error");
      console.error(`Backup failed: ${reason}`);
      process.exitCode = 1;
    });
}
