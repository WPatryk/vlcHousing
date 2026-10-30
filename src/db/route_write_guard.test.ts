import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: session.value }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const directory = mkdtempSync(path.join(tmpdir(), "vlc-route-guard-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "trip.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
beforeAll(async () => { database = await import("./index"); await database.initializeDatabase(); });
afterAll(() => { database.client.close(); vi.unstubAllEnvs(); });

async function activeRoute() {
  return (await database.client.execute("SELECT active_route_id FROM trip_plan")).rows[0].active_route_id;
}

it("rejects settings writes made from a stale route and requires confirmation once progress exists", async () => {
  const actions = await import("@/app/actions");
  const { signCookie } = await import("@/lib/auth");
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  const loaded = { ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R1" as const };
  // Both partners load R1. Marlena switches to R2 (no progress yet, so no confirmation) and checks in.
  session.value = await signCookie("Marlena");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...loaded, activeRouteId: "R2", expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: true });
  expect(await actions.recordCheckinAction({ germanConnection: "a72", nodeId: "pl-warszawa", kmFromStart: 0, source: "tap", at: "2026-11-03T07:00:00+01:00" })).toMatchObject({ success: true });
  // Patryk saves the still-open R1 settings form: rejected, route stays R2.
  session.value = await signCookie("Patryk");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...loaded, mainBreakMinutes: 65, expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: false, error: expect.stringContaining("route") });
  expect(await activeRoute()).toBe("R2");
  // A stale undo/apply that carries an older route is rejected the same way.
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...loaded, expectedRouteId: "R2", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: false, error: "ROUTE_CHANGE_CONFIRMATION_REQUIRED" });
  expect(await activeRoute()).toBe("R2");
  // Writes that keep the route stay allowed with current knowledge, and a confirmed switch succeeds.
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...loaded, activeRouteId: "R2", mainBreakMinutes: 65, expectedRouteId: "R2", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: true });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...loaded, expectedRouteId: "R2", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4", confirmRouteChange: true })).toMatchObject({ success: true });
  expect(await activeRoute()).toBe("R1");
});

it("counts legacy check-ins without a route as progress and an expected route is required", async () => {
  const actions = await import("@/app/actions");
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  await database.client.execute("DELETE FROM trip_checkins");
  await database.client.execute("INSERT INTO trip_checkins (node_id, km_from_start, source, at, created_by, route_id) VALUES ('pl-warszawa', 0, 'tap', '2026-11-03T07:00:00+01:00', 'Patryk', NULL)");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R3", expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" })).toMatchObject({ success: false, error: "ROUTE_CHANGE_CONFIRMATION_REQUIRED" });
  expect(await actions.saveTripSettingsAction(DEFAULT_TRIP_SETTINGS)).toMatchObject({ success: false, fieldErrors: { expectedRouteId: expect.any(Array) } });
  expect(await activeRoute()).toBe("R1");
});

it("rejects changing the Polish entry leg after progress even with route-change confirmation", async () => {
  const actions = await import("@/app/actions");
  const { signCookie } = await import("@/lib/auth");
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  session.value = await signCookie("Patryk");
  await database.client.execute("DELETE FROM trip_checkins");
  await database.client.execute("UPDATE trip_plan SET active_route_id = 'R1', entry_leg = 'PL_S8_A4'");
  expect(await actions.recordCheckinAction({ germanConnection: "a72", nodeId: "pl-warszawa", kmFromStart: 0, source: "tap", at: "2026-11-03T09:00:00+01:00" })).toMatchObject({ success: true });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, entryLeg: "PL_A2", expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4", confirmRouteChange: true }))
    .toMatchObject({ success: false });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: {
    plan: { entryLeg: "PL_S8_A4" }, checkins: [expect.objectContaining({ nodeId: "pl-warszawa", kmFromStart: 0, routeId: "R1" })],
  } });
});

it("rejects an outdated entry-leg form before any progress is recorded", async () => {
  const actions = await import("@/app/actions");
  const { signCookie } = await import("@/lib/auth");
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  await database.client.execute("DELETE FROM trip_checkins");
  await database.client.execute("UPDATE trip_plan SET active_route_id = 'R1', entry_leg = 'PL_S8_A4'");
  session.value = await signCookie("Marlena");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, entryLeg: "PL_A2", expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" }))
    .toMatchObject({ success: true });
  session.value = await signCookie("Patryk");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" }))
    .toMatchObject({ success: false, error: expect.stringContaining("route") });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { entryLeg: "PL_A2" }, checkins: [] } });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_A2" }))
    .toMatchObject({ success: true });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1" }))
    .toMatchObject({ success: false, fieldErrors: { expectedEntryLeg: expect.any(Array) } });
});

it("protects other-corridor and legacy progress without blocking confirmed corridor restoration", async () => {
  const actions = await import("@/app/actions");
  const { signCookie } = await import("@/lib/auth");
  const { DEFAULT_TRIP_SETTINGS } = await import("@/lib/calculators/trip_settings");
  session.value = await signCookie("Patryk");
  await database.client.execute("DELETE FROM trip_checkins");
  await database.client.execute("UPDATE trip_plan SET active_route_id = 'R1', entry_leg = 'PL_S8_A4'");
  expect(await actions.recordCheckinAction({ germanConnection: "a72", nodeId: "pl-warszawa", kmFromStart: 0, source: "tap", at: "2026-11-03T07:00:00+01:00" })).toMatchObject({ success: true });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R2", expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4", confirmRouteChange: true }))
    .toMatchObject({ success: true });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, activeRouteId: "R2", entryLeg: "PL_A2", expectedRouteId: "R2", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" }))
    .toMatchObject({ success: false, error: expect.stringContaining("Polish entry leg") });
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R2", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4" }))
    .toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: {
    plan: { activeRouteId: "R1", entryLeg: "PL_S8_A4" }, checkins: [expect.objectContaining({ routeId: "R1", kmFromStart: 0 })],
  } });
  await database.client.execute("UPDATE trip_checkins SET route_id = NULL");
  expect(await actions.saveTripSettingsAction({ expectedPlanVersion: await currentVersion(), ...DEFAULT_TRIP_SETTINGS, entryLeg: "PL_A2", expectedRouteId: "R1", expectedConnection: "a72", expectedEntryLeg: "PL_S8_A4", confirmRouteChange: true }))
    .toMatchObject({ success: false, error: expect.stringContaining("Polish entry leg") });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: {
    plan: { entryLeg: "PL_S8_A4" }, checkins: [expect.objectContaining({ routeId: null, kmFromStart: 0 })],
  } });
});

async function currentVersion() {
  const state = await (await import("@/app/actions")).getTripStateAction();
  if (!state.success) throw new Error(state.error);
  return state.data.plan.planVersion;
}
