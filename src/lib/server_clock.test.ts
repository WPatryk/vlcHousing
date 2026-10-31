import { afterEach, describe, expect, it, vi } from "vitest";
import { serverNow } from "./server_clock";

const REAL_NOW = "2026-11-20T09:00:00.000Z";
const TEST_NOW = "2026-11-01T10:00:00+01:00";

describe("server clock for trip checks", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("uses the fixed test instant on the isolated E2E server", () => {
    vi.useFakeTimers({ now: new Date(REAL_NOW) });
    vi.stubEnv("E2E_DATABASE_PATH", ".e2e/properties.db");
    vi.stubEnv("E2E_NOW", TEST_NOW);
    expect(serverNow()).toBe("2026-11-01T09:00:00.000Z");
  });

  it.each([
    ["without the isolated E2E database", { E2E_NOW: TEST_NOW }],
    ["in a production build", { E2E_DATABASE_PATH: ".e2e/properties.db", E2E_NOW: TEST_NOW, NODE_ENV: "production" }],
    ["when no test instant is set", { E2E_DATABASE_PATH: ".e2e/properties.db" }],
  ])("uses the real clock %s", (_name, env) => {
    vi.useFakeTimers({ now: new Date(REAL_NOW) });
    vi.stubEnv("E2E_DATABASE_PATH", "");
    vi.stubEnv("E2E_NOW", "");
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
    expect(serverNow()).toBe(REAL_NOW);
  });
});
