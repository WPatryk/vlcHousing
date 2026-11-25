import { expect, test } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

const PROTECTED_ENDPOINTS = [
  "/api/export/calendar",
  "/api/export/backup",
  "/api/diagnostics/health",
] as const;

test.describe("Authenticated export and diagnostics contracts", () => {
  test("rejects anonymous export and diagnostics requests with JSON errors", async ({ request }) => {
    for (const endpoint of PROTECTED_ENDPOINTS) {
      const response = await request.get(endpoint);

      expect(response.status(), endpoint).toBe(401);
      expect(response.headers()["content-type"], endpoint).toContain("application/json");
      await expect(response.json()).resolves.toMatchObject({ error: expect.stringMatching(/Unauthorized/) });
    }
  });

  test("serves seeded exports and diagnostics to a signed partner session", async ({ page }) => {
    await loginViaKeypad(page, "Patryk");

    const responses = await page.evaluate(async () =>
      Promise.all([
        fetch("/api/export/calendar?partner=Patryk").then(async (response) => ({
          status: response.status,
          contentType: response.headers.get("content-type"),
          disposition: response.headers.get("content-disposition"),
          body: await response.text(),
        })),
        fetch("/api/export/backup").then(async (response) => ({
          status: response.status,
          contentType: response.headers.get("content-type"),
          disposition: response.headers.get("content-disposition"),
          body: await response.text(),
        })),
        fetch("/api/diagnostics/health").then(async (response) => ({
          status: response.status,
          contentType: response.headers.get("content-type"),
          body: await response.text(),
        })),
      ])
    );

    const [calendar, backup, diagnostics] = responses;
    expect(calendar).toMatchObject({ status: 200, contentType: expect.stringContaining("text/calendar"), disposition: expect.stringContaining(".ics") });
    expect(calendar.body).toContain("BEGIN:VCALENDAR");
    expect(backup).toMatchObject({ status: 200, contentType: expect.stringContaining("application/json"), disposition: expect.stringContaining(".json") });
    expect(JSON.parse(backup.body)).toMatchObject({ engine: "sqlite", tables: { money_categories: expect.any(Array), money_warsaw_rent: expect.arrayContaining([expect.objectContaining({ valid_from: "2026-01", rent_cents: 300_000, admin_fee_cents: 80_000 })]), pet_travel: [expect.objectContaining({ id: 1 })], todos: expect.any(Array) } });
    expect(JSON.parse(backup.body).tables).not.toHaveProperty("trip_plan");
    expect(diagnostics).toMatchObject({ status: 200, contentType: expect.stringContaining("application/json") });
    expect(JSON.parse(diagnostics.body)).toMatchObject({ status: "healthy", storage: { engine: "sqlite" }, session: { isAuthenticated: true, partner: "Patryk" } });
  });
});
