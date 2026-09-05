import { describe, it, expect } from "vitest";
import {
  MANDATORY_BACKUP_TABLES,
  validateBackupSnapshot,
  validateRestorePlan,
  getNextScheduledBackupDate,
  BackupValidationResult,
} from "./backup_scheduler";
import { DatabaseSnapshot } from "./health";

describe("Ticket #32.2: Automated Turso Cloud Backup & Disaster Recovery Scheduler", () => {
  const validSnapshot: DatabaseSnapshot = {
    version: "2.5.0",
    exportedAt: "2026-09-05T12:00:00.000Z",
    environment: "production",
    engine: "turso",
    tables: {
      properties: [{ id: 1, title: "Ruzafa Flat" }],
      viewings: [{ id: 1, propertyId: 1 }],
      cargo_boxes: [{ id: 1, boxNumber: "B01" }],
      cargo_items: [{ id: 1, name: "Monitor", boxId: 1 }],
      milestones: [{ id: 1, title: "Pack Office" }],
      pet_transit_steps: [{ id: 1, title: "Cat Passport" }],
      relocation_expenses: [{ id: 1, category: "Transit", amountEur: 65 }],
      neighborhoods: [{ id: "ruzafa", name: "Ruzafa" }],
      warsaw_apartment_items: [{ id: 1, name: "Sofa" }],
    },
    recordCounts: {
      properties: 1,
      viewings: 1,
      cargo_boxes: 1,
      cargo_items: 1,
      milestones: 1,
      pet_transit_steps: 1,
      relocation_expenses: 1,
      neighborhoods: 1,
      warsaw_apartment_items: 1,
    },
  };

  describe("MANDATORY_BACKUP_TABLES", () => {
    it("contains all 9 essential core relocation tables", () => {
      expect(MANDATORY_BACKUP_TABLES).toContain("properties");
      expect(MANDATORY_BACKUP_TABLES).toContain("viewings");
      expect(MANDATORY_BACKUP_TABLES).toContain("cargo_boxes");
      expect(MANDATORY_BACKUP_TABLES).toContain("cargo_items");
      expect(MANDATORY_BACKUP_TABLES).toContain("milestones");
      expect(MANDATORY_BACKUP_TABLES).toContain("pet_transit_steps");
      expect(MANDATORY_BACKUP_TABLES).toContain("relocation_expenses");
      expect(MANDATORY_BACKUP_TABLES).toContain("neighborhoods");
      expect(MANDATORY_BACKUP_TABLES).toContain("warsaw_apartment_items");
      expect(MANDATORY_BACKUP_TABLES.length).toBe(9);
    });
  });

  describe("validateBackupSnapshot", () => {
    it("validates a healthy complete JSON snapshot", () => {
      const result = validateBackupSnapshot(validSnapshot);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.totalRecords).toBe(9);
      expect(result.tableCounts.properties).toBe(1);
      expect(result.tableCounts.pet_transit_steps).toBe(1);
    });

    it("rejects non-object or null input", () => {
      expect(validateBackupSnapshot(null).isValid).toBe(false);
      expect(validateBackupSnapshot("invalid").isValid).toBe(false);
      expect(validateBackupSnapshot(undefined).isValid).toBe(false);
    });

    it("detects missing required top-level metadata fields", () => {
      const corrupt = { ...validSnapshot, version: "" };
      const result = validateBackupSnapshot(corrupt);
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes("version"))).toBe(true);
    });

    it("detects missing mandatory database tables in snapshot", () => {
      const incomplete = {
        ...validSnapshot,
        tables: {
          properties: [{ id: 1 }],
          // missing viewings, cargo, etc.
        },
      };
      const result = validateBackupSnapshot(incomplete);
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes("Missing table"))).toBe(true);
    });

    it("detects mismatch between recordCounts and actual table row lengths", () => {
      const mismatch = {
        ...validSnapshot,
        recordCounts: {
          ...validSnapshot.recordCounts,
          properties: 999, // actual is 1
        },
      };
      const result = validateBackupSnapshot(mismatch);
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes("mismatch"))).toBe(true);
    });
  });

  describe("validateRestorePlan", () => {
    it("generates a valid disaster recovery restore plan for Turso and SQLite", () => {
      const planTurso = validateRestorePlan(validSnapshot, "turso");
      expect(planTurso.canRestore).toBe(true);
      expect(planTurso.steps.length).toBeGreaterThanOrEqual(4);
      expect(planTurso.steps[0]).toContain("Turso");

      const planSqlite = validateRestorePlan(validSnapshot, "sqlite");
      expect(planSqlite.canRestore).toBe(true);
      expect(planSqlite.steps[0]).toContain("SQLite");
    });

    it("prevents restore if snapshot is corrupted or invalid", () => {
      const corrupt = { ...validSnapshot, tables: {} as any };
      const plan = validateRestorePlan(corrupt, "turso");
      expect(plan.canRestore).toBe(false);
      expect(plan.warnings.length).toBeGreaterThan(0);
    });
  });

  describe("getNextScheduledBackupDate", () => {
    it("calculates due status when last backup was more than frequency period ago", () => {
      const oldBackup = "2026-09-01T00:00:00.000Z";
      const schedule = getNextScheduledBackupDate(oldBackup, 1, new Date("2026-09-05T12:00:00.000Z"));
      expect(schedule.isDue).toBe(true);
      expect(schedule.daysSinceLastBackup).toBeGreaterThan(3);
    });

    it("calculates not due when backup was recent", () => {
      const recentBackup = "2026-09-05T10:00:00.000Z";
      const schedule = getNextScheduledBackupDate(recentBackup, 1, new Date("2026-09-05T12:00:00.000Z"));
      expect(schedule.isDue).toBe(false);
      expect(schedule.daysSinceLastBackup).toBe(0);
    });
  });
});
