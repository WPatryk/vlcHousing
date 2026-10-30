import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: session.value }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const directory = mkdtempSync(path.join(tmpdir(), "vlc-trip-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "trip.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
beforeAll(async () => { database = await import("./index"); await database.initializeDatabase(); });
afterAll(() => { database.client.close();  vi.unstubAllEnvs(); });
it("creates one household plan without receipts or booked stays and preserves edits on repeat bootstrap", async () => {
  const { seedDatabase } = await import("./seed");
  await seedDatabase();
  const first = await database.client.execute("SELECT arrival_at, pinned_anchors FROM trip_plan");
  expect(first.rows).toHaveLength(1);
  expect(first.rows[0].arrival_at).toBe("2026-11-06T15:00:00+01:00");
  expect(first.rows[0].pinned_anchors).toBe("arrival,days");
  expect((await database.client.execute("SELECT * FROM transit_receipts")).rows).toHaveLength(0);
  expect((await database.client.execute("SELECT * FROM transit_logs")).rows).toHaveLength(0);
  expect((await database.client.execute("SELECT * FROM trip_overnight_stays")).rows).toHaveLength(0);
  await database.client.execute("UPDATE trip_plan SET equipment_3pmsf = 'yes'");
  await database.initializeDatabase();
  await seedDatabase();
  expect((await database.client.execute("SELECT equipment_3pmsf FROM trip_plan")).rows[0].equipment_3pmsf).toBe("yes");
  expect((await database.client.execute("SELECT pets_count, pet_names FROM relocation_profile")).rows[0]).toMatchObject({ pets_count: 2, pet_names: "Mimi & Gucio" });
});

it("saves real trip actions across signed partner sessions and rejects tampering", async () => {
  const { signCookie } = await import("@/lib/auth");
  const actions = await import("@/app/actions");
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  session.value = await signCookie("Patryk");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, mainBreakMinutes: 65, expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: true });
  session.value = await signCookie("Marlena");
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { mainBreakMinutes: 65, updatedBy: "Patryk" } } });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, pinnedAnchors: ["arrival"] })).toMatchObject({ success: false, fieldErrors: { pinnedAnchors: expect.any(Array) } });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, updatedBy: "Patryk" })).toMatchObject({ success: false });
  session.value = "Marlena.forged";
  expect(await actions.recordCheckinAction({ germanConnection: "a72", nodeId: "pl-warszawa", kmFromStart: 0, source: "tap", at: "2026-11-03T07:00:00+01:00" })).toMatchObject({ success: false });
});

it("preserves real receipts and logs when purging exact historical sample signatures twice", async () => {
  const c = database.client;
  await c.execute({ sql: "INSERT INTO transit_receipts (timestamp, location_or_highway, amount_eur, receipt_ref, notes) VALUES (?, ?, ?, ?, ?)", args: ["2026-11-15T09:30:00Z", "Orlen Konin Północ (A2 Motorway)", 74.69, "ORL-WAW-01", "Fuel Fill-up: 48.5L @ €1.54/L"] });
  await c.execute({ sql: "INSERT INTO transit_receipts (timestamp, location_or_highway, amount_eur, receipt_ref, notes) VALUES (?, ?, ?, ?, ?)", args: ["2026-11-15T09:30:00Z", "Orlen Konin Północ (A2 Motorway)", 80, "ORL-WAW-01", "Real household receipt"] });
  await c.execute("INSERT INTO transit_logs (departure_time, start_location, end_location, notes) VALUES ('2026-11-03T07:00:00+01:00', 'Warsaw', 'Wrocław', 'Real driving log')");
  await database.initializeDatabase();
  await database.initializeDatabase();
  expect((await c.execute("SELECT amount_eur, notes FROM transit_receipts")).rows).toEqual([expect.objectContaining({ amount_eur: 80, notes: "Real household receipt" })]);
  expect((await c.execute("SELECT notes FROM transit_logs")).rows).toEqual([expect.objectContaining({ notes: "Real driving log" })]);
});

it("persists stays, locks and check-ins for the other partner and supports cancel and undo", async () => {
  const actions = await import("@/app/actions");
  const { signCookie } = await import("@/lib/auth");
  session.value = await signCookie("Patryk");
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1, nodeId: "de-dresden", notes: "Household selected town; hotel not booked" })).toMatchObject({ success: true });
  expect(await actions.lockOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1 })).toMatchObject({ success: true, data: { status: "locked", updatedBy: "Patryk" } });
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1, nodeId: "fr-mulhouse" })).toMatchObject({ success: false });
  const checkin = await actions.recordCheckinAction({ germanConnection: "a72", nodeId: "pl-warszawa", kmFromStart: 0, source: "tap", at: "2026-11-03T07:00:00+01:00" });
  expect(checkin).toMatchObject({ success: true, data: { createdBy: "Patryk" } });
  session.value = await signCookie("Marlena");
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { stays: [expect.objectContaining({ nodeId: "de-dresden", status: "locked" })], checkins: [expect.objectContaining({ createdBy: "Patryk" })] } });
  expect(await actions.cancelOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1 })).toMatchObject({ success: true, data: { status: "cancelled", updatedBy: "Marlena" } });
  if (!checkin.success) throw new Error("Check-in failed");
  expect(await actions.undoCheckinAction({ id: checkin.data.id })).toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { checkins: [] } });
  expect(await actions.recordCheckinAction({ germanConnection: "a72", nodeId: "pl-warszawa", kmFromStart: 100, source: "tap", at: "2026-11-03T07:00:00+01:00" })).toMatchObject({ success: false });
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 2, nodeId: "not-a-route-node" })).toMatchObject({ success: false });
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1, nodeId: "es-girona" })).toMatchObject({ success: true });
  expect(await actions.lockOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1 })).toMatchObject({ success: false });
});

it("keeps both existing profile writers and trip settings in sync without losing household data", async () => {
  const actions = await import("@/app/actions");
  const { signCookie } = await import("@/lib/auth");
  session.value = await signCookie("Patryk");
  await actions.updateRelocationProfileAction({ expectedPlanVersion: await currentVersion(), moveDate: "2026-11-07" });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { arrivalAt: "2026-11-07T15:00:00+01:00", pinnedAnchors: "arrival,days" } } });
  await actions.saveSetupCoreAction({ expectedPlanVersion: await currentVersion(), moveDate: "2026-11-08", originCity: "Warsaw", destinationCity: "Valencia" });
  expect((await actions.getRelocationProfileAction())).toMatchObject({ moveDate: "2026-11-08", petsCount: 2, petNames: "Mimi & Gucio", patrykMonthlyIncomePln: 26000 });
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: true });
  expect((await actions.getRelocationProfileAction())).toMatchObject({ moveDate: "2026-11-06" });
});

it("rejects invalid equipment, route, driving limits and check-in sources without changing saved settings", async () => {
  const actions = await import("@/app/actions");
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  const { signCookie } = await import("@/lib/auth");
  session.value = await signCookie("Patryk");
  for (const changes of [{ equipment3pmsf: "probably" }, { activeRouteId: "R9" }, { preferredBlockMinutes: 301, maxBlockMinutes: 300 }, { pinnedAnchors: ["days", "days"] }]) {
    expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, ...changes, expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: false });
  }
  expect(await actions.recordCheckinAction({ germanConnection: "a72", kmFromStart: 0, source: "gps", at: "2026-11-03T07:00:00+01:00" })).toMatchObject({ success: false, fieldErrors: { lat: expect.any(Array) } });
  expect(await actions.updateRelocationProfileAction({ expectedPlanVersion: await currentVersion(), moveDate: "0001-01-01" })).toMatchObject({ success: false });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { arrivalAt: "2026-11-06T15:00:00+01:00", mainBreakMinutes: 60 } } });
});

it("seeds one road-trip milestone per planned day with real node names and replaces only legacy sample legs", async () => {
  const c = database.client;
  const trip = (await c.execute("SELECT days FROM trip_plan")).rows[0];
  const seeded = (await c.execute("SELECT title, location FROM milestones WHERE track = 'road_trip' AND ics_uid LIKE 'trip-day-%' ORDER BY ics_uid")).rows;
  expect(seeded).toHaveLength(Number(trip.days));
  for (const row of seeded) expect(String(row.title)).toContain(String(row.location));
  await c.execute("DELETE FROM milestones WHERE track = 'road_trip'");
  await c.execute("INSERT INTO milestones (phase, phase_id, track, title, description, target_date, priority, status, assigned_to, location) VALUES ('Phase 3: Road & Pet Transit', 3, 'road_trip', 'Route A Leg 1: Warsaw ➔ Nuremberg (780 km, secure garage)', 'sample', '2026-11-15', 'high', 'pending', 'Patryk', 'Nuremberg')");
  await c.execute("INSERT INTO milestones (phase, phase_id, track, title, description, target_date, priority, status, assigned_to, location) VALUES ('Phase 3: Road & Pet Transit', 3, 'road_trip', 'Book pet-friendly rest stop', 'user task', '2026-11-04', 'high', 'pending', 'Marlena', 'Dresden')");
  await database.initializeDatabase();
  const titles = (await c.execute("SELECT title FROM milestones WHERE track = 'road_trip'")).rows.map(row => String(row.title));
  expect(titles).toContain("Book pet-friendly rest stop");
  expect(titles.filter(title => title.startsWith("Trip day "))).toHaveLength(Number(trip.days));
  expect(titles.some(title => title.startsWith("Route A Leg"))).toBe(false);
});

it("reloads hotel default, equipment and vehicle edits from real SQLite and rejects invalid hotel prices", async () => {
  const { signCookie } = await import("@/lib/auth");
  const actions = await import("@/app/actions");
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  session.value = await signCookie("Patryk");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, hotelNightRateEur: 125, equipment3pmsf: "yes", carriesSocksOrChains: true, expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: true });
  expect(await actions.updateRelocationProfileAction({ loadedConsumptionLPer100Km: 9, vehicleHeightWithBoxM: 2.1 })).toMatchObject({ success: true });
  await database.initializeDatabase();
  session.value = await signCookie("Marlena");
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { hotelNightRateEur: 125, equipment3pmsf: "yes", carriesSocksOrChains: true } } });
  expect(await actions.getRelocationProfileAction()).toMatchObject({ loadedConsumptionLPer100Km: 9, vehicleHeightWithBoxM: 2.1 });
  const { createClient } = await import("@libsql/client");
  const reloaded = createClient({ url: `file:${path.join(directory, "trip.db").replace(/\\/g, "/")}` });
  try {
    expect((await reloaded.execute("SELECT hotel_night_rate_eur, equipment_3pmsf, carries_socks_or_chains FROM trip_plan")).rows[0]).toMatchObject({ hotel_night_rate_eur: 125, equipment_3pmsf: "yes", carries_socks_or_chains: 1 });
  } finally { reloaded.close(); }
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, hotelNightRateEur: -1, expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: false, fieldErrors: { hotelNightRateEur: expect.any(Array) } });
});

async function currentVersion() {
  const state = await (await import("@/app/actions")).getTripStateAction();
  if (!state.success) throw new Error(state.error);
  return state.data.plan.planVersion;
}
