import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, expect, it, vi } from "vitest";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-pets-seed-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "fresh.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

const readRows = async (sql: string) => (await database.client.execute(sql)).rows.map((row) => ({ ...row }));
const readAll = async () => ({
  steps: await readRows("SELECT * FROM pet_transit_steps ORDER BY id"),
  travel: await readRows("SELECT * FROM pet_travel"),
  pets: await readRows("SELECT * FROM pets"),
});

it("starts a fresh database with the cat flight and the six steps counted from it, and no made-up cat", async () => {
  database = await import("./index");
  await database.initializeDatabase();

  expect(await readRows("SELECT id, flight_on FROM pet_travel")).toEqual([{ id: 1, flight_on: "2026-12-30" }]);
  expect(await readRows("SELECT step_code, title, days_from_flight, target_date, status, assigned_to, sort_order FROM pet_transit_steps ORDER BY sort_order")).toEqual([
    { step_code: "pet_microchip", title: "Mikroczip (ISO 11784/11785)", days_from_flight: -35, target_date: null, status: "pending", assigned_to: "Marlena", sort_order: 1 },
    { step_code: "pet_rabies", title: "Szczepienie na wściekliznę + 21 dni", days_from_flight: -30, target_date: null, status: "pending", assigned_to: "Marlena", sort_order: 2 },
    { step_code: "pet_passport", title: "Paszport UE dla zwierzęcia", days_from_flight: -21, target_date: null, status: "pending", assigned_to: "Marlena", sort_order: 3 },
    { step_code: "pet_carrier", title: "Transporter na lot", days_from_flight: -14, target_date: null, status: "pending", assigned_to: "Marlena", sort_order: 4 },
    { step_code: "pet_vet_check", title: "Kontrola u weterynarza 24–48 h przed lotem", days_from_flight: -2, target_date: null, status: "pending", assigned_to: "Marlena", sort_order: 5 },
    { step_code: "pet_rivia", title: "Rejestracja w RIVIA (do 30 dni po przylocie)", days_from_flight: 30, target_date: null, status: "pending", assigned_to: "Both", sort_order: 6 },
  ]);
  expect(await readRows("SELECT * FROM pets")).toEqual([]);
});

it("adds nothing on a second startup", async () => {
  const before = await readAll();

  await database.initializeDatabase();

  expect(await readAll()).toEqual(before);
});

it("does not bring back a deleted step or the first flight date after a restart", async () => {
  await database.client.execute("DELETE FROM pet_transit_steps WHERE step_code = 'pet_carrier'");
  await database.client.execute("UPDATE pet_travel SET flight_on = '2027-01-04'");
  const before = await readAll();

  await database.initializeDatabase();

  expect(await readAll()).toEqual(before);
});
