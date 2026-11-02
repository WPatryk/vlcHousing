// Real-file SQLite lock probe for complete_trip_save.spec.ts:90.
// Parent: node lock-probe.mjs <unmodified|repaired> [seeded-db]
// Holder: node lock-probe.mjs hold <db> <write|read> <holdMs>
import { createClient } from "@libsql/client";
import { spawn } from "node:child_process";
import { copyFileSync, mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const DATABASE_LOCK_TIMEOUT_MS = 5000;
const SERVER_HOLD_MS = 1500;
const LONGER_THAN_WAIT_MS = 7000;
const TIMING_MARGIN_MS = 200;
const TRIGGER = "CREATE TRIGGER fail_complete_trip BEFORE INSERT ON trip_overnight_stays BEGIN SELECT RAISE(ABORT, 'Synthetic interrupted save'); END";
const [, script, mode, ...rest] = process.argv;

if (mode === "hold") {
  const [databasePath, kind, holdMs] = rest;
  const holder = createClient({ url: `file:${databasePath}` });
  const transaction = await holder.transaction(kind === "write" ? "write" : "deferred");
  await transaction.execute("SELECT COUNT(*) FROM trip_overnight_stays");
  console.log("LOCKED");
  await new Promise(resolve => setTimeout(resolve, Number(holdMs)));
  await transaction.commit();
  holder.close();
  process.exit(0);
}

if (mode !== "unmodified" && mode !== "repaired") throw new Error("Usage: node lock-probe.mjs <unmodified|repaired> [seeded-db]");
const source = path.resolve(rest[0] ?? ".e2e/properties.db");
const directory = mkdtempSync(path.join(os.tmpdir(), "vlc-lock-probe-"));
const databasePath = path.join(directory, "properties.db");
copyFileSync(source, databasePath);
const url = `file:${databasePath}`;
const options = mode === "repaired" ? { url, timeout: DATABASE_LOCK_TIMEOUT_MS } : { url };

async function startHolder(kind, holdMs) {
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "hold", databasePath, kind, String(holdMs)], { stdio: ["ignore", "pipe", "inherit"] });
  const exited = new Promise(resolve => child.on("exit", resolve));
  for await (const line of createInterface({ input: child.stdout })) if (line === "LOCKED") break;
  return { exited };
}

async function attempt(kind, holdMs) {
  const client = createClient(options);
  const { exited } = await startHolder(kind, holdMs);
  const started = performance.now();
  let result;
  try {
    await client.execute(TRIGGER);
    result = { ok: true, ms: Math.round(performance.now() - started) };
  } catch (error) {
    result = { ok: false, code: error.code, ms: Math.round(performance.now() - started) };
  }
  await exited;
  await client.execute("DROP TRIGGER IF EXISTS fail_complete_trip");
  client.close();
  return result;
}

const checks = [];
function expectCase(name, result, isExpected) {
  checks.push(isExpected);
  console.log(`${isExpected ? "PASS" : "FAIL"} ${name}: ${JSON.stringify(result)}`);
}

const journal = createClient({ url });
console.log(`connection=${mode} options=${JSON.stringify({ ...options, url: "file:<tmp>/properties.db" })} journal_mode=${(await journal.execute("PRAGMA journal_mode")).rows[0].journal_mode}`);
journal.close();
for (const kind of ["write", "read"]) {
  const result = await attempt(kind, SERVER_HOLD_MS);
  expectCase(`trigger while another process holds a ${kind} lock for ${SERVER_HOLD_MS} ms`, result, result.ok && result.ms < DATABASE_LOCK_TIMEOUT_MS);
}
if (mode === "repaired") {
  const result = await attempt("write", LONGER_THAN_WAIT_MS);
  expectCase(`wait stops at ${DATABASE_LOCK_TIMEOUT_MS} ms when the lock is held for ${LONGER_THAN_WAIT_MS} ms`, result, !result.ok && result.code === "SQLITE_BUSY" && result.ms >= DATABASE_LOCK_TIMEOUT_MS - TIMING_MARGIN_MS && result.ms < LONGER_THAN_WAIT_MS);
}
console.log(`tmp_dir=${directory} (libsql keeps the file open until this process exits, so the caller deletes it)`);
console.log(`${checks.every(Boolean) ? "GREEN" : "RED"} ${path.basename(script)} ${mode}`);
process.exitCode = checks.every(Boolean) ? 0 : 1;
