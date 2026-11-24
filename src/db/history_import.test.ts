import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { buildHistory, removeHistory, runHistoryImport } from "./history_import";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-history-import-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "history.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

const MONTH_HEADER = [null, null, "ŚREDNIO", "Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
const row = (name: string, months: Record<number, number>) => [null, name, null, ...Array.from({ length: 12 }, (_, index) => months[index + 1] ?? null)];
const yearSheet = (groups: [group: string, ...rows: [string, Record<number, number>][]][]) => [
  [null, "Wydatki"],
  MONTH_HEADER,
  ...groups.flatMap(([group, ...rows]) => [[], [null, group], ...rows.map(([name, months]) => row(name, months))]),
  [],
  [null, "SUMA"],
];

const GOOD_2024 = yearSheet([
  ["Jedzenie", ["Jedzenie - Dom", { 1: 0.1, 11: 50 }], ["Piciówa", { 1: 0.2 }], ["Inne", { 1: 3 }], [".", {}]],
  ["Transport", ["Komunikacja miejska", { 11: 4 }]],
  ["Podróże", ["Zakwaterowanie", { 10: 100, 11: 200 }], ["Bilety - Lotnicze / Bus/  Pociag ", { 11: 30.255 }], ["Komunikacja miejska", { 11: 5 }], ["Inne", { 1: 2, 12: 999 }]],
]);
const GOOD_SUMS = [5.3, 0, 0, 0, 0, 0, 0, 0, 0, 100, 289.26, 999];

describe("buildHistory", () => {
  it("maps each old row to its new subcategory up to the last month and matches the Excel SUMA to the grosz", () => {
    const history = buildHistory([{ year: 2024, rows: GOOD_2024, monthSums: GOOD_SUMS }], "2024-11");

    expect(history.problems).toEqual([]);
    expect(history.rows).toEqual([
      { month: "2024-01", group: "Jedzenie", name: "Zakupy spożywcze", amountCents: 30 },
      { month: "2024-11", group: "Jedzenie", name: "Zakupy spożywcze", amountCents: 5000 },
      { month: "2024-01", group: "Inne", name: "Inne", amountCents: 300 },
      { month: "2024-11", group: "Transport", name: "Komunikacja miejska", amountCents: 400 },
      { month: "2024-10", group: "Podróże", name: "Noclegi", amountCents: 10000 },
      { month: "2024-11", group: "Dom", name: "Czynsz", amountCents: 20000 },
      { month: "2024-11", group: "Podróże", name: "Bilety", amountCents: 3526 },
      { month: "2024-01", group: "Podróże", name: "Podróże – ogólnie", amountCents: 200 },
    ]);
    expect(history.months.filter(({ excelCents }) => excelCents > 0)).toEqual([
      { month: "2024-01", casitaCents: 530, excelCents: 530 },
      { month: "2024-10", casitaCents: 10000, excelCents: 10000 },
      { month: "2024-11", casitaCents: 28926, excelCents: 28926 },
    ]);
    expect(history.months).toHaveLength(11);
  });

  it("names a SUMA difference, an unmapped row holding money and a placeholder holding money", () => {
    const rows = yearSheet([
      ["Transport", ["CarSharing", { 2: 7 }], [".", { 3: 1 }]],
      ["Rozrywka", ["Gry", {}], ["Imprezy - alko", { 1: 10 }]],
    ]);

    const history = buildHistory([{ year: 2024, rows, monthSums: [10.01, 7, 1] }], "2024-03");

    expect(history.problems).toEqual([
      "2024-02 Transport › CarSharing: no new subcategory for this old row",
      "2024-03 Transport › .: an empty placeholder row holds money",
      "2024-01: Casita 10,00 zł, Excel SUMA 10,01 zł",
      "2024-02: Casita 0,00 zł, Excel SUMA 7,00 zł",
      "2024-03: Casita 0,00 zł, Excel SUMA 1,00 zł",
    ]);
    expect(history.unmapped).toEqual(["Transport › CarSharing", "Rozrywka › Gry"]);
  });
});

const OLD_TREE_SQL = [
  "UPDATE money_categories SET name = 'Imprezy' WHERE name = 'Imprezy i alkohol'",
  "UPDATE money_categories SET name = 'Kino, teatr, muzeum' WHERE name = 'Kino, teatr, koncerty, muzea'",
  "UPDATE money_categories SET name = 'Naprawy' WHERE name = 'Naprawy i usługi'",
  "UPDATE money_categories SET name = 'Karma' WHERE name = 'Karma i żwirek'",
  "UPDATE money_categories SET is_hidden = 0",
  "DELETE FROM money_categories WHERE name IN ('Suplementy', 'Koty – ogólnie', 'Podróże – ogólnie')",
];

const readCategories = async () => (await database.client.execute(`
  SELECT parent.name AS group_name, child.name AS name, child.is_hidden AS is_hidden
  FROM money_categories child JOIN money_categories parent ON parent.id = child.parent_id ORDER BY child.id`)).rows.map((row) => ({ ...row }));
const readHistory = async () => (await database.client.execute(`
  SELECT h.month, parent.name AS group_name, child.name AS name, h.amount_cents FROM money_history h
  JOIN money_categories child ON child.id = h.category_id JOIN money_categories parent ON parent.id = child.parent_id ORDER BY h.month, child.id`)).rows.map((row) => ({ ...row }));

describe("runHistoryImport", () => {
  const history = buildHistory([{ year: 2024, rows: GOOD_2024, monthSums: GOOD_SUMS }], "2024-11");

  it("writes nothing on a dry run but lists every category change", async () => {
    database = await import("./index");
    await database.initializeDatabase();
    await database.client.batch([...OLD_TREE_SQL, "UPDATE money_categories SET name = 'Jedzenie kota' WHERE name = 'Karma'"], "write");
    const before = await readCategories();

    const report = await runHistoryImport(database.client, history, { isWrite: false });

    expect(report).toEqual({
      isWritten: false,
      problems: [],
      changes: [
        "Rozrywka › Imprezy → Imprezy i alkohol: renamed",
        "Rozrywka › Kino, teatr, muzeum → Kino, teatr, koncerty, muzea: renamed",
        "Dom › Naprawy → Naprawy i usługi: renamed",
        "Koty › Karma → Karma i żwirek: skipped, not found (renamed by hand?)",
        "Jedzenie › Napoje i alkohol: hidden",
        "Dom › Artykuły papierowe: hidden",
        "Rozrywka › Koncerty i festiwale: hidden",
        "Koty › Żwirek: hidden",
        "Zdrowie i uroda › Suplementy: added",
        "Koty › Koty – ogólnie: added hidden",
        "Podróże › Podróże – ogólnie: added hidden",
      ],
    });
    expect(await readCategories()).toEqual(before);
    expect(await readHistory()).toEqual([]);
  });

  it("refuses to write when the Excel check found a problem", async () => {
    const before = await readCategories();

    const report = await runHistoryImport(database.client, { ...history, problems: ["2024-01: Casita 5,30 zł, Excel SUMA 5,31 zł"] }, { isWrite: true });

    expect(report.isWritten).toBe(false);
    expect(await readCategories()).toEqual(before);
    expect(await readHistory()).toEqual([]);
  });

  it("applies the category changes once and gives the same rows when written twice", async () => {
    await runHistoryImport(database.client, history, { isWrite: true });
    const firstRows = await readHistory();
    const firstTree = await readCategories();

    const second = await runHistoryImport(database.client, history, { isWrite: true });

    expect(second.isWritten).toBe(true);
    expect(second.changes.every((change) => change.includes("skipped"))).toBe(true);
    expect(await readCategories()).toEqual(firstTree);
    expect(await readHistory()).toEqual(firstRows);
    expect(firstRows).toContainEqual({ month: "2024-11", group_name: "Dom", name: "Czynsz", amount_cents: 20000 });
    expect(firstTree).toEqual(expect.arrayContaining([
      { group_name: "Rozrywka", name: "Imprezy i alkohol", is_hidden: 0 },
      { group_name: "Koty", name: "Jedzenie kota", is_hidden: 0 },
      { group_name: "Koty", name: "Żwirek", is_hidden: 1 },
      { group_name: "Podróże", name: "Podróże – ogólnie", is_hidden: 1 },
    ]));
  });

  it("empties only the history table on remove", async () => {
    await database.client.execute("INSERT INTO money_plan (month, category_id, amount_cents) VALUES ('2024-11', 2, 100)");

    await removeHistory(database.client);

    expect(await readHistory()).toEqual([]);
    expect((await database.client.execute("SELECT COUNT(*) AS n FROM money_plan")).rows[0].n).toBe(1);
  });
});
