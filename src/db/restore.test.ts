import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { describe, expect, it, vi } from "vitest";
import { writeBackup } from "./backup";
import { restoreBackup } from "./restore";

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
    "CREATE TABLE shopping_things (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, amount REAL, note TEXT, is_paid INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE money_accounts (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE)",
    "CREATE TABLE budget_lines (id INTEGER PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES money_accounts(id))",
    "CREATE INDEX budget_lines_by_account ON budget_lines (account_id)",
    "INSERT INTO shopping_things (id, title, amount, note) VALUES (1, 'Van rental', 410.5, NULL), (4, 'Cat crate', 89, 'it''s paid')",
    "INSERT INTO money_accounts VALUES (7, 'Joint')",
    "INSERT INTO budget_lines VALUES (2, 7)",
  ]);
  const backupFile = path.join(directory, "backup.json");
  await writeBackup(sourceEnv, backupFile);
  return { directory, sourceEnv, backupFile };
}

function editBackup(backupFile: string, edit: (snapshot: any) => void) {
  const snapshot = JSON.parse(readFileSync(backupFile, "utf8"));
  edit(snapshot);
  writeFileSync(backupFile, JSON.stringify(snapshot));
}

const USER_TABLES_SQL = "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'";

describe("restoreBackup", () => {
  it("rebuilds the source tables and rows in an empty database", async () => {
    const { directory, sourceEnv, backupFile } = await createBackup();
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    for (const sql of [
      "SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name",
      "SELECT * FROM sqlite_sequence",
      "SELECT * FROM shopping_things ORDER BY id",
      "SELECT * FROM money_accounts ORDER BY id",
      "SELECT * FROM budget_lines ORDER BY id",
    ]) {
      expect(await readRows(targetEnv, sql)).toEqual(await readRows(sourceEnv, sql));
    }
    expect(await readRows(targetEnv, "SELECT * FROM shopping_things ORDER BY id")).toEqual([
      { id: 1, title: "Van rental", amount: 410.5, note: null, is_paid: 0 },
      { id: 4, title: "Cat crate", amount: 89, note: "it's paid", is_paid: 0 },
    ]);
  });

  it("restores the shopping list and things to buy with the tables startup creates", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-shopping-"));
    vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "unused.db"));
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { createAllTables, client: unusedClient } = await import("./index");
    const sourceEnv = await createDatabase(directory, "source.db", []);
    const source = createClient({ url: sourceEnv.TURSO_DATABASE_URL });
    await createAllTables(source);
    await source.execute(`INSERT INTO shopping_items (id, name, amount, shop, created_by, created_at, updated_at, bought_at, bought_by) VALUES
      ('6f1d2c4e-1b2a-4c3d-8e9f-0a1b2c3d4e5f', 'Mleko owsiane', '2 szt.', 'Mercadona', 'Marlena', '2026-11-24T08:00:00.000Z', '2026-11-24T09:00:00.000Z', '2026-11-24T09:00:00.000Z', 'Patryk')`);
    await source.execute("INSERT INTO money_categories (id, name, sort_order) VALUES (1, 'Dom', 1)");
    await source.execute(`INSERT INTO money_expenses (id, amount_cents, category_id, spent_on, paid_by, entered_by, created_at, updated_at)
      VALUES (5, 4999, 1, '2026-11-24', 'joint', 'Patryk', '2026-11-24T10:00:00.000Z', '2026-11-24T10:00:00.000Z')`);
    await source.execute(`INSERT INTO shopping_things (id, name, price_cents, link, priority, note, created_by, created_at, updated_at, bought_expense_id) VALUES
      (3, 'Lampa', 4999, 'https://www.ikea.com/es/lampa', 'high', 'biała', 'Marlena', '2026-11-24T08:00:00.000Z', '2026-11-24T10:00:00.000Z', 5)`);
    source.close();
    unusedClient.close();
    vi.unstubAllEnvs();
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    expect(await readRows(targetEnv, "SELECT * FROM shopping_items")).toEqual([{
      id: "6f1d2c4e-1b2a-4c3d-8e9f-0a1b2c3d4e5f", name: "Mleko owsiane", amount: "2 szt.", shop: "Mercadona", created_by: "Marlena",
      created_at: "2026-11-24T08:00:00.000Z", updated_at: "2026-11-24T09:00:00.000Z", bought_at: "2026-11-24T09:00:00.000Z", bought_by: "Patryk",
    }]);
    expect(await readRows(targetEnv, "SELECT sql FROM sqlite_master WHERE name = 'shopping_items'"))
      .toEqual(await readRows(sourceEnv, "SELECT sql FROM sqlite_master WHERE name = 'shopping_items'"));
    expect(await readRows(targetEnv, "SELECT * FROM shopping_things")).toEqual([{
      id: 3, name: "Lampa", price_cents: 4999, link: "https://www.ikea.com/es/lampa", priority: "high", note: "biała", created_by: "Marlena",
      created_at: "2026-11-24T08:00:00.000Z", updated_at: "2026-11-24T10:00:00.000Z", bought_expense_id: 5,
    }]);
    expect(await readRows(targetEnv, "SELECT sql FROM sqlite_master WHERE name = 'shopping_things'"))
      .toEqual(await readRows(sourceEnv, "SELECT sql FROM sqlite_master WHERE name = 'shopping_things'"));
  });

  it("restores the procedures and their documents lists with the tables startup creates", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-papers-"));
    vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "unused.db"));
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { createAllTables, client: unusedClient } = await import("./index");
    const sourceEnv = await createDatabase(directory, "source.db", []);
    const source = createClient({ url: sourceEnv.TURSO_DATABASE_URL });
    await createAllTables(source);
    await source.execute(`INSERT INTO papers (id, title, kind, assigned_to, done_at, deadline_on, appointment_on, appointment_time, appointment_address, appointment_link, note, created_by, created_at, updated_at) VALUES
      (3, 'Padrón (zameldowanie)', 'padron', 'Patryk', NULL, '2026-12-19', '2026-11-27', '12:30', 'Junta Marítim, C/ Barraca 53, València', 'https://sede.valencia.es', 'kopie!', 'Patryk', '2026-11-25T08:00:00.000Z', '2026-11-25T09:00:00.000Z')`);
    await source.execute("INSERT INTO paper_items (id, paper_id, title, is_done, created_by, created_at) VALUES (9, 3, 'Kopia DNI/NIE wynajmującego', 1, 'Marlena', '2026-11-25T08:30:00.000Z')");
    source.close();
    unusedClient.close();
    vi.unstubAllEnvs();
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    expect(await readRows(targetEnv, "SELECT * FROM papers")).toEqual([{
      id: 3, title: "Padrón (zameldowanie)", kind: "padron", assigned_to: "Patryk", done_at: null, deadline_on: "2026-12-19", appointment_on: "2026-11-27", appointment_time: "12:30",
      appointment_address: "Junta Marítim, C/ Barraca 53, València", appointment_link: "https://sede.valencia.es", note: "kopie!", created_by: "Patryk",
      created_at: "2026-11-25T08:00:00.000Z", updated_at: "2026-11-25T09:00:00.000Z",
    }]);
    expect(await readRows(targetEnv, "SELECT * FROM paper_items")).toEqual([
      { id: 9, paper_id: 3, title: "Kopia DNI/NIE wynajmującego", is_done: 1, created_by: "Marlena", created_at: "2026-11-25T08:30:00.000Z" },
    ]);
    for (const table of ["papers", "paper_items"]) {
      expect(await readRows(targetEnv, `SELECT sql FROM sqlite_master WHERE name = '${table}'`)).toEqual(await readRows(sourceEnv, `SELECT sql FROM sqlite_master WHERE name = '${table}'`));
    }
  });

  it("restores the cat, the flight date and the steps counted from it with the tables startup creates", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-pets-"));
    vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "unused.db"));
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { createAllTables, client: unusedClient } = await import("./index");
    const sourceEnv = await createDatabase(directory, "source.db", []);
    const source = createClient({ url: sourceEnv.TURSO_DATABASE_URL });
    await createAllTables(source);
    await source.execute(`INSERT INTO pets (id, name, chip_number, chip_on, rabies_on, rabies_valid_until, is_rabies_booster, created_by, created_at, updated_at) VALUES
      (2, 'Kot', '616093900000001', '2026-09-01', '2026-10-01', '2027-10-01', 1, 'Marlena', '2026-11-25T08:00:00.000Z', '2026-11-25T09:00:00.000Z')`);
    await source.execute("INSERT INTO pet_travel (id, flight_on, updated_at) VALUES (1, '2027-01-04', '2026-11-25T09:30:00.000Z')");
    await source.execute("INSERT INTO pet_transit_steps (id, step_code, title, days_from_flight, sort_order, updated_at) VALUES (5, 'pet_vet_check', 'Kontrola u weterynarza', -2, 5, '2026-11-25T10:00:00.000Z')");
    source.close();
    unusedClient.close();
    vi.unstubAllEnvs();
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    expect(await readRows(targetEnv, "SELECT * FROM pets")).toEqual([{
      id: 2, name: "Kot", chip_number: "616093900000001", chip_on: "2026-09-01", rabies_on: "2026-10-01", rabies_valid_until: "2027-10-01", is_rabies_booster: 1,
      created_by: "Marlena", created_at: "2026-11-25T08:00:00.000Z", updated_at: "2026-11-25T09:00:00.000Z",
    }]);
    expect(await readRows(targetEnv, "SELECT * FROM pet_travel")).toEqual([{ id: 1, flight_on: "2027-01-04", updated_at: "2026-11-25T09:30:00.000Z" }]);
    expect(await readRows(targetEnv, "SELECT id, step_code, days_from_flight, target_date, updated_at FROM pet_transit_steps")).toEqual([
      { id: 5, step_code: "pet_vet_check", days_from_flight: -2, target_date: null, updated_at: "2026-11-25T10:00:00.000Z" },
    ]);
    for (const table of ["pets", "pet_travel", "pet_transit_steps"]) {
      expect(await readRows(targetEnv, `SELECT sql FROM sqlite_master WHERE name = '${table}'`)).toEqual(await readRows(sourceEnv, `SELECT sql FROM sqlite_master WHERE name = '${table}'`));
    }
  });

  it("restores ideas, restaurants and films with the tables startup creates", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-ideas-"));
    vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "unused.db"));
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { createAllTables, client: unusedClient } = await import("./index");
    const sourceEnv = await createDatabase(directory, "source.db", []);
    const source = createClient({ url: sourceEnv.TURSO_DATABASE_URL });
    await createAllTables(source);
    await source.execute(`INSERT INTO ideas (id, title, type, timing, place, note, link, done_on, planned_on, planned_time, created_by, created_at, updated_at) VALUES
      (2, 'Targ w Ruzafie', 'targ', 'co sobotę', 'Mercado de Ruzafa', NULL, NULL, NULL, '2026-11-28', '10:30', 'Marlena', '2026-11-24T08:00:00.000Z', '2026-11-24T08:00:00.000Z'),
      (5, 'Albufera o zachodzie', 'wycieczka', NULL, 'https://maps.app.goo.gl/AbC123', 'weź kurtkę', 'https://albufera.example/rejs', '2026-11-22', NULL, NULL, 'Patryk', '2026-11-20T08:00:00.000Z', '2026-11-22T18:00:00.000Z')`);
    await source.execute(`INSERT INTO restaurants (id, name, cuisine, area, price, wanted_by, note, done_on, created_by, created_at, updated_at) VALUES
      (3, 'Casa Carmela', 'paella', 'Malvarrosa', 2, 'Both', 'rezerwacja', '2026-11-21', 'Patryk', '2026-11-20T08:00:00.000Z', '2026-11-21T20:00:00.000Z'),
      (4, 'Bar Ricardo', NULL, NULL, NULL, 'Marlena', NULL, NULL, 'Marlena', '2026-11-23T08:00:00.000Z', '2026-11-23T08:00:00.000Z')`);
    await source.execute(`INSERT INTO films (id, title, venue, service, wanted_by, note, done_on, created_by, created_at, updated_at) VALUES
      (6, 'Dune', 'vod', 'Max', 'Patryk', 'z napisami', NULL, 'Marlena', '2026-11-23T08:00:00.000Z', '2026-11-23T08:00:00.000Z'),
      (7, 'Paddington', 'cinema', NULL, 'Both', NULL, '2026-11-22', 'Patryk', '2026-11-20T08:00:00.000Z', '2026-11-22T21:00:00.000Z')`);
    source.close();
    unusedClient.close();
    vi.unstubAllEnvs();
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    expect(await readRows(targetEnv, "SELECT * FROM ideas ORDER BY id")).toEqual([
      { id: 2, title: "Targ w Ruzafie", type: "targ", timing: "co sobotę", place: "Mercado de Ruzafa", note: null, link: null, done_on: null,
        planned_on: "2026-11-28", planned_time: "10:30", created_by: "Marlena", created_at: "2026-11-24T08:00:00.000Z", updated_at: "2026-11-24T08:00:00.000Z" },
      { id: 5, title: "Albufera o zachodzie", type: "wycieczka", timing: null, place: "https://maps.app.goo.gl/AbC123", note: "weź kurtkę", link: "https://albufera.example/rejs",
        done_on: "2026-11-22", planned_on: null, planned_time: null, created_by: "Patryk", created_at: "2026-11-20T08:00:00.000Z", updated_at: "2026-11-22T18:00:00.000Z" },
    ]);
    expect(await readRows(targetEnv, "SELECT * FROM restaurants ORDER BY id")).toEqual([
      { id: 3, name: "Casa Carmela", cuisine: "paella", area: "Malvarrosa", price: 2, wanted_by: "Both", note: "rezerwacja", done_on: "2026-11-21",
        created_by: "Patryk", created_at: "2026-11-20T08:00:00.000Z", updated_at: "2026-11-21T20:00:00.000Z" },
      { id: 4, name: "Bar Ricardo", cuisine: null, area: null, price: null, wanted_by: "Marlena", note: null, done_on: null,
        created_by: "Marlena", created_at: "2026-11-23T08:00:00.000Z", updated_at: "2026-11-23T08:00:00.000Z" },
    ]);
    expect(await readRows(targetEnv, "SELECT * FROM films ORDER BY id")).toEqual([
      { id: 6, title: "Dune", venue: "vod", service: "Max", wanted_by: "Patryk", note: "z napisami", done_on: null,
        created_by: "Marlena", created_at: "2026-11-23T08:00:00.000Z", updated_at: "2026-11-23T08:00:00.000Z" },
      { id: 7, title: "Paddington", venue: "cinema", service: null, wanted_by: "Both", note: null, done_on: "2026-11-22",
        created_by: "Patryk", created_at: "2026-11-20T08:00:00.000Z", updated_at: "2026-11-22T21:00:00.000Z" },
    ]);
    const tableSql = "SELECT name, sql FROM sqlite_master WHERE name IN ('ideas', 'restaurants', 'films') ORDER BY name";
    expect(await readRows(targetEnv, tableSql)).toEqual(await readRows(sourceEnv, tableSql));
  });

  it("restores joint-account purchases, repayments and their change history with the tables startup creates", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-joint-"));
    vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "unused.db"));
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { createAllTables, client: unusedClient } = await import("./index");
    const sourceEnv = await createDatabase(directory, "source.db", []);
    const source = createClient({ url: sourceEnv.TURSO_DATABASE_URL });
    await createAllTables(source);
    await source.execute(`INSERT INTO money_joint_debts (id, kind, paid_on, person, amount_cents, note, entered_by, is_deleted, deleted_at, created_at, client_request_id, updated_at) VALUES
      (1, 'purchase', '2026-12-02', 'Marlena', 1977, 'Alcampo, prezenty', 'Patryk', 0, NULL, '2026-12-02T18:00:00.000Z', '5d1c7f3a-8b2e-4f6d-9a0c-1e2f3a4b5c6d', '2026-12-02T18:00:00.000Z'),
      (2, 'repayment', '2026-12-03', 'Marlena', 1977, NULL, 'Marlena', 1, '2026-12-03T09:00:00.000Z', '2026-12-03T08:00:00.000Z', NULL, '2026-12-03T09:00:00.000Z')`);
    await source.execute(`INSERT INTO money_joint_debt_changes (id, row_id, changed_by, changed_at, action, old_values, new_values) VALUES
      (4, 2, 'Marlena', '2026-12-03T09:00:00.000Z', 'delete', '{"isDeleted":false}', '{"isDeleted":true}')`);
    source.close();
    unusedClient.close();
    vi.unstubAllEnvs();
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    expect(await readRows(targetEnv, "SELECT * FROM money_joint_debts ORDER BY id")).toEqual([
      { id: 1, kind: "purchase", paid_on: "2026-12-02", person: "Marlena", amount_cents: 1977, note: "Alcampo, prezenty", entered_by: "Patryk", is_deleted: 0, deleted_at: null,
        created_at: "2026-12-02T18:00:00.000Z", client_request_id: "5d1c7f3a-8b2e-4f6d-9a0c-1e2f3a4b5c6d", updated_at: "2026-12-02T18:00:00.000Z" },
      { id: 2, kind: "repayment", paid_on: "2026-12-03", person: "Marlena", amount_cents: 1977, note: null, entered_by: "Marlena", is_deleted: 1, deleted_at: "2026-12-03T09:00:00.000Z",
        created_at: "2026-12-03T08:00:00.000Z", client_request_id: null, updated_at: "2026-12-03T09:00:00.000Z" },
    ]);
    expect(await readRows(targetEnv, "SELECT * FROM money_joint_debt_changes")).toEqual([
      { id: 4, row_id: 2, changed_by: "Marlena", changed_at: "2026-12-03T09:00:00.000Z", action: "delete", old_values: '{"isDeleted":false}', new_values: '{"isDeleted":true}' },
    ]);
    const tableSql = "SELECT name, sql FROM sqlite_master WHERE name IN ('money_joint_debts', 'money_joint_debt_changes') ORDER BY name";
    expect(await readRows(targetEnv, tableSql)).toEqual(await readRows(sourceEnv, tableSql));
  });

  it("restores joint-account contribution payments, deleted ones and forwarded Warsaw rent included, and their change history with the tables startup creates", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-payments-"));
    vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "unused.db"));
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { createAllTables, client: unusedClient } = await import("./index");
    const sourceEnv = await createDatabase(directory, "source.db", []);
    const source = createClient({ url: sourceEnv.TURSO_DATABASE_URL });
    await createAllTables(source);
    await source.execute(`INSERT INTO money_contribution_payments (id, paid_on, for_month, person, amount_cents, note, entered_by, is_deleted, deleted_at, created_at, client_request_id, updated_at) VALUES
      (3, '2026-12-01', '2026-12', 'Patryk', 180000, 'przelew grudzień', 'Patryk', 0, NULL, '2026-12-01T09:00:00.000Z', '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', '2026-12-01T09:00:00.000Z'),
      (4, '2026-11-30', '2026-12', 'Marlena', 95000, NULL, 'Patryk', 1, '2026-12-02T10:00:00.000Z', '2026-11-30T20:00:00.000Z', NULL, '2026-12-02T10:00:00.000Z')`);
    await source.execute(`INSERT INTO money_contribution_payments (id, paid_on, for_month, person, amount_cents, note, entered_by, created_at, updated_at, kind, amount_pln_cents, exchange_rate) VALUES
      (5, '2026-12-05', '2026-12', 'Patryk', 82654, NULL, 'Patryk', '2026-12-05T09:00:00.000Z', '2026-12-05T09:00:00.000Z', 'warsawRent', 350000, 4.2345)`);
    await source.execute(`INSERT INTO money_contribution_payment_changes (id, row_id, changed_by, changed_at, action, old_values, new_values) VALUES
      (6, 4, 'Patryk', '2026-12-02T10:00:00.000Z', 'delete', '{"isDeleted":false}', '{"isDeleted":true}')`);
    source.close();
    unusedClient.close();
    vi.unstubAllEnvs();
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await restoreBackup(targetEnv, backupFile);

    expect(await readRows(targetEnv, "SELECT * FROM money_contribution_payments ORDER BY id")).toEqual([
      { id: 3, paid_on: "2026-12-01", for_month: "2026-12", person: "Patryk", amount_cents: 180_000, note: "przelew grudzień", entered_by: "Patryk", is_deleted: 0, deleted_at: null,
        created_at: "2026-12-01T09:00:00.000Z", client_request_id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d", updated_at: "2026-12-01T09:00:00.000Z",
        kind: "contribution", amount_pln_cents: null, exchange_rate: null },
      { id: 4, paid_on: "2026-11-30", for_month: "2026-12", person: "Marlena", amount_cents: 95_000, note: null, entered_by: "Patryk", is_deleted: 1, deleted_at: "2026-12-02T10:00:00.000Z",
        created_at: "2026-11-30T20:00:00.000Z", client_request_id: null, updated_at: "2026-12-02T10:00:00.000Z", kind: "contribution", amount_pln_cents: null, exchange_rate: null },
      { id: 5, paid_on: "2026-12-05", for_month: "2026-12", person: "Patryk", amount_cents: 82_654, note: null, entered_by: "Patryk", is_deleted: 0, deleted_at: null,
        created_at: "2026-12-05T09:00:00.000Z", client_request_id: null, updated_at: "2026-12-05T09:00:00.000Z", kind: "warsawRent", amount_pln_cents: 350_000, exchange_rate: 4.2345 },
    ]);
    expect(await readRows(targetEnv, "SELECT * FROM money_contribution_payment_changes")).toEqual([
      { id: 6, row_id: 4, changed_by: "Patryk", changed_at: "2026-12-02T10:00:00.000Z", action: "delete", old_values: '{"isDeleted":false}', new_values: '{"isDeleted":true}' },
    ]);
    const tableSql = "SELECT name, sql FROM sqlite_master WHERE name IN ('money_contribution_payments', 'money_contribution_payment_changes') ORDER BY name";
    expect(await readRows(targetEnv, tableSql)).toEqual(await readRows(sourceEnv, tableSql));
  });

  it("restores an older backup whose payments have no kind, and startup then marks them as contributions", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), "vlc-restore-old-payments-"));
    const sourceEnv = await createDatabase(directory, "source.db", [
      `CREATE TABLE money_contribution_payments (id INTEGER PRIMARY KEY AUTOINCREMENT, paid_on TEXT NOT NULL, for_month TEXT NOT NULL,
        person TEXT NOT NULL CHECK (person IN ('Patryk', 'Marlena')), amount_cents INTEGER NOT NULL, note TEXT, entered_by TEXT NOT NULL CHECK (entered_by IN ('Patryk', 'Marlena')),
        is_deleted INTEGER NOT NULL DEFAULT 0, deleted_at TEXT, created_at TEXT NOT NULL, client_request_id TEXT UNIQUE, updated_at TEXT NOT NULL)`,
      `INSERT INTO money_contribution_payments (id, paid_on, for_month, person, amount_cents, entered_by, created_at, updated_at)
        VALUES (3, '2026-12-01', '2026-12', 'Marlena', 95000, 'Marlena', '2026-12-01T09:00:00.000Z', '2026-12-01T09:00:00.000Z')`,
    ]);
    const backupFile = path.join(directory, "backup.json");
    await writeBackup(sourceEnv, backupFile);
    const targetFile = path.join(directory, "target.db");
    const targetEnv = await createDatabase(directory, "target.db", []);
    await restoreBackup(targetEnv, backupFile);

    vi.resetModules();
    vi.stubEnv("E2E_DATABASE_PATH", targetFile);
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const { initializeDatabase, client } = await import("./index");
    try {
      await initializeDatabase();
    } finally {
      client.close();
      vi.unstubAllEnvs();
    }

    expect(await readRows(targetEnv, "SELECT id, person, amount_cents, kind, amount_pln_cents, exchange_rate FROM money_contribution_payments")).toEqual([
      { id: 3, person: "Marlena", amount_cents: 95_000, kind: "contribution", amount_pln_cents: null, exchange_rate: null },
    ]);
  });

  it("refuses a database that already has any table and leaves it unchanged", async () => {
    const { directory, backupFile } = await createBackup();
    const targetEnv = await createDatabase(directory, "target.db", ["CREATE TABLE notes (id INTEGER PRIMARY KEY)", "INSERT INTO notes VALUES (1)"]);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/restore only into an empty database/);
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([{ name: "notes" }]);
    expect(await readRows(targetEnv, "SELECT * FROM notes")).toEqual([{ id: 1 }]);
  });

  it.each([
    ["is missing a column", (row: Record<string, unknown>) => delete row.note],
    ["has an extra column", (row: Record<string, unknown>) => (row.category = "transport")],
  ])("refuses a row that %s and writes nothing", async (_kind, change) => {
    const { directory, backupFile } = await createBackup();
    editBackup(backupFile, (snapshot) => change(snapshot.tables.shopping_things[1]));
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/shopping_things row 2 has columns that differ from the table/);
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([]);
  });

  it("rolls back every table and row when an insert fails part way", async () => {
    const { directory, backupFile } = await createBackup();
    editBackup(backupFile, (snapshot) => (snapshot.tables.shopping_things[1].id = 1));
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow();
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([]);
  });

  it("refuses a file without table definitions, such as an older Settings download", async () => {
    const { directory, backupFile } = await createBackup();
    editBackup(backupFile, (snapshot) => delete snapshot.schema);
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/has no table definitions/);
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([]);
  });

  it("refuses a file that is not valid JSON without echoing its content", async () => {
    const { directory, backupFile } = await createBackup();
    writeFileSync(backupFile, "secret-token-value");
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(new Error("Backup file is not valid JSON"));
  });

  it("refuses a file whose record counts disagree with its rows", async () => {
    const { directory, backupFile } = await createBackup();
    editBackup(backupFile, (snapshot) => (snapshot.recordCounts.shopping_things = 3));
    const targetEnv = await createDatabase(directory, "target.db", []);

    await expect(restoreBackup(targetEnv, backupFile)).rejects.toThrow(/shopping_things: file has 2 rows but recordCounts says 3/);
    expect(await readRows(targetEnv, USER_TABLES_SQL)).toEqual([]);
  });

  it.each(["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"])("fails when %s is missing", async (missing) => {
    const { directory, backupFile } = await createBackup();
    const env: Record<string, string> = await createDatabase(directory, "target.db", []);
    delete env[missing];

    await expect(restoreBackup(env, backupFile)).rejects.toThrow(missing);
  });
});
