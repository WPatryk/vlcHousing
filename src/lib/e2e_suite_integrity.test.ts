import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { verifyCookie } from "./auth";

describe("Playwright E2E Test Suite Integrity & Invariants", () => {
  const rootDir = process.cwd();

  it("should verify playwright.config.ts exists with mandatory invariants", () => {
    const configPath = path.join(rootDir, "playwright.config.ts");
    expect(fs.existsSync(configPath)).toBe(true);

    const content = fs.readFileSync(configPath, "utf8");
    expect(content).toContain("testDir: \"./e2e\"");
    expect(content).toContain("baseURL: \"http://localhost:3000\"");
    expect(content).toContain("webServer:");
    expect(content).toContain("command: \"pnpm dev\"");
    expect(content).toContain("port: 3000");
    expect(content).toContain("trace: \"on-first-retry\"");
  });

  it("should verify package.json has test:e2e and test:e2e:ui scripts", () => {
    const pkgPath = path.join(rootDir, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

    expect(pkg.scripts["test:e2e"]).toBe("playwright test");
    expect(pkg.scripts["test:e2e:ui"]).toBe("playwright test --ui");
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
