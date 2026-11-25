import type { Client, Transaction } from "@libsql/client";
import { restoreBackup } from "./restore";

// Children before the tables they reference, so a database that enforces foreign keys drops them cleanly.
export const OLD_TABLES = [
  "viewings", "properties", "neighborhoods", "cargo_items", "cargo_boxes", "warsaw_apartment_items", "transit_logs",
  "transit_receipts", "trip_plan", "trip_overnight_stays", "trip_checkins", "milestones", "relocation_expenses", "relocation_profile",
] as const;

/**
 * Counts the old tables that still exist and, with isWrite, drops them all in one transaction.
 * A backup file, required for isWrite, must restore in full and hold each existing old table with its live row count.
 */
export async function retireOldTables(client: Client, { isWrite, backupFile }: { isWrite: boolean; backupFile?: string }) {
  if (isWrite && !backupFile) throw new Error("--write needs --backup <file>");
  const backupCounts = backupFile ? await restoreIntoScratchDatabase(backupFile) : undefined;

  const transaction = await client.transaction(isWrite ? "write" : "read");
  try {
    const existing = new Set((await transaction.execute("SELECT name FROM sqlite_master WHERE type = 'table'")).rows.map(({ name }) => String(name)));
    const counts = await countRows(transaction, OLD_TABLES.filter((name) => existing.has(name)));
    if (backupCounts) assertBackupHolds(backupCounts, counts);
    const isDropped = isWrite && Object.keys(counts).length > 0;
    for (const table of isDropped ? Object.keys(counts) : []) await transaction.execute(`DROP TABLE "${table}"`);
    await transaction.commit();
    return { counts, alreadyGone: OLD_TABLES.filter((name) => !existing.has(name)), isDropped };
  } finally {
    transaction.close();
  }
}

async function countRows(transaction: Transaction, tables: string[]) {
  const counts: Record<string, number> = {};
  for (const table of tables) {
    counts[table] = Number((await transaction.execute(`SELECT COUNT(*) AS row_count FROM "${table}"`)).rows[0].row_count);
  }
  return counts;
}

// The undo is a restore, so the file must restore in full (into a throwaway in-memory database) before anything is dropped.
const restoreIntoScratchDatabase = (backupFile: string) =>
  restoreBackup({ TURSO_DATABASE_URL: ":memory:", TURSO_AUTH_TOKEN: "local" }, backupFile);

function assertBackupHolds(backupCounts: Record<string, number>, counts: Record<string, number>) {
  for (const [table, count] of Object.entries(counts)) {
    if (!(table in backupCounts)) throw new Error(`${table}: backup has no rows for this table`);
    if (backupCounts[table] !== count) throw new Error(`${table}: backup has ${backupCounts[table]} rows but the database has ${count}`);
  }
}

async function main(args: string[]) {
  const backupAt = args.indexOf("--backup");
  const backupFile = backupAt === -1 ? undefined : args[backupAt + 1];
  const { client } = await import("./index");
  try {
    const { counts, alreadyGone, isDropped } = await retireOldTables(client, { isWrite: args.includes("--write"), backupFile });
    for (const [table, count] of Object.entries(counts)) console.log(`${table}: ${count}`);
    if (alreadyGone.length) console.log(`Already gone: ${alreadyGone.join(", ")}`);
    if (Object.keys(counts).length === 0) console.log("Nothing to drop: every old table is already gone.");
    else console.log(isDropped ? `Dropped ${Object.keys(counts).length} tables.` : "Dry run: nothing dropped. Add --write --backup <file> to drop them.");
  } finally {
    client.close();
  }
}

if (process.argv[1]?.endsWith("retire_old_tables.ts")) {
  main(process.argv.slice(2)).catch((error) => {
    // Driver errors can carry the server's response text, so only their code reaches the log.
    const reason = error?.code ?? (error instanceof Error ? error.message : "unknown error");
    console.error(`Retiring old tables failed: ${reason}`);
    process.exitCode = 1;
  });
}
