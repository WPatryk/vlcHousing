import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { AUTH_COOKIE_NAME, signCookie } from "@/lib/auth";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-calendar-feed-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "calendar.db"));
vi.stubEnv("E2E_NOW", "2026-11-24T08:00:00.000Z");
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("CALENDAR_TOKEN", "test-token");
vi.stubEnv("SESSION_SECRET", "test-session-secret-at-least-32-characters");
let database: typeof import("@/db");
const feed = async (query: string, headers: Record<string, string> = {}) => (await import("./route")).GET(new NextRequest(`http://localhost/api/export/calendar${query}`, { headers }));

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  await database.client.batch([
    "INSERT INTO money_categories (id, parent_id, name, sort_order, is_hidden) VALUES (900, NULL, 'Testowa grupa', 900, 0), (901, 900, 'Test', 1, 0)",
    `INSERT INTO money_bills (name, category_id, paid_by, frequency, day_of_month, month, amount_cents, starts_on, ends_on, created_by, created_at, updated_at) VALUES
      ('Siłownia', 901, 'Patryk', 'monthly', 3, NULL, 3000, '2026-12-01', '2027-01-31', 'Patryk', '2026-11-01', '2026-11-01'),
      ('Joga', 901, 'Marlena', 'yearly', 10, 3, NULL, '2026-01-01', NULL, 'Marlena', '2026-11-01', '2026-11-01')`,
    "INSERT INTO todos (title, assigned_to, due_on, created_by, created_at, updated_at) VALUES ('Odebrać paczkę', 'Both', '2026-12-02', 'Patryk', '2026-11-01', '2026-11-01')",
    "INSERT INTO events (title, date, start_time, assigned_to, reminder, created_by, created_at, updated_at) VALUES ('Weterynarz', '2026-12-10', '18:30', 'Marlena', '1h', 'Marlena', '2026-11-01', '2026-11-01')",
  ], "write");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); });

it("shows the whole household's bills, to-dos and events to an old link that still names one partner", async () => {
  const everything = await (await feed("?token=test-token")).text();
  const oldLink = await (await feed("?token=test-token&partner=Patryk")).text();

  expect(everything).toContain("SUMMARY:[Marlena] Joga");
  expect(everything).toContain("SUMMARY:[Patryk] Siłownia");
  expect(everything).toContain("SUMMARY:[Razem] Odebrać paczkę");
  expect(everything).toContain("SUMMARY:[Marlena] Weterynarz");
  expect(oldLink).toBe(everything);
});

it("opens with the calendar key or a signed-in partner, and refuses anyone else", async () => {
  expect((await feed("")).status).toBe(401);
  expect((await feed("?token=wrong")).status).toBe(401);
  expect((await feed("", { cookie: `${AUTH_COOKIE_NAME}=${await signCookie("Marlena")}` })).status).toBe(200);
});
