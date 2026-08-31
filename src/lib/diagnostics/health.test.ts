import { describe, it, expect } from "vitest";
import {
  maskDatabaseUrl,
  getStorageEngineInfo,
  getSessionStatus,
  buildBackupSnapshot,
} from "./health";

describe("Health & Diagnostics Utilities", () => {
  describe("maskDatabaseUrl", () => {
    it("returns default local path for empty input", () => {
      expect(maskDatabaseUrl(undefined)).toBe("file:data/properties.db (Local)");
      expect(maskDatabaseUrl("")).toBe("file:data/properties.db (Local)");
    });

    it("returns file: urls unchanged", () => {
      expect(maskDatabaseUrl("file:data/properties.db")).toBe("file:data/properties.db");
    });

    it("masks remote hostnames properly", () => {
      const masked = maskDatabaseUrl("libsql://valencia-relocation-testdb.turso.io");
      expect(masked).toContain("libsql://");
      expect(masked).toContain("...");
      expect(masked).toContain("turso.io");
    });
  });

  describe("getStorageEngineInfo", () => {
    it("detects local SQLite when no TURSO_DATABASE_URL is provided", () => {
      const info = getStorageEngineInfo("");
      expect(info.engine).toBe("sqlite");
      expect(info.isCloud).toBe(false);
      expect(info.label).toBe("Local (SQLite)");
    });

    it("detects Cloud Turso when TURSO_DATABASE_URL is provided", () => {
      const info = getStorageEngineInfo("libsql://valencia-relocation.turso.io");
      expect(info.engine).toBe("turso");
      expect(info.isCloud).toBe(true);
      expect(info.label).toBe("Cloud (Turso)");
    });
  });

  describe("getSessionStatus", () => {
    it("identifies active verified partner session", () => {
      const status = getSessionStatus("Patryk");
      expect(status.isAuthenticated).toBe(true);
      expect(status.partner).toBe("Patryk");
      expect(status.mode).toBe("production");
      expect(status.ttlDays).toBe(90);
    });

    it("identifies development mode bypass", () => {
      const status = getSessionStatus(null, true);
      expect(status.isAuthenticated).toBe(true);
      expect(status.mode).toBe("development");
    });

    it("identifies guest / unauthenticated status", () => {
      const status = getSessionStatus(null, false);
      expect(status.isAuthenticated).toBe(false);
      expect(status.partner).toBeNull();
      expect(status.mode).toBe("guest");
    });
  });

  describe("buildBackupSnapshot", () => {
    it("builds structured snapshot with correct counts", () => {
      const mockData = {
        properties: [{ id: 1, title: "Ruzafa Flat" }],
        milestones: [{ id: 1, title: "NIE Appointment" }, { id: 2, title: "Padron" }],
      };

      const snapshot = buildBackupSnapshot(mockData, "libsql://test.turso.io");
      expect(snapshot.version).toBe("2.5.0");
      expect(snapshot.engine).toBe("turso");
      expect(snapshot.recordCounts.properties).toBe(1);
      expect(snapshot.recordCounts.milestones).toBe(2);
      expect(snapshot.tables.properties).toHaveLength(1);
      expect(snapshot.exportedAt).toBeDefined();
    });
  });
});
