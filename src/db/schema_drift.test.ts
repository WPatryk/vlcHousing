import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { getTableConfig, SQLiteTable } from "drizzle-orm/sqlite-core";
import { afterAll, expect, it, vi } from "vitest";
import * as schema from "./schema";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-drift-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "startup.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("builds the same columns at startup as schema.ts describes", async () => {
  database = await import("./index");
  await database.initializeDatabase();

  const drift: string[] = [];
  for (const table of Object.values(schema).filter((value) => value instanceof SQLiteTable)) {
    const { name, columns } = getTableConfig(table);
    const live = (await database.client.execute({ sql: "SELECT name, \"notnull\" FROM pragma_table_info(?)", args: [name] })).rows;
    const liveRequired = new Map(live.map((row) => [String(row.name), Number(row.notnull) === 1]));
    for (const column of columns) {
      if (!liveRequired.has(column.name)) drift.push(`${name}.${column.name}: missing at startup`);
      else if (!column.primary && liveRequired.get(column.name) !== column.notNull) drift.push(`${name}.${column.name}: required ${column.notNull} in schema.ts, ${liveRequired.get(column.name)} at startup`);
      liveRequired.delete(column.name);
    }
    for (const extra of liveRequired.keys()) drift.push(`${name}.${extra}: only at startup`);
  }

  expect(drift).toEqual([]);
});
