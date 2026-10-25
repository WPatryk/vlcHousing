import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: session.value }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const directory = mkdtempSync(path.join(tmpdir(), "vlc-cargo-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "cargo.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
let actions: typeof import("@/app/actions");

const BOX = { boxNumber: "R-1", channel: "Car Trunk", title: "Roof duffel", weightKg: 8 };

async function placementOf(title: string) {
  const rows = (await database.client.execute({ sql: "SELECT placement FROM cargo_boxes WHERE title = ?", args: [title] })).rows;
  return rows.map((row) => row.placement);
}

async function setRoofBoxFitted(isFitted: boolean) {
  const { signCookie } = await import("@/lib/auth");
  session.value = await signCookie("Patryk");
  expect(await actions.updateRelocationProfileAction({ roofBoxFitted: isFitted })).toMatchObject({ success: true });
}

beforeAll(async () => {
  database = await import("./index");
  await database.initializeDatabase();
  actions = await import("@/app/actions");
  const { signCookie } = await import("@/lib/auth");
  session.value = await signCookie("Patryk");
  await actions.updateRelocationProfileAction({ moveDate: "2026-11-06" });
});
afterAll(() => { database.client.close(); vi.unstubAllEnvs(); });

it("defaults new boxes to trunk and stores roof placement while the roof box is fitted", async () => {
  await actions.addCargoBoxAction({ ...BOX, title: "Plain box" });
  await actions.addCargoBoxAction({ ...BOX, title: "Roof box load", placement: "roof_box" });
  expect(await placementOf("Plain box")).toEqual(["trunk"]);
  expect(await placementOf("Roof box load")).toEqual(["roof_box"]);
});

it("rejects roof_box placement on add and update when no roof box is fitted, leaving data untouched", async () => {
  await setRoofBoxFitted(false);
  expect(await actions.addCargoBoxAction({ ...BOX, title: "Rejected add", placement: "roof_box" })).toMatchObject({ success: false });
  expect(await placementOf("Rejected add")).toEqual([]);
  const { id } = (await database.client.execute("SELECT id FROM cargo_boxes WHERE title = 'Plain box'")).rows[0];
  expect(await actions.updateCargoBoxAction(Number(id), { placement: "roof_box" })).toMatchObject({ success: false });
  expect(await placementOf("Plain box")).toEqual(["trunk"]);
  expect(await actions.updateCargoBoxAction(Number(id), { placement: "cabin" })).toMatchObject({ success: true });
  expect(await placementOf("Plain box")).toEqual(["cabin"]);
});

it("rejects unknown placements even with a fitted roof box", async () => {
  await setRoofBoxFitted(true);
  expect(await actions.addCargoBoxAction({ ...BOX, title: "Bad placement", placement: "sidecar" })).toMatchObject({ success: false });
  expect(await placementOf("Bad placement")).toEqual([]);
});

it("keeps existing roof items after un-fitting and still lets them be edited", async () => {
  await setRoofBoxFitted(false);
  expect(await placementOf("Roof box load")).toEqual(["roof_box"]);
  const { id } = (await database.client.execute("SELECT id FROM cargo_boxes WHERE title = 'Roof box load'")).rows[0];
  expect(await actions.updateCargoBoxAction(Number(id), { weightKg: 9, placement: "roof_box" })).toMatchObject({ success: true });
  expect((await database.client.execute("SELECT weight_kg, placement FROM cargo_boxes WHERE title = 'Roof box load'")).rows[0]).toMatchObject({ weight_kg: 9, placement: "roof_box" });
});

it("saves roof bar and empty box weights through the profile action and rejects negatives", async () => {
  await setRoofBoxFitted(true);
  expect(await actions.updateRelocationProfileAction({ roofBarsKg: 6.5, roofBoxEmptyKg: 17 })).toMatchObject({ success: true });
  expect(await actions.getRelocationProfileAction()).toMatchObject({ roofBarsKg: 6.5, roofBoxEmptyKg: 17 });
  expect(await actions.updateRelocationProfileAction({ roofBarsKg: -1 })).toMatchObject({ success: false, fieldErrors: { roofBarsKg: expect.any(Array) } });
  expect(await actions.updateRelocationProfileAction({ roofBoxEmptyKg: -2 })).toMatchObject({ success: false, fieldErrors: { roofBoxEmptyKg: expect.any(Array) } });
  expect(await actions.getRelocationProfileAction()).toMatchObject({ roofBarsKg: 6.5, roofBoxEmptyKg: 17 });
});
