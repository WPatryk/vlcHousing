import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { buildBackupSnapshot } from "../lib/diagnostics/health";

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

export async function writeBackup(env: Record<string, string | undefined>, outFile: string) {
  const url = env.TURSO_DATABASE_URL;
  const authToken = env.TURSO_AUTH_TOKEN;
  if (!url) throw new Error("TURSO_DATABASE_URL is missing");
  if (!authToken) throw new Error("TURSO_AUTH_TOKEN is missing");

  const client = createClient({ url, authToken });
  const transaction = await client.transaction("read");
  const tables: Record<string, Record<string, unknown>[]> = {};
  try {
    const list = await transaction.execute(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name NOT LIKE 'libsql\\_%' ESCAPE '\\' AND name NOT LIKE '\\_litestream%' ESCAPE '\\' ORDER BY name"
    );
    if (list.rows.length === 0) throw new Error("Database has no tables");

    for (const { name } of list.rows) {
      const table = String(name);
      const result = await transaction.execute(`SELECT * FROM ${quote(table)}`);
      const count = await transaction.execute(`SELECT COUNT(*) AS n FROM ${quote(table)}`);
      if (result.rows.length !== Number(count.rows[0].n)) {
        throw new Error(`${table}: read ${result.rows.length} rows but COUNT(*) is ${count.rows[0].n}`);
      }
      tables[table] = result.rows.map((row) => Object.fromEntries(result.columns.map((column, i) => [column, row[i]])));
    }
  } finally {
    transaction.close();
    client.close();
  }

  const snapshot = buildBackupSnapshot(tables, url);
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
      console.error(`Backup failed: ${error instanceof Error ? error.message : error}`);
      process.exitCode = 1;
    });
}
