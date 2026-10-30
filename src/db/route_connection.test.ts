import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "@/lib/calculators/trip_settings";
import { buildTripDocuments } from "@/lib/export/trip_documents";
import { kmFromStart } from "@/lib/routes/route_catalog";

const session = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: session.value }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const directory = mkdtempSync(path.join(tmpdir(), "vlc-connection-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "trip.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
let actions: typeof import("@/app/actions");
beforeAll(async () => {
  database = await import("./index");
  await database.initializeDatabase();
  actions = await import("@/app/actions");
});
beforeEach(async () => {
  await database.client.execute("DELETE FROM trip_checkins");
  await database.client.execute("DELETE FROM trip_overnight_stays");
  const { tripPlan } = await import("./schema");
  const plan = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
  await database.db.update(tripPlan).set({ ...plan, pinnedAnchors: plan.pinnedAnchors.join(",") }).where(eq(tripPlan.id, 1));
  session.value = await (await import("@/lib/auth")).signCookie("Patryk");
});
afterAll(() => { database.client.close(); vi.unstubAllEnvs(); });

it("saves an empty trip's connection for both partners and rejects an outdated same-route screen", async () => {
  const request = { ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72" };
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...request, germanConnection: "hermsdorf" })).toMatchObject({ success: true });
  session.value = await (await import("@/lib/auth")).signCookie("Marlena");
  const saved = await actions.getTripStateAction();
  expect(saved).toMatchObject({ success: true, data: { plan: { germanConnection: "hermsdorf", updatedBy: "Patryk" } } });
  expect(await actions.saveTripSettingsAction({ ...request, expectedPlanVersion: await currentVersion() })).toMatchObject({ success: false, error: expect.stringContaining("Reload") });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...request, expectedConnection: "hermsdorf" })).toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { germanConnection: "a72", updatedBy: "Marlena" } } });
});

it.each([
  { source: "tap", nodeId: "de-nuernberg", kmFromStart: 991.2 },
  { source: "gps", lat: 49.3871, lng: 11.1515, accuracyM: 20, kmFromStart: 991.2 },
  { source: "odometer", odometerKm: 10000, kmFromStart: 991.2 },
])("keeps recorded $source history on its original path without changing rows", async payload => {
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, germanConnection: "hermsdorf",
    expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72" })).toMatchObject({ success: true });
  expect(await actions.recordCheckinAction({ ...payload, at: "2026-11-04T07:00:00+01:00" })).toMatchObject({ success: true });
  const before = await actions.getTripStateAction();
  session.value = await (await import("@/lib/auth")).signCookie("Marlena");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "hermsdorf" }))
    .toMatchObject({ success: false, error: expect.stringContaining("German connection cannot change") });
  expect(await actions.getTripStateAction()).toEqual(before);
});

it.each([false, true])("preserves a saved Hermsdorf stop and its reopened documents (booked: %s)", async isBooked => {
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, germanConnection: "hermsdorf",
    expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72" })).toMatchObject({ success: true });
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1, nodeId: "de-hermsdorfer-kreuz", hotelName: "Compatibility hotel",
    address: "Synthetic booking address", bookingRef: "TEST-64", phone: "123", nightRateEur: 120 })).toMatchObject({ success: true });
  if (isBooked) expect(await actions.lockOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1 })).toMatchObject({ success: true });
  const before = await actions.getTripStateAction();
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "hermsdorf" }))
    .toMatchObject({ success: false, error: expect.stringContaining("German connection cannot change") });
  const after = await actions.getTripStateAction();
  expect(after).toEqual(before);
  if (!after.success) throw new Error("Expected saved trip");
  const documents = buildTripDocuments(after.data);
  expect(kmFromStart(documents.route, "es-valencia")).toBe(2766.8);
  expect(documents.itinerary[0]).toMatchObject({ state: isBooked ? "locked" : "held", overnightNodeId: "de-hermsdorfer-kreuz" });
});

it("adds a legacy default to old SQLite tables without rewriting booking details or recorded kilometres", async () => {
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, germanConnection: "hermsdorf",
    expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72" })).toMatchObject({ success: true });
  expect(await actions.recordCheckinAction({ source: "tap", nodeId: "de-hermsdorfer-kreuz", kmFromStart: 791.6, at: "2026-11-03T16:00:00Z" })).toMatchObject({ success: true });
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1, nodeId: "de-hermsdorfer-kreuz", hotelName: "Legacy hotel", bookingRef: "KEEP-64" })).toMatchObject({ success: true });
  expect(await actions.lockOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1 })).toMatchObject({ success: true });
  const before = await actions.getTripStateAction();
  // Only this synthetic temporary DB loses the new columns to reproduce an old installation.
  await database.client.execute("ALTER TABLE trip_plan DROP COLUMN german_connection");
  await database.client.execute("ALTER TABLE trip_checkins DROP COLUMN german_connection");
  await database.initializeDatabase();
  const after = await actions.getTripStateAction();
  if (!before.success || !after.success) throw new Error("Expected saved trip");
  expect(after.data).toEqual({ ...before.data, plan: { ...before.data.plan, germanConnection: null } });
  expect(kmFromStart(buildTripDocuments(after.data).route, "es-valencia")).toBe(2766.8);
});

it("rejects unversioned old queued kilometres on A72 and requires the connection precondition on settings writes", async () => {
  expect(await actions.recordCheckinAction({ source: "odometer", odometerKm: 10000, kmFromStart: 1000, at: "2026-11-04T07:00:00Z" }))
    .toMatchObject({ success: false, error: expect.stringContaining("Reload") });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4" }))
    .toMatchObject({ success: false, fieldErrors: { expectedConnection: expect.any(Array) } });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { germanConnection: "a72" }, checkins: [] } });
});

it("automatically upgrades an empty old trip and recalculates its selected anchors", async () => {
  await database.client.execute("ALTER TABLE trip_plan DROP COLUMN german_connection");
  await database.client.execute("ALTER TABLE trip_plan ADD COLUMN german_connection TEXT");
  expect(await actions.upgradeTripConnectionAction({ expectedPlanVersion: await currentVersion(), expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "hermsdorf" }))
    .toMatchObject({ success: true, data: { hasChanged: true } });
  const saved = await actions.getTripStateAction();
  expect(saved).toMatchObject({ success: true, data: { plan: { germanConnection: "a72", arrivalAt: "2026-11-06T15:00:00+01:00", pinnedAnchors: "arrival,days" } } });
  if (!saved.success) throw new Error("Expected saved trip");
  expect(kmFromStart(buildTripDocuments(saved.data).route, "es-valencia")).toBe(2726);
});

it.each(["checkin", "held", "booked"])("keeps an unreviewed old trip on Hermsdorf when it has a %s", async record => {
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, germanConnection: "hermsdorf",
    expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72" })).toMatchObject({ success: true });
  if (record === "checkin") {
    expect(await actions.recordCheckinAction({ source: "tap", nodeId: "de-hermsdorfer-kreuz", kmFromStart: 791.6, at: "2026-11-03T16:00:00Z" })).toMatchObject({ success: true });
  } else {
    expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1, nodeId: "de-hermsdorfer-kreuz", hotelName: "Keep this stop" })).toMatchObject({ success: true });
    if (record === "booked") expect(await actions.lockOvernightStayAction({ expectedPlanVersion: await currentVersion(), nightIndex: 1 })).toMatchObject({ success: true });
  }
  await database.client.execute("ALTER TABLE trip_plan DROP COLUMN german_connection");
  await database.client.execute("ALTER TABLE trip_plan ADD COLUMN german_connection TEXT");
  const before = await actions.getTripStateAction();
  expect(await actions.upgradeTripConnectionAction({ expectedPlanVersion: await currentVersion(), expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "hermsdorf" }))
    .toMatchObject({ success: true, data: { hasChanged: false } });
  expect(await actions.getTripStateAction()).toEqual(before);
});

it("does not replace an explicit original-path choice and does not overwrite a partner's newer route", async () => {
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, germanConnection: "hermsdorf",
    expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72" })).toMatchObject({ success: true });
  expect(await actions.upgradeTripConnectionAction({ expectedPlanVersion: await currentVersion(), expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "hermsdorf" }))
    .toMatchObject({ success: true, data: { hasChanged: false } });
  await database.client.execute("ALTER TABLE trip_plan DROP COLUMN german_connection");
  await database.client.execute("ALTER TABLE trip_plan ADD COLUMN german_connection TEXT");
  await database.client.execute("UPDATE trip_plan SET active_route_id = 'R2'");
  expect(await actions.upgradeTripConnectionAction({ expectedPlanVersion: await currentVersion(), expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "hermsdorf" }))
    .toMatchObject({ success: false, error: expect.stringContaining("Reload") });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { activeRouteId: "R2", germanConnection: null } } });
});

async function currentVersion() {
  const state = await (await import("@/app/actions")).getTripStateAction();
  if (!state.success) throw new Error(state.error);
  return state.data.plan.planVersion;
}
