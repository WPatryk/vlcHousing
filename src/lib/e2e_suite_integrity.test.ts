import { describe, it, expect, vi } from "vitest";
import fs from "fs";
import path from "path";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { verifyCookie } from "./auth";

describe("Playwright E2E Test Suite Integrity & Invariants", () => {
  const rootDir = process.cwd();

  it("runs isolated browser journeys on the configured port with diagnostics", async () => {
    vi.stubEnv("E2E_PORT", "3004");
    try {
      vi.resetModules();
      const { default: config } = await import("../../playwright.config");
      expect(config).toMatchObject({
        testDir: "./e2e",
        globalSetup: "./e2e/server.ts",
        use: { baseURL: "http://localhost:3004", trace: "on-first-retry" },
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("runs the offline check-in journey only on the mobile project", async () => {
    const { default: config } = await import("../../playwright.config");
    const spec = "**/transit_checkin_offline.spec.ts";
    const projects = Object.fromEntries((config.projects ?? []).map((project) => [project.name, project]));
    expect(projects["mobile-chromium"].testMatch).toContain(spec);
    expect(projects["chromium"].testIgnore).toContain(spec);
  });

  it.each([
    { port: undefined, expectedUrl: "http://localhost:3000" },
    { port: "3003", expectedUrl: "http://localhost:3003" },
  ])("connects the browser to the configured local port ($expectedUrl)", async ({ port, expectedUrl }) => {
    vi.stubEnv("E2E_PORT", port);
    vi.resetModules();
    try {
      const { default: config } = await import("../../playwright.config");
      expect(config.use?.baseURL).toBe(expectedUrl);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it("should verify package.json has test:e2e and test:e2e:ui scripts", () => {
    const pkgPath = path.join(rootDir, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

    expect(pkg.scripts["test:e2e"]).toBe("tsx e2e/database_bootstrap.ts && playwright test");
    expect(pkg.scripts["test:e2e:ui"]).toBe("tsx e2e/database_bootstrap.ts && playwright test --ui");
  });

  it("should verify all 6 required E2E user journey spec files exist", () => {
    const expectedSpecs = [
      "e2e/auth_session.spec.ts",
      "e2e/housing_lifecycle.spec.ts",
      "e2e/cargo_payload.spec.ts",
      "e2e/warsaw_handover.spec.ts",
      "e2e/runway_settlement.spec.ts",
      "e2e/statutory_dossiers.spec.ts",
    ];

    for (const spec of expectedSpecs) {
      const specPath = path.join(rootDir, spec);
      expect(fs.existsSync(specPath), "Spec file " + spec + " must exist").toBe(true);
      const content = fs.readFileSync(specPath, "utf8");
      expect(content).toContain("test.describe");
      expect(content).toContain("test(");
    }
  });

  it("should verify e2e helper modules exist and generate valid session cookies", async () => {
    const authHelperPath = path.join(rootDir, "e2e/helpers/auth.ts");
    const navHelperPath = path.join(rootDir, "e2e/helpers/navigation.ts");

    expect(fs.existsSync(authHelperPath)).toBe(true);
    expect(fs.existsSync(navHelperPath)).toBe(true);

    // Verify test helper cookie generation conforms with auth verification
    const patrykCookie = generateSignedSessionCookie("Patryk");
    expect(patrykCookie.startsWith("Patryk.")).toBe(true);
    const verifiedPatryk = await verifyCookie(patrykCookie);
    expect(verifiedPatryk).toBe("Patryk");

    const marlenaCookie = generateSignedSessionCookie("Marlena");
    expect(marlenaCookie.startsWith("Marlena.")).toBe(true);
    const verifiedMarlena = await verifyCookie(marlenaCookie);
    expect(verifiedMarlena).toBe("Marlena");
  });
});
