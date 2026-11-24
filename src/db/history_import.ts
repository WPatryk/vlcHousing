import path from "node:path";
import type { Client, Transaction } from "@libsql/client";
import readXlsxFile from "read-excel-file/node";

type Cell = unknown;
type Target = [group: string, name: string];
type HistoryRow = { month: string; group: string; name: string; amountCents: number };
export type History = { rows: HistoryRow[]; months: { month: string; casitaCents: number; excelCents: number }[]; unmapped: string[]; problems: string[] };

const EXCEL_FOLDER = "D:/OneDrive/Finanse i praca/budżet domowy";
const FIRST_YEAR = 2024;
const YEAR_SHEET = "CAŁY ROK";
const MONTH_SHEETS = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
const PLACEHOLDER = ".";
const RENT_INSTEAD_OF_LODGING = { from: "2024-11", to: "2025-05" };

const OTHER: Target = ["Inne", "Inne"];
const GROCERIES: Target = ["Jedzenie", "Zakupy spożywcze"];
const BAKERY: Target = ["Jedzenie", "Piekarnia"];
const CLEANING: Target = ["Dom", "Środki czystości"];
const COSMETICS: Target = ["Zdrowie i uroda", "Kosmetyki"];
const SHOWS: Target = ["Rozrywka", "Kino, teatr, koncerty, muzea"];
const TICKETS: Target = ["Podróże", "Bilety"];
const TRAVEL_GENERAL: Target = ["Podróże", "Podróże – ogólnie"];

const MAPPING: Record<string, Record<string, Target>> = {
  "Jedzenie": {
    "Jedzenie - Dom": GROCERIES, "Piciówa": GROCERIES, "Jedzenie - Miasto/zamawiane": ["Jedzenie", "Restauracje i dostawa"],
    "Chleb": BAKERY, "Piekarnia": BAKERY, "KawaHerbata": ["Jedzenie", "Kawa i herbata"], "Inne": OTHER,
  },
  "Mieszkanie / dom": {
    "Środki czystości - chemia": CLEANING, "Środki czystości - ręczniki pap/papier": CLEANING, "Sprzatanie": CLEANING,
    "Remont": ["Dom", "Naprawy i usługi"], "Wyposażenie - Meble/RTV/AGD": ["Dom", "Meble i AGD"], "Inne": OTHER,
  },
  "Inne wydatki": {
    "Koteły": ["Koty", "Koty – ogólnie"], "Kosmetyki - prysznic itp.": COSMETICS, "Zęby (pasta, szczoteczki)": COSMETICS,
    "Prezenty": ["Prezenty i okazje", "Prezenty i okazje"], "Usługi inne": OTHER, "Zabezpieczenie": ["Zdrowie i uroda", "Apteka"],
    "Netflix": ["Subskrypcje", "Netflix"], "Spotify": ["Subskrypcje", "Spotify"], "YT": ["Subskrypcje", "YouTube"], "Inne": OTHER,
  },
  "Transport": {
    "Uber/Taxify/Taxi": ["Transport", "Taxi/Uber/Cabify"], "Paliwo do auta": ["Transport", "Paliwo"],
    "Samochód - różne": ["Transport", "Serwis i ubezpieczenie auta"], "Komunikacja miejska": ["Transport", "Komunikacja miejska"], "Inne": OTHER,
  },
  "Rozrywka": {
    "Imprezy - alko": ["Rozrywka", "Imprezy i alkohol"], "Bilety - Sport / Inne atrakcje": ["Rozrywka", "Sport i atrakcje"],
    "Kino / Teatr": SHOWS, "Muzeum / Kino / Teatr": SHOWS, "Koncerty / Festiwale": SHOWS, "Inne": OTHER,
  },
  "Podróże": {
    "Zakwaterowanie": ["Podróże", "Noclegi"], "Bilety - Lotnicze / Bus/ Pociag": TICKETS, "Komunikacja miejska": TICKETS,
    "Bilety - Atrakcje / Wydarzenia": ["Podróże", "Atrakcje"], "Wynajem samochodu": ["Podróże", "Wynajem auta"],
    "Jedzenie": ["Podróże", "Jedzenie w podróży"], "Wydana kasa ogólnie": TRAVEL_GENERAL, "Inne": TRAVEL_GENERAL,
  },
};

const RENAMES: [group: string, from: string, to: string][] = [
  ["Rozrywka", "Imprezy", "Imprezy i alkohol"],
  ["Rozrywka", "Kino, teatr, muzeum", "Kino, teatr, koncerty, muzea"],
  ["Dom", "Naprawy", "Naprawy i usługi"],
  ["Koty", "Karma", "Karma i żwirek"],
];
const HIDES: Target[] = [["Jedzenie", "Napoje i alkohol"], ["Dom", "Artykuły papierowe"], ["Rozrywka", "Koncerty i festiwale"], ["Koty", "Żwirek"]];
const ADDS: [group: string, name: string, isHidden: boolean][] = [
  ["Zdrowie i uroda", "Suplementy", false],
  ["Koty", "Koty – ogólnie", true],
  ["Podróże", "Podróże – ogólnie", true],
];

const clean = (cell: Cell) => (typeof cell === "string" ? cell.replace(/\s+/g, " ").trim() : "");
const GROSZE_PER_ZLOTY = 100;
const EXCEL_DIGITS = 12;
const toCents = (value: number) => Math.round(Number((value * GROSZE_PER_ZLOTY).toPrecision(EXCEL_DIGITS)));
const formatZloty = (cents: number) => `${(cents / GROSZE_PER_ZLOTY).toFixed(2).replace(".", ",")} zł`;

function findTarget(group: string, name: string, month: string): Target | undefined {
  const isRentMonth = month >= RENT_INSTEAD_OF_LODGING.from && month <= RENT_INSTEAD_OF_LODGING.to;
  if (group === "Podróże" && name === "Zakwaterowanie" && isRentMonth) return ["Dom", "Czynsz"];
  return MAPPING[group]?.[name];
}

/** Reads the "Rzeczywiste wydatki" total of the expense SUMA row in one month sheet. */
export function readMonthSum(rows: Cell[][]): Cell {
  const expenses = rows.findIndex((row) => clean(row[1]) === "Wydatki");
  const header = rows.findIndex((row, index) => index > expenses && clean(row[1]) === "Kategoria");
  const sum = rows.findIndex((row, index) => index > header && clean(row[1]) === "SUMA:");
  if (expenses < 0 || header < 0 || sum < 0) return undefined;
  return rows[sum][rows[header].findIndex((cell) => clean(cell) === "Rzeczywiste wydatki")];
}

/** The header row and January column of a CAŁY ROK sheet's expense block. */
function findExpenseColumns(year: number, rows: Cell[][]) {
  const start = rows.findIndex((row) => clean(row[1]) === "Wydatki");
  const header = rows.findIndex((row, index) => index > start && row.some((cell) => clean(cell) === MONTH_SHEETS[0]));
  if (start < 0 || header < 0) throw new Error(`${year}: the ${YEAR_SHEET} expense block was not found`);
  return { header, januaryColumn: rows[header].findIndex((cell) => clean(cell) === MONTH_SHEETS[0]) };
}

/** Turns the CAŁY ROK sheets into monthly totals per new subcategory, checked against each month's SUMA. */
export function buildHistory(years: { year: number; rows: Cell[][]; monthSums: Cell[] }[], lastMonth: string): History {
  const totals = new Map<string, HistoryRow>();
  const months: History["months"] = [];
  const unmapped = new Set<string>();
  const problems: string[] = [];
  const casitaCents = new Map<string, number>();

  for (const { year, rows, monthSums } of years) {
    const { header, januaryColumn } = findExpenseColumns(year, rows);
    const yearMonths = MONTH_SHEETS.map((_, index) => `${year}-${String(index + 1).padStart(2, "0")}`).filter((month) => month <= lastMonth);

    let group: string | undefined;
    for (const row of rows.slice(header + 1)) {
      const name = clean(row[1]);
      if (name === "SUMA") break;
      if (!name) { group = undefined; continue; }
      if (group === undefined) { group = name; continue; }
      if (name !== PLACEHOLDER && !MAPPING[group]?.[name]) unmapped.add(`${group} › ${name}`);

      yearMonths.forEach((month, index) => {
        const cell = row[januaryColumn + index];
        if (cell === null || cell === undefined || cell === 0) return;
        if (typeof cell !== "number") { problems.push(`${month} ${group} › ${name}: not a number`); return; }
        if (name === PLACEHOLDER) { problems.push(`${month} ${group} › ${name}: an empty placeholder row holds money`); return; }
        const target = findTarget(group!, name, month);
        if (!target) { problems.push(`${month} ${group} › ${name}: no new subcategory for this old row`); return; }
        const amountCents = toCents(cell);
        const key = `${month}|${target.join("|")}`;
        const existing = totals.get(key);
        if (existing) existing.amountCents += amountCents;
        else totals.set(key, { month, group: target[0], name: target[1], amountCents });
        casitaCents.set(month, (casitaCents.get(month) ?? 0) + amountCents);
      });
    }

    yearMonths.forEach((month, index) => {
      const sum = monthSums[index];
      if (typeof sum !== "number") { problems.push(`${month}: no Excel SUMA found`); return; }
      const check = { month, casitaCents: casitaCents.get(month) ?? 0, excelCents: toCents(sum) };
      months.push(check);
      if (check.casitaCents !== check.excelCents) problems.push(`${month}: Casita ${formatZloty(check.casitaCents)}, Excel SUMA ${formatZloty(check.excelCents)}`);
    });
  }

  return { rows: [...totals.values()].filter(({ amountCents }) => amountCents !== 0), months, unmapped: [...unmapped], problems };
}

async function findChild(tx: Transaction, group: string, name: string) {
  const { rows } = await tx.execute({
    sql: `SELECT child.id, child.is_hidden FROM money_categories child JOIN money_categories parent ON parent.id = child.parent_id
      WHERE parent.parent_id IS NULL AND parent.name = ? AND child.name = ?`,
    args: [group, name],
  });
  return rows[0];
}

async function applyCategoryChanges(tx: Transaction) {
  return [...await renameCategories(tx), ...await hideCategories(tx), ...await addCategories(tx)];
}

async function renameCategories(tx: Transaction) {
  const changes: string[] = [];
  for (const [group, from, to] of RENAMES) {
    const label = `${group} › ${from} → ${to}`;
    const old = await findChild(tx, group, from);
    if (await findChild(tx, group, to)) changes.push(`${label}: skipped, already done`);
    else if (!old) changes.push(`${label}: skipped, not found (renamed by hand?)`);
    else {
      await tx.execute({ sql: "UPDATE money_categories SET name = ? WHERE id = ?", args: [to, old.id] });
      changes.push(`${label}: renamed`);
    }
  }
  return changes;
}

async function hideCategories(tx: Transaction) {
  const changes: string[] = [];
  for (const [group, name] of HIDES) {
    const category = await findChild(tx, group, name);
    if (!category) changes.push(`${group} › ${name}: skipped, not found (renamed by hand?)`);
    else if (Number(category.is_hidden) === 1) changes.push(`${group} › ${name}: skipped, already hidden`);
    else {
      await tx.execute({ sql: "UPDATE money_categories SET is_hidden = 1 WHERE id = ?", args: [category.id] });
      changes.push(`${group} › ${name}: hidden`);
    }
  }
  return changes;
}

async function addCategories(tx: Transaction) {
  const changes: string[] = [];
  for (const [group, name, isHidden] of ADDS) {
    if (await findChild(tx, group, name)) { changes.push(`${group} › ${name}: skipped, already there`); continue; }
    const { rowsAffected } = await tx.execute({
      sql: `INSERT INTO money_categories (parent_id, name, sort_order, is_hidden)
        SELECT parent.id, ?, (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM money_categories WHERE parent_id = parent.id), ?
        FROM money_categories parent WHERE parent.parent_id IS NULL AND parent.name = ?`,
      args: [name, isHidden ? 1 : 0, group],
    });
    changes.push(`${group} › ${name}: ${rowsAffected ? (isHidden ? "added hidden" : "added") : "skipped, group not found"}`);
  }
  return changes;
}

/** Applies the category changes and replaces money_history in one transaction; commits only when isWrite and nothing is wrong. */
export async function runHistoryImport(client: Client, history: History, { isWrite }: { isWrite: boolean }) {
  const tx = await client.transaction("write");
  try {
    const changes = await applyCategoryChanges(tx);
    const problems = [...history.problems, ...(history.months.length ? [] : ["No Excel month was read, so the saved history is kept."])];
    const inserts = [];
    for (const { month, group, name, amountCents } of history.rows) {
      const category = await findChild(tx, group, name);
      if (!category) problems.push(`${group} › ${name}: subcategory missing in Casita`);
      else inserts.push({ sql: "INSERT INTO money_history (month, category_id, amount_cents) VALUES (?, ?, ?)", args: [month, category.id, amountCents] });
    }
    const isWritten = isWrite && problems.length === 0;
    if (isWritten) {
      await tx.execute("DELETE FROM money_history");
      await tx.batch(inserts);
      await tx.commit();
    } else {
      await tx.rollback();
    }
    return { isWritten, problems, changes };
  } finally {
    tx.close();
  }
}

export async function removeHistory(client: Client) {
  return (await client.execute("DELETE FROM money_history")).rowsAffected;
}

async function readExcelHistory(lastMonth: string) {
  const years = [];
  for (let year = FIRST_YEAR; year <= Number(lastMonth.slice(0, 4)); year++) {
    const sheets = await readXlsxFile(path.join(EXCEL_FOLDER, `Budżet domowy ${year} - PLN - wspólny.xlsx`));
    const sheet = (name: string) => sheets.find(({ sheet }) => sheet === name)?.data ?? [];
    years.push({ year, rows: sheet(YEAR_SHEET), monthSums: MONTH_SHEETS.map((month) => readMonthSum(sheet(month))) });
  }
  return buildHistory(years, lastMonth);
}

function printReport(history: History, report: Awaited<ReturnType<typeof runHistoryImport>>) {
  for (const { month, casitaCents, excelCents } of history.months) {
    console.log(`${month}  Casita ${formatZloty(casitaCents)}  Excel SUMA ${formatZloty(excelCents)}  difference ${formatZloty(casitaCents - excelCents)}`);
  }
  const byYear = new Map<string, number>();
  for (const { month, casitaCents } of history.months) byYear.set(month.slice(0, 4), (byYear.get(month.slice(0, 4)) ?? 0) + casitaCents);
  for (const [year, cents] of byYear) console.log(`${year} total: ${formatZloty(cents)}`);
  console.log(`\nOld rows without a new subcategory: ${history.unmapped.join("; ") || "none"}`);
  console.log("\nCategory changes:");
  for (const change of report.changes) console.log(`  ${change}`);
  if (report.problems.length) {
    console.log("\nProblems (nothing written):");
    for (const problem of report.problems) console.log(`  ${problem}`);
    process.exitCode = 1;
  }
  console.log(report.isWritten ? `\nWritten ${history.rows.length} history rows.` : "\nNothing written.");
}

async function main(args: string[]) {
  const { client } = await import("./index");
  try {
    if (args.includes("--remove")) {
      console.log(`Removed ${await removeHistory(client)} history rows.`);
      return;
    }
    const lastMonth = args.find((arg) => /^\d{4}-(0[1-9]|1[0-2])$/.test(arg));
    if (!lastMonth || lastMonth < `${FIRST_YEAR}-01`) throw new Error("Usage: tsx src/db/history_import.ts <last month YYYY-MM> [--write] | --remove");
    const history = await readExcelHistory(lastMonth);
    const report = await runHistoryImport(client, history, { isWrite: args.includes("--write") });
    printReport(history, report);
  } finally {
    client.close();
  }
}

if (process.argv[1]?.endsWith("history_import.ts")) {
  main(process.argv.slice(2)).catch((error) => {
    // Driver errors can carry the server's response text, so only their code reaches the log.
    const reason = error?.code ?? (error instanceof Error ? error.message : "unknown error");
    console.error(`History import failed: ${reason}`);
    process.exitCode = 1;
  });
}
