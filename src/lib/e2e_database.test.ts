import path from "path";
import { describe, expect, it } from "vitest";
import { assertE2eDatabasePath } from "../../e2e/database";

describe("E2E database cleanup path guard", () => {
  const e2eArtifactsDir = path.join(process.cwd(), ".e2e");

  it("accepts a database inside the dedicated E2E directory", () => {
    const databasePath = path.join(e2eArtifactsDir, "properties.db");

    expect(assertE2eDatabasePath(databasePath, e2eArtifactsDir)).toBe(path.resolve(databasePath));
  });

  it("rejects the developer database and remote URLs", () => {
    expect(() => assertE2eDatabasePath("data/properties.db", e2eArtifactsDir)).toThrow(/dedicated .e2e directory/);
    expect(() => assertE2eDatabasePath("libsql://housing.turso.io", e2eArtifactsDir)).toThrow(/local path/);
  });
});
