import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** Production sources may only mention the retired default date in the legacy-fixture migration. */
const ALLOWED = new Set(["src/db/trip_migration.ts", "src/lib/trip_date_audit.test.ts"]);
const RETIRED = /2026-11-15|November 15|Nov 15|15 Nov/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "tests" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path.replaceAll("\\", "/")] : [];
  });
}

describe("retired default move date", () => {
  it("is absent from production sources outside the legacy migration", () => {
    const offenders = sourceFiles("src").filter(path => !ALLOWED.has(path) && RETIRED.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });
});
