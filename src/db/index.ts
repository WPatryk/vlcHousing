import { purgeLegacyTransitFixtures } from "./trip_migration";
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
  ["trip_overnight_stays", [{ name: "booking_url", definition: "booking_url TEXT" }]],
  ["trip_plan", [{ name: "hotel_night_rate_eur", definition: "hotel_night_rate_eur REAL NOT NULL DEFAULT 100" },
    { name: "german_connection", definition: "german_connection TEXT" },
    { name: "day_driving_allowances", definition: "day_driving_allowances TEXT" },
    { name: "day_departure_times", definition: "day_departure_times TEXT" },
    { name: "previous_plan", definition: "previous_plan TEXT" },
    { name: "plan_version", definition: "plan_version INTEGER NOT NULL DEFAULT 0" }]],
  ["trip_checkins", [{ name: "route_id", definition: "route_id TEXT" },
    { name: "german_connection", definition: "german_connection TEXT NOT NULL DEFAULT 'hermsdorf'" }]],
  ["milestones", [{ name: "phase", definition: "phase TEXT NOT NULL DEFAULT 'Phase 1: Warsaw Exit'" }]],
  [
    "properties",
    [
      { name: "listing_type", definition: "listing_type TEXT DEFAULT 'rent'" },
      { name: "assigned_to", definition: "assigned_to TEXT DEFAULT 'Both'" },
    ],
  ],
  ["neighborhoods", [{ name: "avg_rent_per_sqm", definition: "avg_rent_per_sqm REAL" }]],
  [
    "cargo_boxes",
    [
      { name: "tracking_url", definition: "tracking_url TEXT" },
      { name: "carrier_name", definition: "carrier_name TEXT" },
      { name: "placement", definition: "placement TEXT NOT NULL DEFAULT 'trunk'" },
    ],
  ],
  [
    "transit_receipts",
    [
      { name: "currency_original", definition: "currency_original TEXT DEFAULT 'EUR'" },
      { name: "amount_original", definition: "amount_original REAL" },
    ],
  ],
  [
    "relocation_expenses",
    [
      { name: "amount_original", definition: "amount_original REAL" },
      { name: "currency_original", definition: "currency_original TEXT DEFAULT 'EUR'" },
      { name: "exchange_rate_used", definition: "exchange_rate_used REAL DEFAULT 4.30" },
    ],
  ],
  [
    "relocation_profile",
    [
      { name: "roof_box_fitted", definition: "roof_box_fitted INTEGER NOT NULL DEFAULT 1" },
      { name: "vehicle_height_with_box_m", definition: "vehicle_height_with_box_m REAL" },
      { name: "roof_load_limit_kg", definition: "roof_load_limit_kg REAL NOT NULL DEFAULT 75" },
      { name: "roof_bars_kg", definition: "roof_bars_kg REAL NOT NULL DEFAULT 5" },
      { name: "roof_box_empty_kg", definition: "roof_box_empty_kg REAL NOT NULL DEFAULT 15" },
      { name: "roof_box_speed_cap_kmh", definition: "roof_box_speed_cap_kmh REAL NOT NULL DEFAULT 130" },
      { name: "loaded_consumption_l_per_100_km", definition: "loaded_consumption_l_per_100_km REAL NOT NULL DEFAULT 8.5" },
      { name: "patryk_income_regime", definition: "patryk_income_regime TEXT NOT NULL DEFAULT 'b2b_ryczalt'" },
      { name: "patryk_income_currency", definition: "patryk_income_currency TEXT NOT NULL DEFAULT 'PLN'" },
      { name: "patryk_gross_income", definition: "patryk_gross_income REAL NOT NULL DEFAULT 25000.0" },
      { name: "patryk_net_income", definition: "patryk_net_income REAL NOT NULL DEFAULT 4626.0" },
      { name: "patryk_ryczalt_rate", definition: "patryk_ryczalt_rate REAL NOT NULL DEFAULT 0.12" },
      { name: "patryk_zus_social_pln", definition: "patryk_zus_social_pln REAL NOT NULL DEFAULT 1600.0" },
      { name: "patryk_health_pln", definition: "patryk_health_pln REAL NOT NULL DEFAULT 700.0" },
      { name: "patryk_tax_form", definition: "patryk_tax_form TEXT NOT NULL DEFAULT 'ryczalt'" },
      { name: "patryk_deductible_costs_pln", definition: "patryk_deductible_costs_pln REAL NOT NULL DEFAULT 0.0" },
      { name: "patryk_zus_type", definition: "patryk_zus_type TEXT NOT NULL DEFAULT 'standard'" },
      { name: "patryk_reserves", definition: "patryk_reserves REAL NOT NULL DEFAULT 5000.0" },
      { name: "patryk_reserves_currency", definition: "patryk_reserves_currency TEXT NOT NULL DEFAULT 'EUR'" },
      { name: "marlena_income_regime", definition: "marlena_income_regime TEXT NOT NULL DEFAULT 'flat_net'" },
      { name: "marlena_income_currency", definition: "marlena_income_currency TEXT NOT NULL DEFAULT 'EUR'" },
      { name: "marlena_gross_income", definition: "marlena_gross_income REAL NOT NULL DEFAULT 1700.0" },
      { name: "marlena_net_income", definition: "marlena_net_income REAL NOT NULL DEFAULT 1700.0" },
      { name: "marlena_ryczalt_rate", definition: "marlena_ryczalt_rate REAL NOT NULL DEFAULT 0.12" },
      { name: "marlena_zus_social_pln", definition: "marlena_zus_social_pln REAL NOT NULL DEFAULT 1600.0" },
      { name: "marlena_health_pln", definition: "marlena_health_pln REAL NOT NULL DEFAULT 700.0" },
      { name: "marlena_tax_form", definition: "marlena_tax_form TEXT NOT NULL DEFAULT 'ryczalt'" },
      { name: "marlena_deductible_costs_pln", definition: "marlena_deductible_costs_pln REAL NOT NULL DEFAULT 0.0" },
      { name: "marlena_zus_type", definition: "marlena_zus_type TEXT NOT NULL DEFAULT 'standard'" },
      { name: "marlena_reserves", definition: "marlena_reserves REAL NOT NULL DEFAULT 5000.0" },
      { name: "marlena_reserves_currency", definition: "marlena_reserves_currency TEXT NOT NULL DEFAULT 'EUR'" },
      { name: "joint_reserves", definition: "joint_reserves REAL NOT NULL DEFAULT 5000.0" },
      { name: "joint_reserves_currency", definition: "joint_reserves_currency TEXT NOT NULL DEFAULT 'EUR'" },
      { name: "valencia_burn_amount", definition: "valencia_burn_amount REAL NOT NULL DEFAULT 2350.0" },
      { name: "valencia_burn_currency", definition: "valencia_burn_currency TEXT NOT NULL DEFAULT 'EUR'" },
      { name: "warsaw_apartment_rent_currency", definition: "warsaw_apartment_rent_currency TEXT NOT NULL DEFAULT 'PLN'" },
      { name: "warsaw_apartment_admin_fee_currency", definition: "warsaw_apartment_admin_fee_currency TEXT NOT NULL DEFAULT 'PLN'" },
      { name: "housing_warsaw_gross_pln", definition: "housing_warsaw_gross_pln REAL NOT NULL DEFAULT 3000.0" },
      { name: "housing_warsaw_czynsz_pln", definition: "housing_warsaw_czynsz_pln REAL NOT NULL DEFAULT 800.0" },
      { name: "housing_warsaw_tax_rate", definition: "housing_warsaw_tax_rate REAL NOT NULL DEFAULT 0.085" },
      { name: "housing_warsaw_reserve_pln", definition: "housing_warsaw_reserve_pln REAL NOT NULL DEFAULT 0.0" },
      { name: "housing_exchange_rate", definition: "housing_exchange_rate REAL NOT NULL DEFAULT 4.30" },
      { name: "housing_include_warsaw_in_solvency", definition: "housing_include_warsaw_in_solvency INTEGER NOT NULL DEFAULT 1" },
      { name: "housing_patryk_income", definition: "housing_patryk_income REAL NOT NULL DEFAULT 2500.0" },
      { name: "housing_patryk_currency", definition: "housing_patryk_currency TEXT NOT NULL DEFAULT 'EUR'" },
      { name: "housing_marlena_income", definition: "housing_marlena_income REAL NOT NULL DEFAULT 1700.0" },
      { name: "housing_marlena_currency", definition: "housing_marlena_currency TEXT NOT NULL DEFAULT 'EUR'" },
      { name: "housing_debts", definition: "housing_debts REAL NOT NULL DEFAULT 0.0" },
      { name: "housing_debts_currency", definition: "housing_debts_currency TEXT NOT NULL DEFAULT 'EUR'" },
      { name: "split_ratio_patryk_percent", definition: "split_ratio_patryk_percent REAL NOT NULL DEFAULT 50.0" },
      { name: "setup_core_completed", definition: "setup_core_completed INTEGER NOT NULL DEFAULT 0" },
      { name: "setup_last_updated_by", definition: "setup_last_updated_by TEXT" },
      { name: "setup_last_updated_at", definition: "setup_last_updated_at TEXT" },
    ],
  ],
  ["money_expenses", [
    { name: "client_request_id", definition: "client_request_id TEXT" },
    { name: "bill_id", definition: "bill_id INTEGER REFERENCES money_bills(id)" },
    { name: "bill_due_on", definition: "bill_due_on TEXT" },
  ]],
  ["money_opening_balance", [{ name: "updated_at", definition: "updated_at TEXT NOT NULL DEFAULT ''" }]],
  ["money_paybacks", [{ name: "updated_at", definition: "updated_at TEXT NOT NULL DEFAULT ''" }]],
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
 * True when the app points at a remote (Turso) database. Read at call time so tests can simulate it.
 * Remote databases only receive additive startup migrations; see shouldRunDestructiveMigrations.
 */
export function isRemoteDatabase() {
  return Boolean(process.env.TURSO_DATABASE_URL);
}

/** Data-rewriting steps (fixture purge, sample-milestone replacement, mirror updates) run on local SQLite only until a runbook step is approved. */
export function shouldRunDestructiveMigrations() {
  return !isRemoteDatabase();
}

/**
 * Applies idempotent, additive schema steps on every environment: CREATE TABLE IF NOT EXISTS,
 * missing columns and the default trip_plan row. Destructive steps run on local SQLite only.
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
  await db.insert(schema.tripPlan).values(DEFAULT_TRIP_PLAN_ROW).onConflictDoNothing();
  await seedMoneyCategoriesIfNeeded();
  await seedIncomeSetupsIfNeeded();
  await seedOpeningBalanceIfNeeded();
  await seedPapersIfNeeded();
  await seedPetTravelIfNeeded();
  if (!shouldRunDestructiveMigrations()) return;
  await purgeLegacyTransitFixtures(client);
}

const DEFAULT_TRIP_PLAN_ROW = {
  id: 1, hotelNightRateEur: 100, activeRouteId: "R1", entryLeg: "PL_S8_A4", germanConnection: "a72",
  departureAt: "2026-11-03T07:00:00+01:00", arrivalAt: "2026-11-06T15:00:00+01:00", days: 4, pinnedAnchors: "arrival,days",
  scheduledArrivalAt: "2026-11-06T14:22:00+01:00", slackMinutes: 38, preferredBlockMinutes: 240, maxBlockMinutes: 300,
  maxBlocksPerDay: 2, maxDailyDrivingMinutes: 600, dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15, mainBreakMinutes: 60,
  earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105, speedCapKmh: 130, equipment3pmsf: "unknown",
  carriesSocksOrChains: false, updatedAt: new Date().toISOString(),
} satisfies typeof schema.tripPlan.$inferInsert;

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
    SELECT * FROM (SELECT ?1, CAST(ROUND(COALESCE(MAX(warsaw_apartment_rent_pln), ?2) * ?4) AS INTEGER), CAST(ROUND(COALESCE(MAX(warsaw_apartment_admin_fee_pln), ?3) * ?4) AS INTEGER), ?5
      FROM (SELECT warsaw_apartment_rent_pln, warsaw_apartment_admin_fee_pln FROM relocation_profile ORDER BY id LIMIT 1))
    WHERE NOT EXISTS (SELECT 1 FROM money_warsaw_rent)`,
    args: [FIRST_INCOME_MONTH, DEFAULT_WARSAW_RENT_PLN, DEFAULT_WARSAW_ADMIN_FEE_PLN, CENTS_PER_PLN, WARSAW_RENT_TAX_RATE_PERCENT],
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
  await c.execute(`CREATE TABLE IF NOT EXISTS trip_plan (
    plan_version INTEGER NOT NULL DEFAULT 0,
    hotel_night_rate_eur REAL NOT NULL DEFAULT 100,
    id INTEGER PRIMARY KEY CHECK (id = 1),
    active_route_id TEXT NOT NULL,
    entry_leg TEXT NOT NULL,
    german_connection TEXT,
    departure_at TEXT NOT NULL,
    arrival_at TEXT NOT NULL,
    days INTEGER NOT NULL,
    pinned_anchors TEXT NOT NULL,
    scheduled_arrival_at TEXT NOT NULL,
    slack_minutes INTEGER NOT NULL,
    preferred_block_minutes REAL NOT NULL,
    max_block_minutes REAL NOT NULL,
    max_blocks_per_day INTEGER NOT NULL,
    max_daily_driving_minutes REAL NOT NULL,
    day_elapsed_warn_minutes REAL NOT NULL,
    mid_block_stop_minutes REAL NOT NULL,
    main_break_minutes REAL NOT NULL,
    earliest_start_local_time TEXT NOT NULL,
    darkness TEXT NOT NULL,
    pace_kmh REAL NOT NULL,
    speed_cap_kmh REAL,
    equipment_3pmsf TEXT NOT NULL,
    carries_socks_or_chains INTEGER NOT NULL,
    updated_by TEXT,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS trip_overnight_stays (
    night_index INTEGER PRIMARY KEY,
    node_id TEXT NOT NULL,
    status TEXT NOT NULL,
    hotel_name TEXT,
    address TEXT,
    phone TEXT,
    booking_ref TEXT,
    night_rate_eur REAL,
    parking_fee_eur REAL,
    garage_height_limit_m REAL,
    parking_security_type TEXT,
    notes TEXT,
    updated_by TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);
  await c.execute(`CREATE TABLE IF NOT EXISTS trip_checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    node_id TEXT,
    km_from_start REAL NOT NULL,
    source TEXT NOT NULL,
    odometer_km REAL,
    lat REAL,
    lng REAL,
    accuracy_m REAL,
    at TEXT NOT NULL,
    created_by TEXT NOT NULL,
    route_id TEXT,
    german_connection TEXT NOT NULL DEFAULT 'hermsdorf'
  )`);
  await c.execute(`
    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      listing_type TEXT DEFAULT 'rent',
      source TEXT,
      source_url TEXT,
      reference_code TEXT,
      status TEXT DEFAULT 'interested',
      assigned_to TEXT DEFAULT 'Both',
      title TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      price_per_sqm REAL,
      deposit_months REAL DEFAULT 1.0,
      additional_guarantee_months REAL DEFAULT 0.0,
      agency_fee REAL DEFAULT 0.0,
      contract_type TEXT DEFAULT 'habitual',
      min_stay_months INTEGER DEFAULT 12,
      available_from TEXT,
      utilities_included INTEGER DEFAULT 0,
      community_included INTEGER DEFAULT 1,
      address TEXT,
      neighborhood TEXT,
      district TEXT,
      postal_code TEXT,
      latitude REAL,
      longitude REAL,
      floor_number INTEGER,
      property_type TEXT DEFAULT 'apartment',
      total_sqm REAL,
      useful_sqm REAL,
      bedrooms INTEGER,
      bathrooms REAL,
      has_elevator INTEGER DEFAULT 0,
      has_parking INTEGER DEFAULT 0,
      has_storage_room INTEGER DEFAULT 0,
      has_terrace INTEGER DEFAULT 0,
      has_balcony INTEGER DEFAULT 0,
      has_ac INTEGER DEFAULT 0,
      has_heating INTEGER DEFAULT 0,
      is_exterior INTEGER DEFAULT 1,
      is_furnished INTEGER DEFAULT 1,
      allows_pets INTEGER DEFAULT 0,
      community_fees REAL DEFAULT 0.0,
      ibi_annual REAL DEFAULT 0.0,
      estimated_utilities REAL DEFAULT 150.0,
      personal_score INTEGER,
      calculated_score REAL,
      pros TEXT,
      cons TEXT,
      private_notes TEXT,
      viewing_date TEXT,
      agent_name TEXT,
      agent_phone TEXT,
      agent_email TEXT,
      agency_name TEXT
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS viewings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
      viewing_date TEXT NOT NULL,
      attendees TEXT DEFAULT 'Both',
      first_impression TEXT,
      noise_level TEXT,
      natural_light TEXT,
      would_make_offer INTEGER,
      max_willing_to_pay REAL,
      notes TEXT
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS cargo_boxes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      box_number TEXT NOT NULL,
      channel TEXT NOT NULL,
      title TEXT NOT NULL,
      tracking_code TEXT,
      tracking_url TEXT,
      carrier_name TEXT,
      weight_kg REAL DEFAULT 0.0,
      volume_m3 REAL DEFAULT 0.0,
      destination_room TEXT DEFAULT 'Living Room',
      assigned_to TEXT DEFAULT 'Both',
      priority TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'planning',
      estimated_value_eur REAL DEFAULT 0.0,
      notes TEXT,
      placement TEXT NOT NULL DEFAULT 'trunk',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS cargo_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      box_id INTEGER REFERENCES cargo_boxes(id) ON DELETE CASCADE,
      item_name TEXT NOT NULL,
      category TEXT DEFAULT 'General',
      is_fragile INTEGER DEFAULT 0,
      is_critical INTEGER DEFAULT 0,
      quantity INTEGER DEFAULT 1,
      assigned_to TEXT DEFAULT 'Both',
      notes TEXT
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS milestones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phase TEXT NOT NULL,
      phase_id INTEGER NOT NULL,
      track TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      target_date TEXT NOT NULL,
      completed_date TEXT,
      priority TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'pending',
      assigned_to TEXT DEFAULT 'Both',
      is_priority_t30 INTEGER DEFAULT 0,
      ics_uid TEXT,
      location TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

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

  await c.execute(`
    CREATE TABLE IF NOT EXISTS relocation_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      amount_eur REAL NOT NULL,
      amount_original REAL,
      currency_original TEXT DEFAULT 'EUR',
      exchange_rate_used REAL DEFAULT 4.30,
      payment_status TEXT DEFAULT 'estimated',
      payer TEXT DEFAULT 'Both',
      due_date TEXT,
      paid_date TEXT,
      notes TEXT
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS neighborhoods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      district TEXT,
      atmosphere TEXT,
      safety_rating INTEGER,
      expat_friendly INTEGER,
      avg_price_per_sqm REAL,
      avg_rent_per_sqm REAL,
      notes TEXT
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS warsaw_apartment_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT NOT NULL,
      room TEXT NOT NULL,
      category TEXT DEFAULT 'Furniture',
      quantity INTEGER DEFAULT 1,
      condition TEXT DEFAULT 'good',
      estimated_value_pln REAL DEFAULT 0.0,
      is_essential INTEGER DEFAULT 1,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS transit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      leg_number INTEGER NOT NULL DEFAULT 1,
      driver TEXT NOT NULL DEFAULT 'Patryk',
      departure_time TEXT NOT NULL,
      arrival_time TEXT,
      start_location TEXT NOT NULL,
      end_location TEXT NOT NULL,
      start_km REAL NOT NULL DEFAULT 0.0,
      end_km REAL NOT NULL DEFAULT 0.0,
      rest_stop_duration_minutes INTEGER DEFAULT 0,
      notes TEXT,
      gps_latitude REAL,
      gps_longitude REAL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS relocation_profile (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      move_date TEXT NOT NULL DEFAULT '2026-11-06',
      origin_city TEXT NOT NULL DEFAULT 'Warsaw',
      origin_country TEXT NOT NULL DEFAULT 'Poland',
      destination_city TEXT NOT NULL DEFAULT 'Valencia',
      destination_country TEXT NOT NULL DEFAULT 'Spain',
      pets_count INTEGER NOT NULL DEFAULT 2,
      pets_type TEXT NOT NULL DEFAULT 'cats',
      pet_names TEXT DEFAULT 'Mimi & Gucio',
      vehicle_model TEXT DEFAULT 'Skoda Octavia Combi',
      roof_box_fitted INTEGER NOT NULL DEFAULT 1,
      vehicle_height_with_box_m REAL,
      roof_load_limit_kg REAL NOT NULL DEFAULT 75,
      roof_bars_kg REAL NOT NULL DEFAULT 5,
      roof_box_empty_kg REAL NOT NULL DEFAULT 15,
      roof_box_speed_cap_kmh REAL NOT NULL DEFAULT 130,
      loaded_consumption_l_per_100_km REAL NOT NULL DEFAULT 8.5,
      vehicle_max_payload_kg REAL DEFAULT 450.0,
      trunk_capacity_kg REAL DEFAULT 180.0,
      passenger_weight_kg REAL DEFAULT 160.0,
      patryk_monthly_income_pln REAL DEFAULT 26000.0,
      marlena_monthly_income_pln REAL DEFAULT 12000.0,
      patryk_income_regime TEXT NOT NULL DEFAULT 'b2b_ryczalt',
      patryk_income_currency TEXT NOT NULL DEFAULT 'PLN',
      patryk_gross_income REAL NOT NULL DEFAULT 25000.0,
      patryk_net_income REAL NOT NULL DEFAULT 4626.0,
      patryk_ryczalt_rate REAL NOT NULL DEFAULT 0.12,
      patryk_zus_social_pln REAL NOT NULL DEFAULT 1600.0,
      patryk_health_pln REAL NOT NULL DEFAULT 700.0,
      patryk_tax_form TEXT NOT NULL DEFAULT 'ryczalt',
      patryk_deductible_costs_pln REAL NOT NULL DEFAULT 0.0,
      patryk_zus_type TEXT NOT NULL DEFAULT 'standard',
      patryk_reserves REAL NOT NULL DEFAULT 5000.0,
      patryk_reserves_currency TEXT NOT NULL DEFAULT 'EUR',
      marlena_income_regime TEXT NOT NULL DEFAULT 'flat_net',
      marlena_income_currency TEXT NOT NULL DEFAULT 'EUR',
      marlena_gross_income REAL NOT NULL DEFAULT 1700.0,
      marlena_net_income REAL NOT NULL DEFAULT 1700.0,
      marlena_ryczalt_rate REAL NOT NULL DEFAULT 0.12,
      marlena_zus_social_pln REAL NOT NULL DEFAULT 1600.0,
      marlena_health_pln REAL NOT NULL DEFAULT 700.0,
      marlena_tax_form TEXT NOT NULL DEFAULT 'ryczalt',
      marlena_deductible_costs_pln REAL NOT NULL DEFAULT 0.0,
      marlena_zus_type TEXT NOT NULL DEFAULT 'standard',
      marlena_reserves REAL NOT NULL DEFAULT 5000.0,
      marlena_reserves_currency TEXT NOT NULL DEFAULT 'EUR',
      joint_reserves REAL NOT NULL DEFAULT 5000.0,
      joint_reserves_currency TEXT NOT NULL DEFAULT 'EUR',
      valencia_burn_amount REAL NOT NULL DEFAULT 2350.0,
      valencia_burn_currency TEXT NOT NULL DEFAULT 'EUR',
      warsaw_apartment_rent_pln REAL DEFAULT 3000.0,
      warsaw_apartment_rent_currency TEXT NOT NULL DEFAULT 'PLN',
      warsaw_apartment_admin_fee_pln REAL DEFAULT 800.0,
      warsaw_apartment_admin_fee_currency TEXT NOT NULL DEFAULT 'PLN',
      warsaw_ryczalt_tax_rate REAL DEFAULT 0.085,
      liquid_reserves_eur REAL DEFAULT 15000.0,
      exchange_rate_eur_pln REAL DEFAULT 4.30,
      housing_warsaw_gross_pln REAL NOT NULL DEFAULT 3000.0,
      housing_warsaw_czynsz_pln REAL NOT NULL DEFAULT 800.0,
      housing_warsaw_tax_rate REAL NOT NULL DEFAULT 0.085,
      housing_warsaw_reserve_pln REAL NOT NULL DEFAULT 0.0,
      housing_exchange_rate REAL NOT NULL DEFAULT 4.30,
      housing_include_warsaw_in_solvency INTEGER NOT NULL DEFAULT 1,
      housing_patryk_income REAL NOT NULL DEFAULT 2500.0,
      housing_patryk_currency TEXT NOT NULL DEFAULT 'EUR',
      housing_marlena_income REAL NOT NULL DEFAULT 1700.0,
      housing_marlena_currency TEXT NOT NULL DEFAULT 'EUR',
      housing_debts REAL NOT NULL DEFAULT 0.0,
      housing_debts_currency TEXT NOT NULL DEFAULT 'EUR',
      split_ratio_patryk_percent REAL NOT NULL DEFAULT 50.0,
      has_completed_onboarding INTEGER DEFAULT 0,
      setup_core_completed INTEGER NOT NULL DEFAULT 0,
      setup_last_updated_by TEXT,
      setup_last_updated_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await c.execute(`
    CREATE TABLE IF NOT EXISTS transit_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL DEFAULT 'fuel',
      timestamp TEXT NOT NULL,
      location_or_highway TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'FR',
      amount_eur REAL NOT NULL,
      currency_original TEXT DEFAULT 'EUR',
      amount_original REAL,
      liters REAL,
      price_per_liter_eur REAL,
      odometer_km REAL,
      receipt_ref TEXT,
      is_electronic_badge INTEGER DEFAULT 0,
      payer TEXT DEFAULT 'Both',
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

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
