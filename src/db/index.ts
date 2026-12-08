import { createClient, type InArgs } from "@libsql/client";
import { translations } from "@/lib/i18n/translations";
import { PAPER_KINDS, type PaperKind } from "@/lib/papers/kinds";
import { templateChecklist } from "@/lib/papers/templates";
import { CAT_FLIGHT_DATE } from "@/lib/calculators/pet_transit_compliance";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";
import path from "path";
import fs from "fs";
import { CENTS_PER_PLN, DEFAULT_RYCZALT_RATE_PERCENT } from "@/lib/money/income";
import { WARSAW_RENT_TAX_RATE_PERCENT } from "@/lib/money/contributions";

const BUSY_TIMEOUT_MS = 5000;
const e2eDatabasePath = process.env.E2E_DATABASE_PATH;
const dbPath = path.resolve(process.cwd(), e2eDatabasePath || "data/properties.db");
const dbDir = path.dirname(dbPath);

if (!process.env.TURSO_DATABASE_URL && !fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const client = createClient({
  url: e2eDatabasePath ? `file:${dbPath.replace(/\\/g, "/")}` : process.env.TURSO_DATABASE_URL || `file:${dbPath.replace(/\\/g, "/")}`,
  authToken: e2eDatabasePath ? undefined : process.env.TURSO_AUTH_TOKEN,
  timeout: BUSY_TIMEOUT_MS,
});

export const db = drizzle(client, { schema });

const localSchemaAdditions = [
  ["money_expenses", [
    { name: "client_request_id", definition: "client_request_id TEXT" },
    { name: "bill_id", definition: "bill_id INTEGER REFERENCES money_bills(id)" },
    { name: "bill_due_on", definition: "bill_due_on TEXT" },
  ]],
  ["money_income_entries", [{ name: "tax_paid_cents", definition: "tax_paid_cents INTEGER" }]],
  ["money_opening_balance", [{ name: "updated_at", definition: "updated_at TEXT NOT NULL DEFAULT ''" }]],
  ["money_paybacks", [{ name: "updated_at", definition: "updated_at TEXT NOT NULL DEFAULT ''" }]],
  ["money_contribution_payments", [
    { name: "kind", definition: "kind TEXT NOT NULL DEFAULT 'contribution' CHECK (kind IN ('contribution', 'warsawRent'))" },
    { name: "amount_pln_cents", definition: "amount_pln_cents INTEGER" },
    { name: "exchange_rate", definition: "exchange_rate REAL" },
  ]],
  ["pet_transit_steps", [
    { name: "days_from_flight", definition: "days_from_flight INTEGER" },
    { name: "updated_at", definition: "updated_at TEXT NOT NULL DEFAULT ''" },
  ]],
] as const;

async function addMissingLocalColumns(table: string, columns: readonly { name: string; definition: string }[]) {
  try {
    const tableInfo = await client.execute(`PRAGMA table_info(${table})`);
    const existingColumns = new Set(tableInfo.rows.map((row) => String(row.name)));

    for (const column of columns) {
      if (!existingColumns.has(column.name)) {
        await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column.definition}`);
      }
    }
  } catch (err) {
    throw new Error(`Failed to migrate ${table}`, { cause: err });
  }
}

/**
 * Applies idempotent, additive schema steps on every environment: CREATE TABLE IF NOT EXISTS,
 * missing columns and starting rows for empty tables. It never drops or rewrites anything.
 * Calls run one at a time so concurrent page loads never open competing write transactions.
 */
let previousSetup: Promise<void> = Promise.resolve();

export function initializeDatabase(): Promise<void> {
  const setup = previousSetup.then(setUpDatabase);
  previousSetup = setup.catch(() => undefined);
  return setup;
}

// Each setup step is a round trip to the remote database, so a server instance runs it once, not on every request.
let databaseReady: Promise<void> | undefined;

export function ensureDatabaseReady(): Promise<void> {
  return (databaseReady ??= initializeDatabase().catch((error) => {
    databaseReady = undefined;
    throw error;
  }));
}

async function setUpDatabase() {
  await createAllTables(client);

  for (const [table, columns] of localSchemaAdditions) {
    await addMissingLocalColumns(table, columns);
  }
  await client.execute("CREATE UNIQUE INDEX IF NOT EXISTS money_expenses_client_request_id ON money_expenses (client_request_id)");
  await client.execute("CREATE UNIQUE INDEX IF NOT EXISTS money_expenses_bill_due ON money_expenses (bill_id, bill_due_on)");
  await seedMoneyCategoriesIfNeeded();
  await seedIncomeSetupsIfNeeded();
  await seedOpeningBalanceIfNeeded();
  await seedPapersIfNeeded();
  await seedPetTravelIfNeeded();
}

const FIRST_INCOME_MONTH = "2026-01";
const PATRYK_SOCIAL_ZUS_2026_CENTS = 192_676;
const PATRYK_HEALTH_2026_CENTS = 83_058;
const MARLENA_HEALTH_MINIMUM_2026_CENTS = 32_441;
const DEFAULT_WARSAW_RENT_PLN = 3000;
const DEFAULT_WARSAW_ADMIN_FEE_PLN = 800;
const OPENING_BALANCE_DATE = "2026-11-14";
const OPENING_BALANCE_PLN_CENTS = 900_000;

async function seedIncomeSetupsIfNeeded() {
  await client.execute({
    sql: `INSERT INTO money_income_setups (person, valid_from, tax_form, currency, ryczalt_rate_percent, social_zus_cents, health_cents)
    SELECT * FROM (VALUES ('Patryk', ?1, 'ryczalt', 'EUR', ?2, ?3, ?4), ('Marlena', ?1, 'skala', 'PLN', NULL, 0, ?5))
    WHERE NOT EXISTS (SELECT 1 FROM money_income_setups)`,
    args: [FIRST_INCOME_MONTH, DEFAULT_RYCZALT_RATE_PERCENT, PATRYK_SOCIAL_ZUS_2026_CENTS, PATRYK_HEALTH_2026_CENTS, MARLENA_HEALTH_MINIMUM_2026_CENTS],
  });
  await client.execute({
    sql: `INSERT INTO money_warsaw_rent (valid_from, rent_cents, admin_fee_cents, tax_rate_percent)
    SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM money_warsaw_rent)`,
    args: [FIRST_INCOME_MONTH, DEFAULT_WARSAW_RENT_PLN * CENTS_PER_PLN, DEFAULT_WARSAW_ADMIN_FEE_PLN * CENTS_PER_PLN, WARSAW_RENT_TAX_RATE_PERCENT],
  });
}

async function seedOpeningBalanceIfNeeded() {
  await client.execute({
    sql: "INSERT OR IGNORE INTO money_opening_balance (id, owed_on, owed_by, amount_cents, currency) VALUES (1, ?1, 'Marlena', ?2, 'PLN')",
    args: [OPENING_BALANCE_DATE, OPENING_BALANCE_PLN_CENTS],
  });
}

const STARTING_MONEY_CATEGORIES: [string, string[]][] = [
  ["Jedzenie", ["Zakupy spożywcze", "Restauracje i dostawa", "Piekarnia", "Kawa i herbata", "Napoje i alkohol"]],
  ["Dom", ["Czynsz", "Prąd", "Woda i gaz", "Internet i telefony", "Środki czystości", "Artykuły papierowe", "Meble i AGD", "Naprawy i usługi", "Ubezpieczenie mieszkania"]],
  ["Koty", ["Karma i żwirek", "Żwirek", "Weterynarz i leki", "Akcesoria", "Transport i opieka", "Koty – ogólnie"]],
  ["Transport", ["Paliwo", "Parkingi", "Serwis i ubezpieczenie auta", "Taxi/Uber/Cabify", "Komunikacja miejska"]],
  ["Zdrowie i uroda", ["Kosmetyki", "Dentysta", "Apteka", "Lekarze", "Suplementy"]],
  ["Subskrypcje", ["Netflix", "Spotify", "YouTube", "Inne subskrypcje"]],
  ["Rozrywka", ["Imprezy i alkohol", "Koncerty i festiwale", "Kino, teatr, koncerty, muzea", "Sport i atrakcje"]],
  ["Podróże", ["Noclegi", "Bilety", "Wynajem auta", "Atrakcje", "Jedzenie w podróży", "Podróże – ogólnie"]],
  ["Prezenty i okazje", ["Prezenty i okazje"]],
  ["Urzędy i opłaty", ["Tasas, gestoría, tłumaczenia"]],
  ["Inne", ["Inne"]],
];
const HIDDEN_STARTING_CATEGORIES = new Set(["Napoje i alkohol", "Artykuły papierowe", "Żwirek", "Koty – ogólnie", "Koncerty i festiwale", "Podróże – ogólnie"]);

// One statement with fixed ids, so two app instances starting together cannot seed the tree twice.
async function seedMoneyCategoriesIfNeeded() {
  const rows: [number, number | null, string, number, number][] = [];
  STARTING_MONEY_CATEGORIES.forEach(([group, names], groupOrder) => {
    const groupId = rows.length + 1;
    rows.push([groupId, null, group, groupOrder, 0]);
    names.forEach((name, order) => rows.push([rows.length + 1, groupId, name, order, HIDDEN_STARTING_CATEGORIES.has(name) ? 1 : 0]));
  });
  await client.execute({
    sql: `INSERT INTO money_categories (id, parent_id, name, sort_order, is_hidden)
      SELECT * FROM (VALUES ${rows.map(() => "(?, ?, ?, ?, ?)").join(", ")})
      WHERE NOT EXISTS (SELECT 1 FROM money_categories)`,
    args: rows.flat(),
  });
}

const STARTING_PAPERS: { assignedTo: "Patryk" | "Marlena"; kind: PaperKind; isDone?: boolean; appointment?: [on: string, time: string, address: string] }[] = [
  { assignedTo: "Patryk", kind: "nie", isDone: true },
  { assignedTo: "Patryk", kind: "bank", isDone: true },
  { assignedTo: "Patryk", kind: "padron", appointment: ["2026-11-27", "12:30", "Junta Marítim, C/ Barraca 53, València"] },
  { assignedTo: "Patryk", kind: "sip" },
  { assignedTo: "Marlena", kind: "nie" },
  { assignedTo: "Marlena", kind: "bank" },
  { assignedTo: "Marlena", kind: "padron" },
  { assignedTo: "Marlena", kind: "sip" },
];

// Items go in only when this run's papers did (their created_at is this run's `now`), so a deleted checklist line never comes back.
async function seedPapersIfNeeded() {
  const now = new Date().toISOString();
  const papers = STARTING_PAPERS.map(({ assignedTo, kind, isDone, appointment }, index) =>
    [index + 1, translations.pl.papers[kind], kind, assignedTo, isDone ? now : null, ...(appointment ?? [null, null, null]), "Patryk", now, now]);
  const items = STARTING_PAPERS.flatMap(({ kind, isDone }, index) => isDone ? [] : templateChecklist(kind, "pl").map((title) => [index + 1, title, "Patryk", now]))
    .map((item, index) => [index + 1, ...item]);
  const values = (rows: unknown[][]) => rows.map((row) => `(${row.map(() => "?").join(", ")})`).join(", ");
  await client.batch([
    {
      sql: `INSERT INTO papers (id, title, kind, assigned_to, done_at, appointment_on, appointment_time, appointment_address, created_by, created_at, updated_at)
        SELECT * FROM (VALUES ${values(papers)}) WHERE NOT EXISTS (SELECT 1 FROM papers)`,
      args: papers.flat() as InArgs,
    },
    {
      sql: `INSERT INTO paper_items (id, paper_id, title, created_by, created_at) SELECT * FROM (VALUES ${values(items)})
        WHERE NOT EXISTS (SELECT 1 FROM paper_items) AND EXISTS (SELECT 1 FROM papers WHERE id = 1 AND created_at = ?)`,
      args: [...items.flat(), now] as InArgs,
    },
  ], "write");
}

const STARTING_PET_STEPS: [code: string, title: string, daysFromFlight: number, assignedTo: "Marlena" | "Both"][] = [
  ["pet_microchip", "Mikroczip (ISO 11784/11785)", -35, "Marlena"],
  ["pet_rabies", "Szczepienie na wściekliznę + 21 dni", -30, "Marlena"],
  ["pet_passport", "Paszport UE dla zwierzęcia", -21, "Marlena"],
  ["pet_carrier", "Transporter na lot", -14, "Marlena"],
  ["pet_vet_check", "Kontrola u weterynarza 24–48 h przed lotem", -2, "Marlena"],
  ["pet_rivia", "Rejestracja w RIVIA (do 30 dni po przylocie)", 30, "Both"],
];

async function seedPetTravelIfNeeded() {
  const now = new Date().toISOString();
  const steps = STARTING_PET_STEPS.map(([code, title, daysFromFlight, assignedTo], index) => [code, title, daysFromFlight, assignedTo, index + 1, now]);
  await client.batch([
    { sql: "INSERT OR IGNORE INTO pet_travel (id, flight_on, updated_at) VALUES (1, ?, ?)", args: [CAT_FLIGHT_DATE, now] },
    {
      sql: `INSERT INTO pet_transit_steps (step_code, title, days_from_flight, assigned_to, sort_order, updated_at)
        SELECT * FROM (VALUES ${steps.map(() => "(?, ?, ?, ?, ?, ?)").join(", ")}) WHERE NOT EXISTS (SELECT 1 FROM pet_transit_steps)`,
      args: steps.flat() as InArgs,
    },
  ], "write");
}

/**
 * Ensures all required tables and indices are created.
 * Safe to run against both local SQLite and remote Turso LibSQL.
 */
export async function createAllTables(c = client) {
  await c.execute(`
    CREATE TABLE IF NOT EXISTS pet_transit_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      step_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT,
      target_date TEXT,
      completed_date TEXT,
      status TEXT DEFAULT 'pending',
      assigned_to TEXT DEFAULT 'Marlena',
      compliance_rule TEXT,
      notes TEXT,
      sort_order INTEGER DEFAULT 0,
      days_from_flight INTEGER,
      updated_at TEXT NOT NULL DEFAULT ''
    );
  `);
  await c.execute(`CREATE TABLE IF NOT EXISTS pets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    chip_number TEXT,
    chip_on TEXT,
    rabies_on TEXT,
    rabies_valid_until TEXT,
    is_rabies_booster INTEGER NOT NULL DEFAULT 0,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS pet_travel (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    flight_on TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT ''
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parent_id INTEGER REFERENCES money_categories(id),
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    is_hidden INTEGER NOT NULL DEFAULT 0
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount_cents INTEGER NOT NULL,
    category_id INTEGER NOT NULL REFERENCES money_categories(id),
    spent_on TEXT NOT NULL,
    note TEXT,
    paid_by TEXT NOT NULL CHECK (paid_by IN ('joint', 'Patryk', 'Marlena')),
    entered_by TEXT NOT NULL,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    client_request_id TEXT,
    bill_id INTEGER REFERENCES money_bills(id),
    bill_due_on TEXT
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES money_categories(id),
    paid_by TEXT NOT NULL DEFAULT 'joint' CHECK (paid_by IN ('joint', 'Patryk', 'Marlena')),
    frequency TEXT NOT NULL CHECK (frequency IN ('monthly', 'yearly')),
    day_of_month INTEGER NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
    month INTEGER CHECK (month BETWEEN 1 AND 12),
    amount_cents INTEGER,
    starts_on TEXT NOT NULL,
    ends_on TEXT,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_expense_changes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_id INTEGER NOT NULL REFERENCES money_expenses(id),
    changed_by TEXT NOT NULL,
    changed_at TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('add', 'edit', 'delete', 'restore')),
    old_values TEXT,
    new_values TEXT
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_plan (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES money_categories(id),
    amount_cents INTEGER NOT NULL,
    UNIQUE (month, category_id)
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_income_setups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person TEXT NOT NULL CHECK (person IN ('Patryk', 'Marlena')),
    valid_from TEXT NOT NULL,
    tax_form TEXT NOT NULL CHECK (tax_form IN ('ryczalt', 'skala')),
    currency TEXT NOT NULL CHECK (currency IN ('EUR', 'PLN')),
    ryczalt_rate_percent REAL,
    social_zus_cents INTEGER NOT NULL,
    health_cents INTEGER NOT NULL,
    UNIQUE (person, valid_from)
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_income_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month TEXT NOT NULL,
    person TEXT NOT NULL CHECK (person IN ('Patryk', 'Marlena')),
    gross_cents INTEGER NOT NULL,
    exchange_rate REAL,
    costs_cents INTEGER NOT NULL DEFAULT 0,
    social_zus_cents INTEGER NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'PLN' CHECK (currency IN ('EUR', 'PLN')),
    tax_paid_cents INTEGER,
    UNIQUE (month, person)
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_income_split (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    basis TEXT NOT NULL CHECK (basis IN ('average12', 'lastMonth'))
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_closed_months (
    month TEXT PRIMARY KEY,
    basis TEXT NOT NULL CHECK (basis IN ('average12', 'lastMonth')),
    month_count INTEGER NOT NULL,
    patryk_average_net_cents INTEGER NOT NULL,
    marlena_average_net_cents INTEGER NOT NULL,
    patryk_share REAL NOT NULL,
    marlena_share REAL NOT NULL,
    closed_by TEXT NOT NULL CHECK (closed_by IN ('Patryk', 'Marlena')),
    closed_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_warsaw_rent (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    valid_from TEXT NOT NULL UNIQUE,
    rent_cents INTEGER NOT NULL,
    admin_fee_cents INTEGER NOT NULL,
    tax_rate_percent REAL NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_opening_balance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owed_on TEXT NOT NULL,
    owed_by TEXT NOT NULL CHECK (owed_by IN ('Patryk', 'Marlena')),
    amount_cents INTEGER NOT NULL,
    currency TEXT NOT NULL CHECK (currency IN ('EUR', 'PLN')),
    updated_at TEXT NOT NULL DEFAULT ''
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_paybacks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paid_on TEXT NOT NULL,
    paid_by TEXT NOT NULL CHECK (paid_by IN ('Patryk', 'Marlena')),
    amount_cents INTEGER NOT NULL,
    currency TEXT NOT NULL CHECK (currency IN ('EUR', 'PLN')),
    note TEXT,
    entered_by TEXT NOT NULL CHECK (entered_by IN ('Patryk', 'Marlena')),
    is_deleted INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT,
    created_at TEXT NOT NULL,
    client_request_id TEXT UNIQUE,
    updated_at TEXT NOT NULL DEFAULT ''
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES money_categories(id),
    amount_cents INTEGER NOT NULL,
    UNIQUE (month, category_id)
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_settle_changes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL CHECK (kind IN ('payback', 'opening')),
    row_id INTEGER NOT NULL,
    changed_by TEXT NOT NULL CHECK (changed_by IN ('Patryk', 'Marlena')),
    changed_at TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('add', 'edit', 'delete', 'restore')),
    old_values TEXT,
    new_values TEXT
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_joint_debts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL CHECK (kind IN ('purchase', 'repayment')),
    paid_on TEXT NOT NULL,
    person TEXT NOT NULL CHECK (person IN ('Patryk', 'Marlena')),
    amount_cents INTEGER NOT NULL,
    note TEXT,
    entered_by TEXT NOT NULL CHECK (entered_by IN ('Patryk', 'Marlena')),
    is_deleted INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT,
    created_at TEXT NOT NULL,
    client_request_id TEXT UNIQUE,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_joint_debt_changes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    row_id INTEGER NOT NULL,
    changed_by TEXT NOT NULL CHECK (changed_by IN ('Patryk', 'Marlena')),
    changed_at TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('add', 'edit', 'delete', 'restore')),
    old_values TEXT,
    new_values TEXT
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_contribution_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paid_on TEXT NOT NULL,
    for_month TEXT NOT NULL,
    person TEXT NOT NULL CHECK (person IN ('Patryk', 'Marlena')),
    amount_cents INTEGER NOT NULL,
    note TEXT,
    entered_by TEXT NOT NULL CHECK (entered_by IN ('Patryk', 'Marlena')),
    is_deleted INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT,
    created_at TEXT NOT NULL,
    client_request_id TEXT UNIQUE,
    updated_at TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'contribution' CHECK (kind IN ('contribution', 'warsawRent')),
    amount_pln_cents INTEGER,
    exchange_rate REAL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_contribution_payment_changes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    row_id INTEGER NOT NULL,
    changed_by TEXT NOT NULL CHECK (changed_by IN ('Patryk', 'Marlena')),
    changed_at TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('add', 'edit', 'delete', 'restore')),
    old_values TEXT,
    new_values TEXT
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS money_balance_checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    checked_on TEXT NOT NULL,
    balance_cents INTEGER NOT NULL,
    paid_in_cents INTEGER NOT NULL,
    entered_by TEXT NOT NULL CHECK (entered_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    assigned_to TEXT NOT NULL CHECK (assigned_to IN ('Patryk', 'Marlena', 'Both')),
    due_on TEXT,
    repeat TEXT CHECK (repeat IN ('weekly', 'monthly', 'yearly')),
    repeat_anchor_on TEXT,
    note TEXT,
    done_at TEXT,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS todo_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    todo_id INTEGER NOT NULL REFERENCES todos(id),
    title TEXT NOT NULL,
    is_done INTEGER NOT NULL DEFAULT 0,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS papers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    kind TEXT CHECK (kind IN (${PAPER_KINDS.map((kind) => `'${kind}'`).join(", ")})),
    assigned_to TEXT NOT NULL CHECK (assigned_to IN ('Patryk', 'Marlena', 'Both')),
    done_at TEXT,
    deadline_on TEXT,
    appointment_on TEXT,
    appointment_time TEXT,
    appointment_address TEXT,
    appointment_link TEXT,
    note TEXT,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS paper_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paper_id INTEGER NOT NULL REFERENCES papers(id),
    title TEXT NOT NULL,
    is_done INTEGER NOT NULL DEFAULT 0,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    start_time TEXT,
    assigned_to TEXT NOT NULL CHECK (assigned_to IN ('Patryk', 'Marlena', 'Both')),
    note TEXT,
    repeat TEXT CHECK (repeat IN ('weekly', 'monthly', 'yearly')),
    reminder TEXT NOT NULL DEFAULT '1d' CHECK (reminder IN ('none', '1h', '1d', '7d')),
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS shopping_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    amount TEXT,
    shop TEXT,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    bought_at TEXT,
    bought_by TEXT CHECK (bought_by IN ('Patryk', 'Marlena'))
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS shopping_things (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price_cents INTEGER NOT NULL,
    link TEXT,
    priority TEXT NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
    note TEXT,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    bought_expense_id INTEGER REFERENCES money_expenses(id)
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS ideas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('jedzenie', 'targ', 'wycieczka', 'kultura', 'ruch')),
    timing TEXT,
    place TEXT,
    note TEXT,
    link TEXT,
    done_on TEXT,
    planned_on TEXT,
    planned_time TEXT,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    cuisine TEXT,
    area TEXT,
    price INTEGER CHECK (price IN (1, 2, 3)),
    wanted_by TEXT NOT NULL CHECK (wanted_by IN ('Patryk', 'Marlena', 'Both')),
    note TEXT,
    done_on TEXT,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS films (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    venue TEXT NOT NULL CHECK (venue IN ('cinema', 'vod')),
    service TEXT,
    wanted_by TEXT NOT NULL CHECK (wanted_by IN ('Patryk', 'Marlena', 'Both')),
    note TEXT,
    done_on TEXT,
    created_by TEXT NOT NULL CHECK (created_by IN ('Patryk', 'Marlena')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
}
