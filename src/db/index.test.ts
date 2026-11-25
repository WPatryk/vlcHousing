import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { afterAll, expect, it, vi } from "vitest";
const directory = mkdtempSync(path.join(tmpdir(), "vlc-schema-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "old.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });
it("upgrades an older local table without losing real household rows", async () => {
  database = await import("./index");
  await database.client.execute("CREATE TABLE money_paybacks (id INTEGER PRIMARY KEY, paid_on TEXT, amount_cents INTEGER)");
  await database.client.execute("INSERT INTO money_paybacks (id, paid_on, amount_cents) VALUES (27, '2026-11-20', 120000)");
  await database.initializeDatabase();
  await database.initializeDatabase();
  expect((await database.client.execute("SELECT id, paid_on, amount_cents, updated_at FROM money_paybacks")).rows).toEqual([expect.objectContaining({ id: 27, paid_on: "2026-11-20", amount_cents: 120000, updated_at: "" })]);
});
it("waits for another connection's write lock instead of failing the page load", async () => {
  const LOCK_HOLD_MS = 300;
  const { client } = await import("./index");
  const holder = spawn(process.execPath, ["-e", `
    const { createClient } = require("@libsql/client");
    (async () => {
      const database = createClient({ url: "file:" + process.env.E2E_DATABASE_PATH });
      await database.execute("BEGIN EXCLUSIVE");
      process.stdout.write("locked");
      await new Promise(resolve => setTimeout(resolve, ${LOCK_HOLD_MS}));
      await database.execute("COMMIT");
      database.close();
    })();
  `], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise(resolve => holder.stdout.once("data", resolve));
  await expect(client.execute("SELECT COUNT(*) AS count FROM money_paybacks")).resolves.toBeDefined();
});
it("runs database setup for page loads that start together one at a time", async () => {
  const { initializeDatabase } = await import("./index");
  await expect(Promise.all([initializeDatabase(), initializeDatabase()])).resolves.toBeDefined();
});
