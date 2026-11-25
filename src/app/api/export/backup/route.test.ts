import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { NextRequest } from "next/server";
import { afterAll, expect, it, vi } from "vitest";
import { restoreBackup } from "@/db/restore";
import { AUTH_COOKIE_NAME, signCookie } from "@/lib/auth";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-settings-backup-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "source.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("CALENDAR_TOKEN", "test-token");
vi.stubEnv("SESSION_SECRET", "test-session-secret-at-least-32-characters");
let database: typeof import("@/db");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

async function readEveryTable(client: { execute: typeof database.client.execute }) {
  const master = (await client.execute("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name")).rows;
  const tables: Record<string, unknown[]> = {};
  for (const { type, name } of master) {
    if (type === "table") tables[String(name)] = (await client.execute(`SELECT * FROM "${name}" ORDER BY rowid`)).rows.map((row) => ({ ...row }));
  }
  return { master: master.map((row) => ({ ...row })), tables };
}

it("restores the Settings download into an empty database with every row equal", async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  await database.client.batch([
    "INSERT INTO money_expenses (id, amount_cents, category_id, spent_on, note, paid_by, entered_by, is_deleted, deleted_at, created_at, updated_at) VALUES (1, 4235, 2, '2027-01-03', 'Mercadona', 'joint', 'Patryk', 0, NULL, '2027-01-03T10:00:00Z', '2027-01-03T10:00:00Z'), (2, 1999, 3, '2027-01-04', NULL, 'Marlena', 'Marlena', 1, '2027-01-05T08:00:00Z', '2027-01-04T09:00:00Z', '2027-01-05T08:00:00Z')",
    `INSERT INTO money_expense_changes (expense_id, changed_by, changed_at, action, old_values, new_values) VALUES (1, 'Patryk', '2027-01-03T10:00:00Z', 'add', NULL, '{"amountCents":4235}'), (2, 'Marlena', '2027-01-05T08:00:00Z', 'delete', '{"isDeleted":false}', '{"isDeleted":true}')`,
    "INSERT INTO money_plan (month, category_id, amount_cents) VALUES ('2027-01', 2, 60000)",
    "INSERT INTO money_income_entries (month, person, gross_cents, currency, exchange_rate, costs_cents, social_zus_cents) VALUES ('2027-01', 'Patryk', 500000, 'EUR', 4.2611, 0, 0)",
    "INSERT INTO money_income_split (id, basis) VALUES (1, 'lastMonth')",
    "INSERT INTO money_paybacks (paid_on, paid_by, amount_cents, currency, note, entered_by, is_deleted, deleted_at, created_at, client_request_id) VALUES ('2027-01-10', 'Marlena', 900000, 'PLN', 'BLIK', 'Marlena', 0, NULL, '2027-01-10T10:00:00Z', NULL)",
    `INSERT INTO money_settle_changes (kind, row_id, changed_by, changed_at, action, old_values, new_values) VALUES ('payback', 1, 'Patryk', '2027-01-11T09:00:00Z', 'edit', '{"amountCents":900000}', '{"amountCents":950000}')`,
    "INSERT INTO money_history (month, category_id, amount_cents) VALUES ('2024-05', 2, 123456)",
    "INSERT INTO money_closed_months (month, basis, month_count, patryk_average_net_cents, marlena_average_net_cents, patryk_share, marlena_share, closed_by, closed_at) VALUES ('2027-02', 'lastMonth', 1, 1500000, 500000, 0.75, 0.25, 'Marlena', '2027-02-01T09:00:00Z')",
    "INSERT INTO todos (id, title, assigned_to, due_on, repeat, repeat_anchor_on, note, done_at, created_by, created_at, updated_at) VALUES (1, 'Czynsz', 'Both', '2027-02-28', 'monthly', '2027-01-31', 'Przelew', NULL, 'Patryk', '2027-01-01T10:00:00Z', '2027-02-01T10:00:00Z')",
    "INSERT INTO todo_items (todo_id, title, is_done, created_by, created_at) VALUES (1, 'Sprawdzić kwotę', 1, 'Marlena', '2027-01-02T10:00:00Z')",
    "INSERT INTO events (title, date, start_time, assigned_to, note, repeat, reminder, created_by, created_at, updated_at) VALUES ('Weterynarz', '2027-01-15', '18:30', 'Marlena', NULL, 'yearly', '7d', 'Marlena', '2027-01-01T10:00:00Z', '2027-01-01T10:00:00Z')",
  ], "write");
  const { GET } = await import("./route");

  const response = await GET(new NextRequest("http://localhost/api/export/backup", { headers: { cookie: `${AUTH_COOKIE_NAME}=${await signCookie("Patryk")}` } }));
  const backupFile = path.join(directory, "download.json");
  writeFileSync(backupFile, await response.text());
  const targetUrl = "file:" + path.join(directory, "target.db");
  await restoreBackup({ TURSO_DATABASE_URL: targetUrl, TURSO_AUTH_TOKEN: "local-test" }, backupFile);

  const target = createClient({ url: targetUrl });
  try {
    const source = await readEveryTable(database.client);
    expect(source.tables.money_expenses).toHaveLength(2);
    const incomeTables = ["money_income_setups", "money_income_entries", "money_income_split", "money_warsaw_rent", "money_closed_months"];
    expect(incomeTables.map((table) => source.tables[table].length)).toEqual([2, 1, 1, 1, 1]);
    expect(source.tables.money_paybacks).toEqual([expect.objectContaining({ paid_by: "Marlena", amount_cents: 900000, currency: "PLN", note: "BLIK" })]);
    expect(source.tables.money_settle_changes).toEqual([expect.objectContaining({ kind: "payback", row_id: 1, action: "edit" })]);
    expect(source.tables.todos).toEqual([expect.objectContaining({ title: "Czynsz", repeat_anchor_on: "2027-01-31" })]);
    expect(source.tables.todo_items).toEqual([expect.objectContaining({ todo_id: 1, title: "Sprawdzić kwotę", is_done: 1 })]);
    expect(source.tables.events).toEqual([expect.objectContaining({ title: "Weterynarz", start_time: "18:30", reminder: "7d" })]);
    expect(await readEveryTable(target)).toEqual(source);
  } finally {
    target.close();
  }
});

it("refuses the calendar key, so only a signed-in partner can download the backup", async () => {
  const { GET } = await import("./route");

  const response = await GET(new NextRequest("http://localhost/api/export/backup?token=test-token"));

  expect(response.status).toBe(401);
});
