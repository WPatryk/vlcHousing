import { expect, test } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

const PROTECTED_ENDPOINTS = [
  ["/api/export/calendar", /^Sign in, or use a valid calendar link\.$/],
  ["/api/export/todoist", /^Sign in to download this file\.$/],
  ["/api/export/backup", /^Sign in to download this file\.$/],
  ["/api/diagnostics/health", /Unauthorized/],
] as const;

test.describe("Authenticated export and diagnostics contracts", () => {
  test("rejects anonymous export and diagnostics requests with JSON errors", async ({ request }) => {
    for (const [endpoint, error] of PROTECTED_ENDPOINTS) {
      const response = await request.get(endpoint);

      expect(response.status(), endpoint).toBe(401);
      expect(response.headers()["content-type"], endpoint).toContain("application/json");
      await expect(response.json()).resolves.toMatchObject({ error: expect.stringMatching(error) });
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
        fetch("/api/export/todoist?partner=Patryk").then(async (response) => ({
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

    const [calendar, todoist, backup, diagnostics] = responses;
    expect(calendar).toMatchObject({ status: 200, contentType: expect.stringContaining("text/calendar"), disposition: expect.stringContaining(".ics") });
    expect(calendar.body).toContain("BEGIN:VCALENDAR");
    expect(todoist).toMatchObject({ status: 200, contentType: expect.stringContaining("text/csv"), disposition: expect.stringContaining(".csv") });
    expect(todoist.body).toContain("TYPE,CONTENT,DESCRIPTION");
    expect(backup).toMatchObject({ status: 200, contentType: expect.stringContaining("application/json"), disposition: expect.stringContaining(".json") });
    expect(JSON.parse(backup.body)).toMatchObject({ engine: "sqlite", tables: { properties: expect.any(Array), trip_plan: [expect.objectContaining({ pinnedAnchors: "arrival,days" })], trip_overnight_stays: [], trip_checkins: [] } });
    expect(diagnostics).toMatchObject({ status: 200, contentType: expect.stringContaining("application/json") });
    expect(JSON.parse(diagnostics.body)).toMatchObject({ status: "healthy", storage: { engine: "sqlite" }, session: { isAuthenticated: true, partner: "Patryk" } });
  });
});
