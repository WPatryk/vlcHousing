import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, expect, it, vi } from "vitest";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-calendar-fresh-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "fresh.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("CALENDAR_TOKEN", "test-token");
afterAll(async () => { (await import("@/db")).client.close(); vi.unstubAllEnvs(); });

it("answers a calendar app that asks for the feed before anyone opened the app on a new database", async () => {
  const { GET } = await import("./route");

  const response = await GET(new NextRequest("http://localhost/api/export/calendar?token=test-token"));

  expect(response.status).toBe(200);
});
