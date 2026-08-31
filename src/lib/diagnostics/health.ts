export interface StorageEngineInfo {
  engine: "turso" | "sqlite";
  label: string;
  isCloud: boolean;
  databaseUrlMasked: string;
}

export interface SessionStatusInfo {
  isAuthenticated: boolean;
  partner: string | null;
  mode: "production" | "development" | "guest";
  ttlDays: number;
  description: string;
}

export interface DatabaseSnapshot {
  version: string;
  exportedAt: string;
  environment: string;
  engine: "turso" | "sqlite";
  tables: Record<string, any[]>;
  recordCounts: Record<string, number>;
}

export function maskDatabaseUrl(url?: string): string {
  if (!url) return "file:data/properties.db (Local)";
  if (url.startsWith("file:")) return url;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname;
    if (host.length <= 12) return `${parsed.protocol}//${host}`;
    const maskedHost = `${host.slice(0, 6)}...${host.slice(-8)}`;
    return `${parsed.protocol}//${maskedHost}`;
  } catch {
    return url.length > 20 ? `${url.slice(0, 10)}...` : url;
  }
}

export function getStorageEngineInfo(envTursoUrl?: string): StorageEngineInfo {
  const tursoUrl = envTursoUrl ?? process.env.TURSO_DATABASE_URL;
  const isCloud = Boolean(tursoUrl && tursoUrl.trim().length > 0);

  return {
    engine: isCloud ? "turso" : "sqlite",
    label: isCloud ? "Cloud (Turso)" : "Local (SQLite)",
    isCloud,
    databaseUrlMasked: maskDatabaseUrl(tursoUrl),
  };
}

export function getSessionStatus(
  partner: string | null,
  isDevBypass = false
): SessionStatusInfo {
  if (partner) {
    return {
      isAuthenticated: true,
      partner,
      mode: "production",
      ttlDays: 90,
      description: `Active verified session for ${partner} (90-day HMAC token)`,
    };
  }

  if (isDevBypass) {
    return {
      isAuthenticated: true,
      partner: "Patryk & Marlena",
      mode: "development",
      ttlDays: 999,
      description: "Development bypass active (no session secret enforced)",
    };
  }

  return {
    isAuthenticated: false,
    partner: null,
    mode: "guest",
    ttlDays: 0,
    description: "No active authenticated session",
  };
}

export function buildBackupSnapshot(
  tablesData: Record<string, any[]>,
  tursoUrl?: string
): DatabaseSnapshot {
  const counts: Record<string, number> = {};
  for (const [table, rows] of Object.entries(tablesData)) {
    counts[table] = Array.isArray(rows) ? rows.length : 0;
  }

  const isCloud = Boolean(tursoUrl ?? process.env.TURSO_DATABASE_URL);

  return {
    version: "2.5.0",
    exportedAt: new Date().toISOString(),
    environment: process.env.NODE_ENV || "production",
    engine: isCloud ? "turso" : "sqlite",
    tables: tablesData,
    recordCounts: counts,
  };
}
