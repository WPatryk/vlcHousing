import { readFileSync, writeFileSync } from "node:fs";
import { afterAll, expect, it, vi } from "vitest";
import { currentPosition, snapToRoute } from "@/lib/routes/position";
import { composeRoute } from "@/lib/routes/route_catalog";

const session = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: session.value }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

if (process.env.TURSO_DATABASE_URL !== undefined) throw new Error("Remote DB variable is set");
if (/^TURSO_/m.test(readFileSync(".env.local", "utf8"))) throw new Error("Remote DB configuration found");
if (process.env.E2E_DATABASE_PATH) throw new Error("Probe must use the worktree local database");

let database: typeof import("@/db/index");
afterAll(() => { database?.client.close(); });

it("records tap and odometer check-ins in local SQLite, rejects invalid positions, reads across partners and undoes", async () => {
  database = await import("@/db/index");
  await database.initializeDatabase();
  const actions = await import("@/app/actions");
  const { signCookie } = await import("@/lib/auth");
  session.value = await signCookie("Patryk");
  const before = await actions.getTripStateAction();
  if (!before.success) throw new Error(before.error);
  const existingIds = before.data.checkins.map(row => row.id);
  const recordedIds: number[] = [];
  try {
    const tap = await actions.recordCheckinAction({ source: "tap", nodeId: "de-dresden", kmFromStart: 647.2, at: "2026-11-03T15:00:00+01:00" });
    expect(tap).toMatchObject({ success: true, data: { source: "tap", kmFromStart: 647.2, createdBy: "Patryk" } });
    if (!tap.success) throw new Error(tap.error);
    recordedIds.push(tap.data.id);
    const odometer = await actions.recordCheckinAction({ source: "odometer", odometerKm: 10700, kmFromStart: 700, at: "2026-11-03T16:00:00+01:00" });
    expect(odometer).toMatchObject({ success: true, data: { kmFromStart: 700, odometerKm: 10700 } });
    if (!odometer.success) throw new Error(odometer.error);
    recordedIds.push(odometer.data.id);
    expect(await actions.recordCheckinAction({ source: "odometer", odometerKm: 15000, kmFromStart: 5000, at: "2026-11-03T17:00:00+01:00" })).toMatchObject({ success: false, error: "Check-in is beyond the active route" });
    expect(await actions.recordCheckinAction({ source: "tap", nodeId: "de-dresden", kmFromStart: 10, at: "2026-11-03T17:00:00+01:00" })).toMatchObject({ success: false, error: "Check-in kilometres do not match the route node" });
    session.value = await signCookie("Marlena");
    const read = await actions.getTripStateAction();
    if (!read.success) throw new Error(read.error);
    expect(currentPosition(read.data.checkins.filter(row => recordedIds.includes(row.id)))).toMatchObject({ kmFromStart: 700, source: "odometer", createdBy: "Patryk" });
    expect(await actions.undoCheckinAction({ id: odometer.data.id })).toMatchObject({ success: true });
    const undone = await actions.getTripStateAction();
    if (!undone.success) throw new Error(undone.error);
    expect(currentPosition(undone.data.checkins.filter(row => recordedIds.includes(row.id)))).toMatchObject({ kmFromStart: 647.2, source: "tap" });
    console.log("SQLite action probe: tap, odometer, both invalid positions, cross-partner read and undo passed");
  } finally {
    for (const id of recordedIds) {
      const state = await actions.getTripStateAction();
      if (state.success && state.data.checkins.some(row => row.id === id)) await actions.undoCheckinAction({ id });
    }
  }
  const final = await actions.getTripStateAction();
  if (!final.success) throw new Error(final.error);
  expect(final.data.checkins.map(row => row.id)).toEqual(existingIds);
});

it("probes real catalog coordinates without routing services", () => {
  const route = composeRoute("R1", "PL_S8_A4");
  const probes = [
    { place: "Görlitz A4", lat: 51.1997, lng: 14.9591 },
    { place: "Dresden A4", lat: 51.0772, lng: 13.6836 },
    { place: "Paris centre", lat: 48.8566, lng: 2.3522 },
    { place: "Mulhouse", lat: 47.7650, lng: 7.3301 },
    { place: "Valencia", lat: 39.4692, lng: -0.3763 },
  ].map(probe => ({ place: probe.place, ...snapToRoute(route, probe.lat, probe.lng) }));
  console.log(JSON.stringify(probes, null, 2));
  writeFileSync(".scratch/roadmap-trip-planner/evidence/41-5/catalog-probes.json", JSON.stringify(probes, null, 2));
  expect(probes[0].kmFromStart).toBeCloseTo(547.4, 1);
  expect(probes[1].kmFromStart).toBeCloseTo(647.2, 1);
  expect(probes[2].status).toBe("off_route");
  expect(probes[4].kmFromStart).toBeCloseTo(2766.8, 1);
});
