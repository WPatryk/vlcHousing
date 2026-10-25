import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, expect, it, vi } from "vitest";
const directory = mkdtempSync(path.join(tmpdir(), "vlc-schema-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "old.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });
it("upgrades an older local table without losing real household rows", async () => {
  database = await import("./index");
  await database.client.execute("CREATE TABLE properties (id INTEGER PRIMARY KEY, title TEXT, price REAL)");
  await database.client.execute("INSERT INTO properties (id, title, price) VALUES (27, 'Household saved listing', 1200)");
  await database.initializeDatabase();
  await database.initializeDatabase();
  expect((await database.client.execute("SELECT id, title, price, listing_type, assigned_to FROM properties")).rows).toEqual([expect.objectContaining({ id: 27, title: "Household saved listing", price: 1200, listing_type: "rent", assigned_to: "Both" })]);
  await expect(database.client.execute("SELECT vehicle_height_with_box_m, roof_load_limit_kg FROM relocation_profile")).resolves.toBeDefined();
});
