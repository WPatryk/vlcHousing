import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-pet-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "pets.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("E2E_NOW", "2026-11-25T10:00:00Z");

const session = vi.hoisted(() => ({ cookie: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => session.cookie && { value: session.cookie } }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let database: typeof import("@/db");
let actions: typeof import("./actions");

const readRows = async (sql: string) => (await database.client.execute(sql)).rows.map((row) => ({ ...row }));
const stepRow = async (code: string) => (await readRows(`SELECT * FROM pet_transit_steps WHERE step_code = '${code}'`))[0];
const travelRow = async () => (await readRows("SELECT * FROM pet_travel"))[0];
const blankStep = { description: "", complianceRule: "", notes: "", status: "pending", assignedTo: "Marlena" };
const blankPet = { chipNumber: "", chipOn: "", rabiesOn: "", rabiesValidUntil: "", isRabiesBooster: false };

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  actions = await import("./actions");
  session.cookie = generateSignedSessionCookie("Marlena");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("refuses every pet action from a signed-out caller and changes nothing", async () => {
  session.cookie = undefined;
  const step = await stepRow("pet_carrier");
  const travel = await travelRow();

  const results = [
    await actions.togglePetStepStatusAction({ id: Number(step.id), updatedAt: step.updated_at }),
    await actions.updatePetTransitStepAction({ ...blankStep, id: Number(step.id), updatedAt: step.updated_at, title: "Hacked", targetDate: "" }),
    await actions.addPetTransitStepAction({ ...blankStep, title: "Hacked", targetDate: "" }),
    await actions.deletePetTransitStepAction({ id: Number(step.id) }),
    await actions.savePetTravelAction({ flightOn: "2027-02-01", updatedAt: travel.updated_at }),
    await actions.addPetAction({ ...blankPet, name: "Hacked" }),
  ];

  session.cookie = generateSignedSessionCookie("Marlena");
  expect(results.map((result) => result.success)).toEqual([false, false, false, false, false, false]);
  expect(await stepRow("pet_carrier")).toEqual(step);
  expect(await travelRow()).toEqual(travel);
  expect(await readRows("SELECT id FROM pet_transit_steps WHERE title = 'Hacked'")).toEqual([]);
  expect(await readRows("SELECT id FROM pets")).toEqual([]);
});

it("moves the flight date and refuses a second edit made from the old screen", async () => {
  const loaded = await travelRow();

  expect(await actions.savePetTravelAction({ flightOn: "2027-01-04", updatedAt: loaded.updated_at })).toMatchObject({ success: true });
  await database.client.execute("UPDATE pet_travel SET updated_at = '2026-11-25T11:00:00Z'");
  expect(await actions.savePetTravelAction({ flightOn: "2027-01-10", updatedAt: loaded.updated_at })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect((await travelRow()).flight_on).toBe("2027-01-04");
});

it("keeps a seeded step counted from the flight while its date is left alone, and fixes the date once it is typed", async () => {
  const step = await stepRow("pet_vet_check");

  await actions.updatePetTransitStepAction({ ...blankStep, id: Number(step.id), updatedAt: step.updated_at, title: "Weterynarz", targetDate: "2027-01-02" });
  const renamed = await stepRow("pet_vet_check");
  expect(renamed).toMatchObject({ title: "Weterynarz", days_from_flight: -2, target_date: null });

  await actions.updatePetTransitStepAction({ ...blankStep, id: Number(step.id), updatedAt: renamed.updated_at, title: "Weterynarz", targetDate: "2026-12-20" });
  expect(await stepRow("pet_vet_check")).toMatchObject({ days_from_flight: null, target_date: "2026-12-20" });
});

it("refuses a step edit or tick made from an old screen", async () => {
  const step = await stepRow("pet_passport");
  await actions.togglePetStepStatusAction({ id: Number(step.id), updatedAt: step.updated_at });
  await database.client.execute(`UPDATE pet_transit_steps SET updated_at = '2026-11-25T11:00:00Z' WHERE id = ${step.id}`);

  expect(await actions.togglePetStepStatusAction({ id: Number(step.id), updatedAt: step.updated_at })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await actions.updatePetTransitStepAction({ ...blankStep, id: Number(step.id), updatedAt: step.updated_at, title: "Stale", targetDate: "" })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await stepRow("pet_passport")).toMatchObject({ status: "completed", completed_date: "2026-11-25", title: "Paszport UE dla zwierzęcia" });
});

it("adds a cat, edits it and refuses an edit made from an old screen", async () => {
  await actions.addPetAction({ ...blankPet, name: "Kot", chipOn: "2026-09-01" });
  const [cat] = await readRows("SELECT * FROM pets");
  expect(cat).toMatchObject({ name: "Kot", chip_on: "2026-09-01", rabies_on: null, is_rabies_booster: 0, created_by: "Marlena" });

  const edit = { ...blankPet, id: Number(cat.id), updatedAt: cat.updated_at, name: "Kot", chipOn: "2026-09-01", rabiesOn: "2026-10-01", rabiesValidUntil: "2027-10-01", isRabiesBooster: true };
  expect(await actions.editPetAction(edit)).toMatchObject({ success: true });
  await database.client.execute(`UPDATE pets SET updated_at = '2026-11-25T11:00:00Z' WHERE id = ${cat.id}`);
  expect(await actions.editPetAction({ ...edit, name: "Stale" })).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect((await readRows("SELECT name, rabies_on, is_rabies_booster FROM pets"))).toEqual([{ name: "Kot", rabies_on: "2026-10-01", is_rabies_booster: 1 }]);
});
