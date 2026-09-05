import { DatabaseSnapshot } from "./health";

export const MANDATORY_BACKUP_TABLES = [
  "properties",
  "viewings",
  "cargo_boxes",
  "cargo_items",
  "milestones",
  "pet_transit_steps",
  "relocation_expenses",
  "neighborhoods",
  "warsaw_apartment_items",
] as const;

export type MandatoryTable = (typeof MANDATORY_BACKUP_TABLES)[number];

export interface BackupValidationResult {
  isValid: boolean;
  errors: string[];
  tableCounts: Record<string, number>;
  totalRecords: number;
}

export interface RestorePlan {
  canRestore: boolean;
  targetEngine: "turso" | "sqlite";
  steps: string[];
  warnings: string[];
  tableCounts: Record<string, number>;
}

export interface ScheduledBackupInfo {
  nextRunDate: string;
  isDue: boolean;
  daysSinceLastBackup: number;
}

/**
 * Validates the structural integrity and table counts of a database snapshot JSON.
 */
export function validateBackupSnapshot(snapshot: unknown): BackupValidationResult {
  const errors: string[] = [];
  const tableCounts: Record<string, number> = {};
  let totalRecords = 0;

  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return {
      isValid: false,
      errors: ["Invalid snapshot format: expected an object."],
      tableCounts: {},
      totalRecords: 0,
    };
  }

  const snap = snapshot as Partial<DatabaseSnapshot>;

  if (!snap.version || typeof snap.version !== "string") {
    errors.push("Missing or invalid snapshot version.");
  }

  if (!snap.exportedAt || isNaN(Date.parse(snap.exportedAt))) {
    errors.push("Missing or invalid exportedAt timestamp.");
  }

  if (!snap.tables || typeof snap.tables !== "object" || Array.isArray(snap.tables)) {
    errors.push("Missing or invalid tables container.");
    return {
      isValid: false,
      errors,
      tableCounts: {},
      totalRecords: 0,
    };
  }

  // Verify all mandatory tables exist and count records
  for (const table of MANDATORY_BACKUP_TABLES) {
    const rows = (snap.tables as Record<string, unknown>)[table];
    if (!Array.isArray(rows)) {
      errors.push(`Missing table in snapshot: "${table}".`);
      tableCounts[table] = 0;
    } else {
      tableCounts[table] = rows.length;
      totalRecords += rows.length;

      // Verify recordCounts match if provided
      if (snap.recordCounts && typeof snap.recordCounts === "object") {
        const declaredCount = (snap.recordCounts as Record<string, number>)[table];
        if (typeof declaredCount === "number" && declaredCount !== rows.length) {
          errors.push(
            `Record count mismatch for "${table}": metadata says ${declaredCount}, but found ${rows.length} rows.`
          );
        }
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    tableCounts,
    totalRecords,
  };
}

/**
 * Generates actionable disaster recovery restore steps for the specified engine.
 */
export function validateRestorePlan(
  snapshot: unknown,
  targetEngine: "turso" | "sqlite" = "turso"
): RestorePlan {
  const validation = validateBackupSnapshot(snapshot);

  if (!validation.isValid) {
    return {
      canRestore: false,
      targetEngine,
      steps: [],
      warnings: validation.errors,
      tableCounts: validation.tableCounts,
    };
  }

  const steps: string[] = [];

  if (targetEngine === "turso") {
    steps.push(
      "1. Connect to remote Turso database via LibSQL CLI or dashboard (`turso db shell <db-name>`).",
      "2. Verify network connectivity and backup snapshot authorization token.",
      "3. Execute transaction-wrapped batch INSERT commands for all 9 tables in foreign key order.",
      "4. Run row count parity check against snapshot metadata to ensure 100% integrity."
    );
  } else {
    steps.push(
      "1. Initialize local SQLite database file at `data/properties.db` (`pnpm db:seed` or restore script).",
      "2. Load JSON snapshot tables and execute Drizzle schema inserts with WAL mode enabled.",
      "3. Verify file permissions and read/write integrity.",
      "4. Run `pnpm test` to verify all domain invariants pass against the restored dataset."
    );
  }

  return {
    canRestore: true,
    targetEngine,
    steps,
    warnings: [],
    tableCounts: validation.tableCounts,
  };
}

/**
 * Computes backup freshness and next scheduled cron execution time.
 */
export function getNextScheduledBackupDate(
  lastBackupDate?: string,
  frequencyDays: number = 1,
  now: Date = new Date()
): ScheduledBackupInfo {
  if (!lastBackupDate) {
    return {
      nextRunDate: now.toISOString(),
      isDue: true,
      daysSinceLastBackup: 999,
    };
  }

  const lastDate = new Date(lastBackupDate);
  const diffMs = now.getTime() - lastDate.getTime();
  const daysSinceLastBackup = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const nextDate = new Date(lastDate);
  nextDate.setDate(nextDate.getDate() + frequencyDays);

  const isDue = now.getTime() >= nextDate.getTime();

  return {
    nextRunDate: nextDate.toISOString(),
    isDue,
    daysSinceLastBackup: Math.max(0, daysSinceLastBackup),
  };
}
