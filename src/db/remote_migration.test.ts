import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ROOF_COLUMNS = ["roof_box_fitted", "vehicle_height_with_box_m", "roof_load_limit_kg", "roof_box_speed_cap_kmh", "loaded_consumption_l_per_100_km"];
const CARGO_ROOF_COLUMNS = ["roof_bars_kg", "roof_box_empty_kg"];
const SAMPLE_TITLES = ["Route A Leg 1: Warsaw ➔ Nuremberg (780 km, secure garage)", "Route A Leg 2: Nuremberg ➔ Valence (730 km, gated hotel)",
  "Route A Leg 3: Valence ➔ Girona (620 km, CCTV monitored garage)", "Route A Leg 4: Girona ➔ Valencia (450 km toll-free AP-7)"];

const STEP_11_TABLES = ["papers", "paper_items", "pets", "pet_travel"];
const STEP_11_STEP_COLUMNS = ["days_from_flight", "updated_at"];

let database: typeof import("./index");

/** Loads ./index against an isolated local file; `remote` sets the flag only for this process, never a network URL. */
async function openDatabase(remote: boolean) {
  const directory = mkdtempSync(path.join(tmpdir(), "vlc-remote-"));
  vi.resetModules();
  vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "sim.db"));
  vi.stubEnv("TURSO_DATABASE_URL", remote ? `file:${directory.split(path.sep).join("/")}/remote-sim.db` : "");
  database = await import("./index");
  return database.client;
}

/** Rebuilds a pre-ticket production shape: no trip or step 11 tables, no roof-box or pet step offset columns, legacy fixtures and a user profile. */
async function seedOldProductionShape() {
  const c = database.client;
  await database.createAllTables(c);
  for (const table of ["trip_plan", "trip_overnight_stays", "trip_checkins", "paper_items", "papers", "pets", "pet_travel"]) await c.execute(`DROP TABLE ${table}`);
  for (const column of STEP_11_STEP_COLUMNS) await c.execute(`ALTER TABLE pet_transit_steps DROP COLUMN ${column}`);
  for (const column of ROOF_COLUMNS) await c.execute(`ALTER TABLE relocation_profile DROP COLUMN ${column}`);
  for (const column of CARGO_ROOF_COLUMNS) await c.execute(`ALTER TABLE relocation_profile DROP COLUMN ${column}`);
  await c.execute("ALTER TABLE cargo_boxes DROP COLUMN placement");
  await c.execute("INSERT INTO cargo_boxes (box_number, channel, title, weight_kg) VALUES ('Box #07', 'Car Trunk', 'Existing household box', 12.5)");
  await c.execute("INSERT INTO relocation_profile (move_date) VALUES ('2026-11-15')");
  await c.execute({ sql: "INSERT INTO transit_receipts (timestamp, location_or_highway, amount_eur, receipt_ref, notes) VALUES (?, ?, ?, ?, ?)", args: ["2026-11-15T09:30:00Z", "Orlen Konin Północ (A2 Motorway)", 74.69, "ORL-WAW-01", "Fuel Fill-up: 48.5L @ €1.54/L"] });
  await c.execute({ sql: "INSERT INTO transit_logs (departure_time, arrival_time, start_location, end_location, start_km, end_km, driver, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", args: ["2026-11-15T08:00:00Z", "2026-11-15T12:30:00Z", "Warsaw (Departure)", "Frankfurt (Oder) Border", 0, 480, "Patryk", "Smooth run on A2, quick dog walk at MOP."] });
  for (const title of SAMPLE_TITLES) {
    await c.execute({ sql: "INSERT INTO milestones (phase, phase_id, track, title, target_date, status) VALUES ('Phase 3: Road & Pet Transit', 3, 'road_trip', ?, '2026-11-15', 'pending')", args: [title] });
  }
}

async function columnNames(table: string) {
  return (await database.client.execute(`PRAGMA table_info(${table})`)).rows.map(row => String(row.name));
}

afterEach(() => { database.client.close(); vi.unstubAllEnvs(); });

describe("additive startup migrations on a remote-mode database (simulated with a local file)", () => {
  beforeEach(async () => { await openDatabase(true); await seedOldProductionShape(); });

  it("reports remote mode and withholds destructive migrations", () => {
    expect(database.isRemoteDatabase()).toBe(true);
    expect(database.shouldRunDestructiveMigrations()).toBe(false);
  });

  it("adds tables, columns and one default plan row but rewrites and purges nothing, idempotently", async () => {
    const c = database.client;
    await database.initializeDatabase();
    await database.initializeDatabase();
    const tables = (await c.execute("SELECT name FROM sqlite_master WHERE type='table'")).rows.map(row => String(row.name));
    expect(tables).toEqual(expect.arrayContaining(["trip_plan", "trip_overnight_stays", "trip_checkins"]));
    expect(await columnNames("relocation_profile")).toEqual(expect.arrayContaining([...ROOF_COLUMNS, ...CARGO_ROOF_COLUMNS]));
    expect(await columnNames("cargo_boxes")).toContain("placement");
    expect((await c.execute("SELECT title, weight_kg, placement FROM cargo_boxes")).rows).toEqual([expect.objectContaining({ title: "Existing household box", weight_kg: 12.5, placement: "trunk" })]);
    expect((await c.execute("SELECT roof_bars_kg, roof_box_empty_kg FROM relocation_profile")).rows[0]).toMatchObject({ roof_bars_kg: 5, roof_box_empty_kg: 15 });
    const plan = (await c.execute("SELECT arrival_at, days, active_route_id, pinned_anchors FROM trip_plan")).rows;
    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({ arrival_at: "2026-11-06T15:00:00+01:00", days: 4, active_route_id: "R1", pinned_anchors: "arrival,days" });
    expect((await c.execute("SELECT move_date FROM relocation_profile")).rows).toEqual([expect.objectContaining({ move_date: "2026-11-15" })]);
    expect((await c.execute("SELECT * FROM transit_receipts")).rows).toHaveLength(1);
    expect((await c.execute("SELECT * FROM transit_logs")).rows).toHaveLength(1);
    expect((await c.execute("SELECT title FROM milestones WHERE track = 'road_trip'")).rows.map(row => String(row.title)).sort()).toEqual([...SAMPLE_TITLES].sort());
  });

  it("adds and seeds the Papers and Pets tables and pet step columns, and a second startup changes nothing", async () => {
    const c = database.client;
    const tableNames = async () => (await c.execute("SELECT name FROM sqlite_master WHERE type='table'")).rows.map(row => String(row.name));
    const snapshot = async () => Promise.all(["papers", "paper_items", "pets", "pet_travel", "pet_transit_steps"].map(async table => (await c.execute(`SELECT * FROM ${table} ORDER BY id`)).rows));
    const tablesBefore = await tableNames();
    for (const table of STEP_11_TABLES) expect(tablesBefore).not.toContain(table);
    const stepColumnsBefore = await columnNames("pet_transit_steps");
    for (const column of STEP_11_STEP_COLUMNS) expect(stepColumnsBefore).not.toContain(column);

    await database.initializeDatabase();
    const afterFirst = await snapshot();
    await database.initializeDatabase();

    expect(await tableNames()).toEqual(expect.arrayContaining(STEP_11_TABLES));
    expect(await columnNames("pet_transit_steps")).toEqual(expect.arrayContaining(STEP_11_STEP_COLUMNS));
    expect((await c.execute("SELECT COUNT(*) AS n FROM papers")).rows[0].n).toBe(8);
    expect((await c.execute("SELECT id, flight_on FROM pet_travel")).rows).toEqual([expect.objectContaining({ id: 1, flight_on: "2026-12-30" })]);
    expect((await c.execute("SELECT days_from_flight FROM pet_transit_steps ORDER BY sort_order")).rows.map(row => row.days_from_flight)).toEqual([-35, -30, -21, -14, -2, 30]);
    expect(await snapshot()).toEqual(afterFirst);
  });

  it("adds the hotel default to an existing trip row without rewriting choices, twice", async () => {
    await database.initializeDatabase();
    const c = database.client;
    await c.execute("UPDATE trip_plan SET active_route_id = 'R2', equipment_3pmsf = 'yes'");
    await c.execute("ALTER TABLE trip_plan DROP COLUMN hotel_night_rate_eur");
    await database.initializeDatabase();
    expect((await c.execute("SELECT hotel_night_rate_eur, active_route_id, equipment_3pmsf FROM trip_plan")).rows[0]).toMatchObject({ hotel_night_rate_eur: 100, active_route_id: "R2", equipment_3pmsf: "yes" });
    await c.execute("UPDATE trip_plan SET hotel_night_rate_eur = 135");
    await database.initializeDatabase();
    expect((await c.execute("SELECT hotel_night_rate_eur FROM trip_plan")).rows[0].hotel_night_rate_eur).toBe(135);
  });

  it("adds trip_checkins.route_id to existing check-ins without rewriting them, twice", async () => {
    await database.initializeDatabase();
    const c = database.client;
    await c.execute("INSERT INTO trip_checkins (km_from_start, source, at, created_by) VALUES (225.1, 'tap', '2026-11-03T09:00:00Z', 'Patryk')");
    await c.execute("ALTER TABLE trip_checkins DROP COLUMN route_id");
    expect(await columnNames("trip_checkins")).not.toContain("route_id");
    await database.initializeDatabase();
    await database.initializeDatabase();
    expect(await columnNames("trip_checkins")).toContain("route_id");
    expect((await c.execute("SELECT km_from_start, route_id FROM trip_checkins")).rows).toEqual([expect.objectContaining({ km_from_start: 225.1, route_id: null })]);
  });

  it("keeps the page, profile and backup reads working afterwards", async () => {
    await database.initializeDatabase();
    const schema = await import("./schema");
    expect(await database.db.query.tripPlan.findFirst()).toMatchObject({ id: 1, activeRouteId: "R1" });
    expect(await database.db.query.relocationProfile.findFirst()).toMatchObject({ moveDate: "2026-11-15", roofBoxFitted: true, roofLoadLimitKg: 75, roofBarsKg: 5, roofBoxEmptyKg: 15 });
    expect(await database.db.select().from(schema.cargoBoxes)).toEqual([expect.objectContaining({ title: "Existing household box", placement: "trunk" })]);
    expect(await database.db.select().from(schema.tripPlan)).toHaveLength(1);
    expect(await database.db.select().from(schema.tripOvernightStays)).toEqual([]);
    expect(await database.db.select().from(schema.tripCheckins)).toEqual([]);
  });
});

describe("local mode and fresh databases", () => {
  it("still purges legacy fixtures locally", async () => {
    await openDatabase(false);
    await seedOldProductionShape();
    expect(database.shouldRunDestructiveMigrations()).toBe(true);
    await database.initializeDatabase();
    const c = database.client;
    expect((await c.execute("SELECT * FROM transit_receipts")).rows).toHaveLength(0);
    expect((await c.execute("SELECT * FROM transit_logs")).rows).toHaveLength(0);
  });

  it("creates the roof-box columns from createAllTables alone", async () => {
    await openDatabase(false);
    await database.createAllTables();
    expect(await columnNames("relocation_profile")).toEqual(expect.arrayContaining([...ROOF_COLUMNS, ...CARGO_ROOF_COLUMNS]));
    expect(await columnNames("cargo_boxes")).toContain("placement");
  });
});
