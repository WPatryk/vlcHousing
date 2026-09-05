/**
 * In-Memory Sliding-Window IP Rate Limiter
 * Provides brute-force protection for 4-digit PIN gates and sensitive actions.
 * Enforces a 60-second sliding window, max 5 failed attempts per IP,
 * and progressive exponential lockout backoff (60s -> 120s -> 240s -> max 900s).
 */

export interface RateLimitStatus {
  allowed: boolean;
  remainingAttempts: number;
  lockedOut: boolean;
  retryAfterSeconds?: number;
}

export interface RateLimitOptions {
  windowMs?: number;
  maxAttempts?: number;
  baseLockoutMs?: number;
  maxLockoutMs?: number;
  cleanupIntervalMs?: number;
}

interface IpRecord {
  timestamps: number[];
  lockoutUntil: number;
  consecutiveLockouts: number;
}

export const RATE_LIMIT_CONFIG = {
  WINDOW_MS: 60 * 1000, // 60-second sliding window
  MAX_ATTEMPTS: 5, // Max 5 failed attempts per window
  BASE_LOCKOUT_MS: 60 * 1000, // 60-second base lockout
  MAX_LOCKOUT_MS: 15 * 60 * 1000, // Max 15 minutes (900s)
  CLEANUP_INTERVAL_MS: 5 * 60 * 1000, // Prune stale records every 5 minutes
};

export class SlidingWindowRateLimiter {
  private records = new Map<string, IpRecord>();
  private lastCleanup: number;
  private readonly windowMs: number;
  private readonly maxAttempts: number;
  private readonly baseLockoutMs: number;
  private readonly maxLockoutMs: number;
  private readonly cleanupIntervalMs: number;

  constructor(options?: RateLimitOptions) {
    this.windowMs = options?.windowMs ?? RATE_LIMIT_CONFIG.WINDOW_MS;
    this.maxAttempts = options?.maxAttempts ?? RATE_LIMIT_CONFIG.MAX_ATTEMPTS;
    this.baseLockoutMs = options?.baseLockoutMs ?? RATE_LIMIT_CONFIG.BASE_LOCKOUT_MS;
    this.maxLockoutMs = options?.maxLockoutMs ?? RATE_LIMIT_CONFIG.MAX_LOCKOUT_MS;
    this.cleanupIntervalMs = options?.cleanupIntervalMs ?? RATE_LIMIT_CONFIG.CLEANUP_INTERVAL_MS;
    this.lastCleanup = Date.now();
  }

  /**
   * Auto-prune method to clear expired IP entries.
   * Cleans up records whose lockout has expired and whose attempts are all outside the sliding window.
   */
  public pruneExpired(now: number = Date.now()): void {
    this.lastCleanup = now;
    for (const [ip, record] of this.records.entries()) {
      if (record.lockoutUntil > now) {
        continue;
      }
      const validTimestamps = record.timestamps.filter(
        (t) => now - t < this.windowMs
      );
      if (validTimestamps.length === 0) {
        this.records.delete(ip);
      } else {
        record.timestamps = validTimestamps;
      }
    }
  }

  private maybeAutoPrune(now: number): void {
    if (now - this.lastCleanup >= this.cleanupIntervalMs || this.records.size > 5000) {
      this.pruneExpired(now);
    }
  }

  /**
   * Checks if an IP is allowed to make an attempt.
   */
  public checkRateLimit(ip: string, now: number = Date.now()): RateLimitStatus {
    this.maybeAutoPrune(now);
    const record = this.records.get(ip);

    if (!record) {
      return {
        allowed: true,
        remainingAttempts: this.maxAttempts,
        lockedOut: false,
        retryAfterSeconds: 0,
      };
    }

    if (record.lockoutUntil > now) {
      const retryAfterSeconds = Math.ceil((record.lockoutUntil - now) / 1000);
      return {
        allowed: false,
        remainingAttempts: 0,
        lockedOut: true,
        retryAfterSeconds,
      };
    }

    const windowStart = now - this.windowMs;
    const activeTimestamps = record.timestamps.filter((t) => t > windowStart);
    record.timestamps = activeTimestamps;

    const remainingAttempts = Math.max(0, this.maxAttempts - activeTimestamps.length);

    return {
      allowed: remainingAttempts > 0,
      remainingAttempts,
      lockedOut: false,
      retryAfterSeconds: 0,
    };
  }

  /**
   * Records a failed attempt for an IP.
   * If failed attempts reach the threshold, triggers exponential lockout backoff.
   */
  public recordFailedAttempt(ip: string, now: number = Date.now()): RateLimitStatus {
    this.maybeAutoPrune(now);
    let record = this.records.get(ip);

    if (!record) {
      record = {
        timestamps: [],
        lockoutUntil: 0,
        consecutiveLockouts: 0,
      };
      this.records.set(ip, record);
    }

    // If already locked out, keep lockout active
    if (record.lockoutUntil > now) {
      const retryAfterSeconds = Math.ceil((record.lockoutUntil - now) / 1000);
      return {
        allowed: false,
        remainingAttempts: 0,
        lockedOut: true,
        retryAfterSeconds,
      };
    }

    const windowStart = now - this.windowMs;
    record.timestamps = record.timestamps.filter((t) => t > windowStart);
    record.timestamps.push(now);

    if (record.timestamps.length >= this.maxAttempts) {
      record.consecutiveLockouts += 1;
      const backoffMultiplier = Math.pow(2, record.consecutiveLockouts - 1);
      const lockoutDuration = Math.min(
        this.baseLockoutMs * backoffMultiplier,
        this.maxLockoutMs
      );
      record.lockoutUntil = now + lockoutDuration;
      const retryAfterSeconds = Math.ceil(lockoutDuration / 1000);

      return {
        allowed: false,
        remainingAttempts: 0,
        lockedOut: true,
        retryAfterSeconds,
      };
    }

    const remainingAttempts = this.maxAttempts - record.timestamps.length;
    return {
      allowed: true,
      remainingAttempts,
      lockedOut: false,
      retryAfterSeconds: 0,
    };
  }

  /**
   * Resets rate limit counters for a given IP.
   */
  public resetRateLimit(ip: string): void {
    this.records.delete(ip);
  }

  // Aliases for compatibility with earlier interfaces
  public check(ip: string, now: number = Date.now()): RateLimitStatus {
    return this.checkRateLimit(ip, now);
  }

  public recordFailure(ip: string, now: number = Date.now()): RateLimitStatus {
    return this.recordFailedAttempt(ip, now);
  }

  public reset(ip: string): void {
    this.resetRateLimit(ip);
  }

  public clearAll(): void {
    this.records.clear();
  }

  public clear(): void {
    this.records.clear();
  }

  public getRecordCount(): number {
    return this.records.size;
  }
}

// Global singleton instance
export const authRateLimiter = new SlidingWindowRateLimiter();
export const rateLimiter = authRateLimiter;

export function checkRateLimit(ip: string, now?: number): RateLimitStatus {
  return authRateLimiter.checkRateLimit(ip, now);
}

export function recordFailedAttempt(ip: string, now?: number): RateLimitStatus {
  return authRateLimiter.recordFailedAttempt(ip, now);
}

export function resetRateLimit(ip: string): void {
  authRateLimiter.resetRateLimit(ip);
}

/**
 * Extracts client IP from request headers (x-forwarded-for, x-real-ip, cf-connecting-ip, fallback 127.0.0.1).
 */
export function getClientIp(
  headersMap?: Headers | Map<string, string | string[] | undefined> | Record<string, string | string[] | undefined>
): string {
  if (!headersMap) {
    return "127.0.0.1";
  }

  const getHeader = (name: string): string | null => {
    if (typeof (headersMap as Headers).get === "function") {
      return (headersMap as Headers).get(name);
    }
    const val =
      (headersMap as Record<string, string | string[] | undefined>)[name] ||
      (headersMap as Record<string, string | string[] | undefined>)[name.toLowerCase()];
    if (Array.isArray(val)) return val[0] || null;
    return (val as string) || null;
  };

  const xForwardedFor = getHeader("x-forwarded-for");
  if (xForwardedFor) {
    const firstIp = xForwardedFor.split(",")[0].trim();
    if (firstIp) return firstIp;
  }

  const xRealIp = getHeader("x-real-ip");
  if (xRealIp && xRealIp.trim()) {
    return xRealIp.trim();
  }

  const cfConnectingIp = getHeader("cf-connecting-ip");
  if (cfConnectingIp && cfConnectingIp.trim()) {
    return cfConnectingIp.trim();
  }

  return "127.0.0.1";
}
