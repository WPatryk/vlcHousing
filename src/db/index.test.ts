import { afterEach, describe, expect, it, vi } from "vitest";

const { execute, mockClient } = vi.hoisted(() => {
  const execute = vi.fn();
  return { execute, mockClient: { execute } };
});

vi.mock("@libsql/client", () => ({ createClient: () => mockClient }));

afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  execute.mockReset();
});

describe("initializeDatabase", () => {
  it("preserves an older local table while creating missing tables", async () => {
    vi.stubEnv("NODE_ENV", "development");
    execute.mockImplementation(async (sql: string) => ({
      rows: sql.startsWith("PRAGMA") ? [{ name: "id" }] : [],
    }));
    const { initializeDatabase } = await import("./index");

    await initializeDatabase();

    const statements = execute.mock.calls.map(([sql]) => String(sql));
    expect(statements.some((sql) => sql.includes("DROP TABLE"))).toBe(false);
    expect(statements.some((sql) => sql.includes("DELETE FROM"))).toBe(false);
    expect(statements.findIndex((sql) => sql.includes("CREATE TABLE IF NOT EXISTS properties"))).toBeLessThan(
      statements.findIndex((sql) => sql.includes("ALTER TABLE properties ADD COLUMN listing_type")),
    );
    expect(statements).toContain("ALTER TABLE milestones ADD COLUMN phase TEXT NOT NULL DEFAULT 'Phase 1: Warsaw Exit'");
    expect(statements).toContain("ALTER TABLE properties ADD COLUMN listing_type TEXT DEFAULT 'rent'");
    expect(statements).toContain("ALTER TABLE properties ADD COLUMN assigned_to TEXT DEFAULT 'Both'");
    expect(statements).toContain("ALTER TABLE neighborhoods ADD COLUMN avg_rent_per_sqm REAL");
    expect(statements).toContain("ALTER TABLE relocation_profile ADD COLUMN housing_warsaw_gross_pln REAL NOT NULL DEFAULT 3000.0");
    expect(statements).toContain("ALTER TABLE relocation_profile ADD COLUMN housing_debts_currency TEXT NOT NULL DEFAULT 'EUR'");
    expect(statements).toContain("ALTER TABLE relocation_profile ADD COLUMN split_ratio_patryk_percent REAL NOT NULL DEFAULT 50.0");
    expect(statements.some((sql) => sql.includes("CREATE TABLE IF NOT EXISTS transit_receipts"))).toBe(true);
  });
});
