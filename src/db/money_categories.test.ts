import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, expect, it, vi } from "vitest";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-money-categories-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "fresh.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

const STARTING_TREE = [
  ["Jedzenie", ["Zakupy spożywcze", "Restauracje i dostawa", "Piekarnia", "Kawa i herbata", "Napoje i alkohol"]],
  ["Dom", ["Czynsz", "Prąd", "Woda i gaz", "Internet i telefony", "Środki czystości", "Artykuły papierowe", "Meble i AGD", "Naprawy i usługi", "Ubezpieczenie mieszkania"]],
  ["Koty", ["Karma i żwirek", "Żwirek", "Weterynarz i leki", "Akcesoria", "Transport i opieka", "Koty – ogólnie"]],
  ["Transport", ["Paliwo", "Parkingi", "Serwis i ubezpieczenie auta", "Taxi/Uber/Cabify", "Komunikacja miejska"]],
  ["Zdrowie i uroda", ["Kosmetyki", "Dentysta", "Apteka", "Lekarze", "Suplementy"]],
  ["Subskrypcje", ["Netflix", "Spotify", "YouTube", "Inne subskrypcje"]],
  ["Rozrywka", ["Imprezy i alkohol", "Koncerty i festiwale", "Kino, teatr, koncerty, muzea", "Sport i atrakcje"]],
  ["Podróże", ["Noclegi", "Bilety", "Wynajem auta", "Atrakcje", "Jedzenie w podróży", "Podróże – ogólnie"]],
  ["Prezenty i okazje", ["Prezenty i okazje"]],
  ["Urzędy i opłaty", ["Tasas, gestoría, tłumaczenia"]],
  ["Inne", ["Inne"]],
];
const HIDDEN = ["Napoje i alkohol", "Artykuły papierowe", "Żwirek", "Koty – ogólnie", "Koncerty i festiwale", "Podróże – ogólnie"];

async function readTree() {
  const { rows } = await database.client.execute(`
    SELECT parent.name AS group_name, child.name AS name, child.is_hidden AS is_hidden
    FROM money_categories child JOIN money_categories parent ON parent.id = child.parent_id
    WHERE parent.parent_id IS NULL
    ORDER BY parent.sort_order, child.sort_order`);
  return rows.map((row) => ({ ...row }));
}

const readAllRows = async () => (await database.client.execute("SELECT * FROM money_categories ORDER BY id")).rows.map((row) => ({ ...row }));

it("gives a fresh database the full starting category tree in order", async () => {
  database = await import("./index");
  await database.initializeDatabase();

  expect(await readTree()).toEqual(
    STARTING_TREE.flatMap(([group, names]) => (names as string[]).map((name) => ({ group_name: group, name, is_hidden: HIDDEN.includes(name) ? 1 : 0 }))),
  );
});

it("changes nothing on a second startup", async () => {
  const before = await readAllRows();

  await database.initializeDatabase();

  expect(await readAllRows()).toEqual(before);
});

it("keeps a renamed and a hidden category after a restart", async () => {
  await database.client.execute("UPDATE money_categories SET name = 'Kawiarnie' WHERE name = 'Kawa i herbata'");
  await database.client.execute("UPDATE money_categories SET is_hidden = 1 WHERE name = 'Netflix'");
  const before = await readAllRows();

  await database.initializeDatabase();

  expect(await readAllRows()).toEqual(before);
  expect(await readTree()).toEqual(expect.arrayContaining([
    { group_name: "Jedzenie", name: "Kawiarnie", is_hidden: 0 },
    { group_name: "Subskrypcje", name: "Netflix", is_hidden: 1 },
  ]));
});
