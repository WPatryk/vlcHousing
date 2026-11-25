import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { cookies } from "next/headers";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-idea-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "ideas.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("E2E_NOW", "2026-11-24T23:30:00Z");

vi.mock("next/headers", () => ({ cookies: vi.fn(async () => ({ get: () => ({ value: generateSignedSessionCookie("Marlena") }) })) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

let database: typeof import("@/db");
let actions: typeof import("./idea_actions");

const readRows = async (sql: string) => (await database.client.execute(sql)).rows.map((row) => ({ ...row }));
const ideaRow = async (title: string) => (await readRows(`SELECT id, updated_at FROM ideas WHERE title = '${title}'`))[0];
const blank = { timing: "", place: "", note: "", link: "" };

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  actions = await import("./idea_actions");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("saves who added the idea and stores empty fields as nothing", async () => {
  expect(await actions.addIdeaAction({ title: " Targ w Ruzafie ", type: "targ", ...blank, timing: "co sobotę" })).toMatchObject({ success: true });

  expect(await readRows("SELECT title, type, timing, place, note, link, done_on, created_by FROM ideas WHERE type = 'targ'")).toEqual([
    { title: "Targ w Ruzafie", type: "targ", timing: "co sobotę", place: null, note: null, link: null, done_on: null, created_by: "Marlena" },
  ]);
});

it("refuses a link that is not http(s)", async () => {
  const result = await actions.addIdeaAction({ title: "Zły link", type: "ruch", ...blank, link: "javascript:alert(1)" });

  expect(result).toMatchObject({ success: false, fieldErrors: { link: expect.any(Array) } });
  expect(await readRows("SELECT id FROM ideas WHERE title = 'Zły link'")).toEqual([]);
});

it("stores the Madrid date on Byliśmy and clears it on Przywróć", async () => {
  await actions.addIdeaAction({ title: "Albufera", type: "wycieczka", ...blank });
  const added = await ideaRow("Albufera");

  await actions.setIdeaDoneAction({ id: Number(added.id), updatedAt: added.updated_at, isDone: true });
  const done = await readRows(`SELECT done_on, updated_at FROM ideas WHERE id = ${added.id}`);
  await actions.setIdeaDoneAction({ id: Number(added.id), updatedAt: done[0].updated_at, isDone: false });

  expect(done[0].done_on).toBe("2026-11-25");
  expect(await readRows(`SELECT done_on FROM ideas WHERE id = ${added.id}`)).toEqual([{ done_on: null }]);
});

it("refuses an edit or Byliśmy from a screen loaded before the other partner changed the idea", async () => {
  await actions.addIdeaAction({ title: "Kino", type: "kultura", ...blank });
  const loaded = await ideaRow("Kino");
  await database.client.execute(`UPDATE ideas SET title = 'Kino plenerowe', updated_at = '2026-11-25T08:00:00Z' WHERE id = ${loaded.id}`);

  const edit = await actions.editIdeaAction({ id: Number(loaded.id), updatedAt: loaded.updated_at, title: "Kino nowe", type: "kultura", ...blank });
  const done = await actions.setIdeaDoneAction({ id: Number(loaded.id), updatedAt: loaded.updated_at, isDone: true });

  expect([edit, done]).toEqual([{ success: false, error: EXPENSE_CHANGED }, { success: false, error: EXPENSE_CHANGED }]);
  expect(await readRows(`SELECT title, done_on FROM ideas WHERE id = ${loaded.id}`)).toEqual([{ title: "Kino plenerowe", done_on: null }]);
});

it("plans an idea, moves it and clears both date and time on Odplanuj", async () => {
  await actions.addIdeaAction({ title: "Oceanogràfic", type: "kultura", ...blank });
  const plan = async (plannedOn: string | null, plannedTime: string) => {
    const loaded = await ideaRow("Oceanogràfic");
    return actions.planIdeaAction({ id: Number(loaded.id), updatedAt: loaded.updated_at, plannedOn, plannedTime });
  };
  const planned = async () => readRows("SELECT planned_on, planned_time FROM ideas WHERE title = 'Oceanogràfic'");

  expect(await plan("2026-12-05", "17:30")).toMatchObject({ success: true });
  expect(await planned()).toEqual([{ planned_on: "2026-12-05", planned_time: "17:30" }]);
  await plan("2026-12-06", "");
  expect(await planned()).toEqual([{ planned_on: "2026-12-06", planned_time: null }]);
  await plan(null, "");
  expect(await planned()).toEqual([{ planned_on: null, planned_time: null }]);
});

it("refuses a time without a date and a plan from a screen loaded before the other partner changed the idea", async () => {
  await actions.addIdeaAction({ title: "Bioparc", type: "wycieczka", ...blank });
  const loaded = await ideaRow("Bioparc");
  const noDate = await actions.planIdeaAction({ id: Number(loaded.id), updatedAt: loaded.updated_at, plannedOn: null, plannedTime: "10:00" });
  await database.client.execute(`UPDATE ideas SET updated_at = '2026-11-25T08:00:00Z' WHERE id = ${loaded.id}`);

  const stale = await actions.planIdeaAction({ id: Number(loaded.id), updatedAt: loaded.updated_at, plannedOn: "2026-12-05", plannedTime: "" });

  expect(noDate).toMatchObject({ success: false });
  expect(stale).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await readRows(`SELECT planned_on, planned_time FROM ideas WHERE id = ${loaded.id}`)).toEqual([{ planned_on: null, planned_time: null }]);
});

it("clears the planned date and time on Byliśmy", async () => {
  await actions.addIdeaAction({ title: "Playa", type: "ruch", ...blank });
  const added = await ideaRow("Playa");
  await actions.planIdeaAction({ id: Number(added.id), updatedAt: added.updated_at, plannedOn: "2026-11-24", plannedTime: "09:00" });
  const planned = await ideaRow("Playa");

  await actions.setIdeaDoneAction({ id: Number(added.id), updatedAt: planned.updated_at, isDone: true });

  expect(await readRows(`SELECT done_on, planned_on, planned_time FROM ideas WHERE id = ${added.id}`)).toEqual([{ done_on: "2026-11-25", planned_on: null, planned_time: null }]);
});

it("refuses to plan an idea that is already done", async () => {
  await actions.addIdeaAction({ title: "Mercado Central", type: "targ", ...blank });
  const added = await ideaRow("Mercado Central");
  await actions.setIdeaDoneAction({ id: Number(added.id), updatedAt: added.updated_at, isDone: true });
  const done = await ideaRow("Mercado Central");

  const result = await actions.planIdeaAction({ id: Number(added.id), updatedAt: done.updated_at, plannedOn: "2026-12-05", plannedTime: "10:00" });

  expect(result).toEqual({ success: false, error: EXPENSE_CHANGED });
  expect(await readRows(`SELECT planned_on, planned_time FROM ideas WHERE id = ${added.id}`)).toEqual([{ planned_on: null, planned_time: null }]);
});

it("asks a signed-out caller to sign in before saying anything about a done idea", async () => {
  await actions.addIdeaAction({ title: "Lonja", type: "kultura", ...blank });
  const added = await ideaRow("Lonja");
  await actions.setIdeaDoneAction({ id: Number(added.id), updatedAt: added.updated_at, isDone: true });
  const done = await ideaRow("Lonja");
  vi.mocked(cookies).mockResolvedValueOnce({ get: () => undefined } as never);

  const result = await actions.planIdeaAction({ id: Number(added.id), updatedAt: done.updated_at, plannedOn: "2026-12-05", plannedTime: "" });

  expect(result).toEqual({ success: false, error: "Authentication required." });
});

it("deletes an idea for good", async () => {
  await actions.addIdeaAction({ title: "Paella", type: "jedzenie", ...blank });
  const added = await ideaRow("Paella");

  await actions.deleteIdeaAction({ id: Number(added.id) });

  expect(await readRows("SELECT id FROM ideas WHERE title = 'Paella'")).toEqual([]);
});

const blankRestaurant = { cuisine: "", area: "", price: "", wantedBy: "Both", note: "" };
const blankFilm = { venue: "cinema", service: "", wantedBy: "Both", note: "" };
const loadedRow = async (table: "restaurants" | "films", column: "name" | "title", value: string) => {
  const [row] = await readRows(`SELECT id, updated_at FROM ${table} WHERE ${column} = '${value}'`);
  return { id: Number(row.id), updatedAt: String(row.updated_at) };
};

it("saves a restaurant with its price and who wants to go, empty fields as nothing", async () => {
  expect(await actions.addRestaurantAction({ ...blankRestaurant, name: " Casa Carmela ", area: "Malvarrosa", price: "3", wantedBy: "Patryk" })).toMatchObject({ success: true });
  expect(await actions.addRestaurantAction({ ...blankRestaurant, name: "Bar Ricardo" })).toMatchObject({ success: true });

  expect(await readRows("SELECT name, cuisine, area, price, wanted_by, note, done_on, created_by FROM restaurants ORDER BY id")).toEqual([
    { name: "Casa Carmela", cuisine: null, area: "Malvarrosa", price: 3, wanted_by: "Patryk", note: null, done_on: null, created_by: "Marlena" },
    { name: "Bar Ricardo", cuisine: null, area: null, price: null, wanted_by: "Both", note: null, done_on: null, created_by: "Marlena" },
  ]);
});

it("refuses a restaurant price outside €–€€€ and a film that is neither cinema nor VOD", async () => {
  const restaurant = await actions.addRestaurantAction({ ...blankRestaurant, name: "Za drogo", price: "4" });
  const film = await actions.addFilmAction({ ...blankFilm, title: "Nigdzie", venue: "tv" });

  expect([restaurant, film]).toMatchObject([{ success: false, fieldErrors: { price: expect.any(Array) } }, { success: false, fieldErrors: { venue: expect.any(Array) } }]);
  expect(await readRows("SELECT id FROM restaurants WHERE name = 'Za drogo' UNION SELECT id FROM films WHERE title = 'Nigdzie'")).toEqual([]);
});

it("saves a film with its VOD service and who wants to see it", async () => {
  expect(await actions.addFilmAction({ ...blankFilm, title: "Dune", venue: "vod", service: " Max ", wantedBy: "Marlena", note: "z napisami" })).toMatchObject({ success: true });

  expect(await readRows("SELECT title, venue, service, wanted_by, note, done_on, created_by FROM films WHERE title = 'Dune'")).toEqual([
    { title: "Dune", venue: "vod", service: "Max", wanted_by: "Marlena", note: "z napisami", done_on: null, created_by: "Marlena" },
  ]);
});

it("stores the Madrid date on Byliśmy and Obejrzane and clears it on Przywróć", async () => {
  await actions.addRestaurantAction({ ...blankRestaurant, name: "La Pepica" });
  await actions.addFilmAction({ ...blankFilm, title: "Paddington" });
  await actions.setRestaurantDoneAction({ ...(await loadedRow("restaurants", "name", "La Pepica")), isDone: true });
  await actions.setFilmDoneAction({ ...(await loadedRow("films", "title", "Paddington")), isDone: true });
  const done = await readRows("SELECT done_on FROM restaurants WHERE name = 'La Pepica' UNION ALL SELECT done_on FROM films WHERE title = 'Paddington'");

  await actions.setRestaurantDoneAction({ ...(await loadedRow("restaurants", "name", "La Pepica")), isDone: false });
  await actions.setFilmDoneAction({ ...(await loadedRow("films", "title", "Paddington")), isDone: false });

  expect(done).toEqual([{ done_on: "2026-11-25" }, { done_on: "2026-11-25" }]);
  expect(await readRows("SELECT done_on FROM restaurants WHERE name = 'La Pepica' UNION ALL SELECT done_on FROM films WHERE title = 'Paddington'")).toEqual([{ done_on: null }, { done_on: null }]);
});

it("refuses a restaurant or film edit and Byliśmy from a screen loaded before the other partner changed it", async () => {
  await actions.addRestaurantAction({ ...blankRestaurant, name: "Navarro" });
  await actions.addFilmAction({ ...blankFilm, title: "Amélie" });
  const restaurant = await loadedRow("restaurants", "name", "Navarro");
  const film = await loadedRow("films", "title", "Amélie");
  await database.client.execute(`UPDATE restaurants SET updated_at = '2026-11-25T08:00:00Z' WHERE id = ${restaurant.id}`);
  await database.client.execute(`UPDATE films SET updated_at = '2026-11-25T08:00:00Z' WHERE id = ${film.id}`);

  const results = [
    await actions.editRestaurantAction({ ...blankRestaurant, ...restaurant, name: "Navarro nowe" }),
    await actions.setRestaurantDoneAction({ ...restaurant, isDone: true }),
    await actions.editFilmAction({ ...blankFilm, ...film, title: "Amélie nowe" }),
    await actions.setFilmDoneAction({ ...film, isDone: true }),
  ];

  expect(results).toEqual(Array(4).fill({ success: false, error: EXPENSE_CHANGED }));
  expect(await readRows(`SELECT name AS title, done_on FROM restaurants WHERE id = ${restaurant.id} UNION ALL SELECT title, done_on FROM films WHERE id = ${film.id}`))
    .toEqual([{ title: "Navarro", done_on: null }, { title: "Amélie", done_on: null }]);
});

it("edits a restaurant and a film loaded with the current version", async () => {
  await actions.addRestaurantAction({ ...blankRestaurant, name: "Ricard Camarena" });
  await actions.addFilmAction({ ...blankFilm, title: "Gladiator" });

  await actions.editRestaurantAction({ ...blankRestaurant, ...(await loadedRow("restaurants", "name", "Ricard Camarena")), name: "Ricard Camarena", cuisine: "fine dining", price: "3" });
  await actions.editFilmAction({ ...blankFilm, ...(await loadedRow("films", "title", "Gladiator")), title: "Gladiator II", venue: "vod", service: "SkyShowtime" });

  expect(await readRows("SELECT cuisine, price FROM restaurants WHERE name = 'Ricard Camarena'")).toEqual([{ cuisine: "fine dining", price: 3 }]);
  expect(await readRows("SELECT title, venue, service FROM films WHERE title LIKE 'Gladiator%'")).toEqual([{ title: "Gladiator II", venue: "vod", service: "SkyShowtime" }]);
});

it("deletes a restaurant and a film for good", async () => {
  await actions.addRestaurantAction({ ...blankRestaurant, name: "Do usunięcia" });
  await actions.addFilmAction({ ...blankFilm, title: "Do usunięcia" });

  await actions.deleteRestaurantAction({ id: (await loadedRow("restaurants", "name", "Do usunięcia")).id });
  await actions.deleteFilmAction({ id: (await loadedRow("films", "title", "Do usunięcia")).id });

  expect(await readRows("SELECT id FROM restaurants WHERE name = 'Do usunięcia' UNION ALL SELECT id FROM films WHERE title = 'Do usunięcia'")).toEqual([]);
});
