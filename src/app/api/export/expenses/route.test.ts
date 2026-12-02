import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, expect, it, vi } from "vitest";
import { AUTH_COOKIE_NAME, signCookie } from "@/lib/auth";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-expense-export-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "export.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("CALENDAR_TOKEN", "test-token");
vi.stubEnv("SESSION_SECRET", "test-session-secret-at-least-32-characters");
let database: typeof import("@/db");
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("exports every kept expense and every history row in the Polish Excel format", async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  await database.client.batch([
    "DELETE FROM money_expenses",
    "INSERT INTO money_categories (id, parent_id, name, sort_order, is_hidden) VALUES (900, NULL, 'Testowa grupa', 900, 0), (901, 900, 'Test; podkategoria', 1, 0)",
    `INSERT INTO money_expenses (amount_cents, category_id, spent_on, note, paid_by, entered_by, is_deleted, created_at, updated_at) VALUES
      (172450, 901, '2027-01-03', 'Sklep "Pod Lipą"', 'joint', 'Marlena', 0, '2027-01-03T10:00:00Z', '2027-01-03T10:00:00Z'),
      (999, 901, '2027-01-04', 'usunięty', 'Patryk', 'Patryk', 1, '2027-01-04T10:00:00Z', '2027-01-04T10:00:00Z'),
      (10, 901, '2027-01-05', '=SUMA(1)', 'Patryk', 'Patryk', 0, '2027-01-05T10:00:00Z', '2027-01-05T10:00:00Z')`,
    "INSERT INTO money_history (month, category_id, amount_cents) VALUES ('2024-05', 901, 5)",
  ], "write");
  const { GET } = await import("./route");

  const response = await GET(new NextRequest("http://localhost/api/export/expenses", { headers: { cookie: `${AUTH_COOKIE_NAME}=${await signCookie("Patryk")}` } }));
  const bytes = new Uint8Array(await response.arrayBuffer());

  expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  expect(response.headers.get("Content-Disposition")).toMatch(/^attachment; filename="la-casita-wydatki-\d{4}-\d{2}-\d{2}\.csv"$/);
  expect(new TextDecoder().decode(bytes.slice(3)).split("\r\n")).toEqual([
    "Data;Grupa;Podkategoria;Kwota;Waluta;Kto zapłacił;Notatka;Wpisane przez;Źródło",
    `2027-01-03;Testowa grupa;"Test; podkategoria";1724,50;EUR;Konto wspólne;"Sklep ""Pod Lipą""";Marlena;La Casita`,
    `2027-01-05;Testowa grupa;"Test; podkategoria";0,10;EUR;Patryk;'=SUMA(1);Patryk;La Casita`,
    `2024-05;Testowa grupa;"Test; podkategoria";0,05;PLN;;;;Excel`,
    "",
  ]);
});

it("refuses the calendar key, so only a signed-in partner can export expenses", async () => {
  const { GET } = await import("./route");

  const response = await GET(new NextRequest("http://localhost/api/export/expenses?token=test-token"));

  expect(response.status).toBe(401);
});
