import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  signCookie,
  verifyCookie,
  timingSafeStringEqual,
  verifyPartnerPin,
  AUTH_COOKIE_NAME,
  PARTNERS,
} from "./auth";
import {
  authRateLimiter,
  rateLimiter,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
  getClientIp,
  SlidingWindowRateLimiter,
  RATE_LIMIT_CONFIG,
} from "./rate_limit";

describe("Auth Utilities (HMAC Cookie & Constant Time)", () => {
  const originalSecret = process.env.SESSION_SECRET;
  const originalPatrykPin = process.env.APP_PIN_PATRYK;
  const originalMarlenaPin = process.env.APP_PIN_MARLENA;

  beforeEach(() => {
    process.env.SESSION_SECRET = "test_super_secret_session_key_123456";
    authRateLimiter.clearAll();
  });

  afterEach(() => {
    if (originalSecret !== undefined) {
      process.env.SESSION_SECRET = originalSecret;
    } else {
      delete process.env.SESSION_SECRET;
    }

    if (originalPatrykPin !== undefined) {
      process.env.APP_PIN_PATRYK = originalPatrykPin;
    } else {
      delete process.env.APP_PIN_PATRYK;
    }

    if (originalMarlenaPin !== undefined) {
      process.env.APP_PIN_MARLENA = originalMarlenaPin;
    } else {
      delete process.env.APP_PIN_MARLENA;
    }

    vi.unstubAllEnvs();

    authRateLimiter.clearAll();
  });

  it("exports correct cookie name", () => {
    expect(AUTH_COOKIE_NAME).toBe("vlc_partner_session");
  });

  it("exports PARTNERS configuration dictionary", () => {
    expect(PARTNERS.Patryk.name).toBe("Patryk");
    expect(PARTNERS.Patryk.pin).toBe("0070");
    expect(PARTNERS.Marlena.name).toBe("Marlena");
    expect(PARTNERS.Marlena.pin).toBe("7496");
  });

  it("signs and verifies valid Patryk cookie", async () => {
    const cookie = await signCookie("Patryk");
    expect(cookie.startsWith("Patryk.")).toBe(true);

    const verified = await verifyCookie(cookie);
    expect(verified).toBe("Patryk");
  });

  it("signs and verifies valid Marlena cookie", async () => {
    const cookie = await signCookie("Marlena");
    expect(cookie.startsWith("Marlena.")).toBe(true);

    const verified = await verifyCookie(cookie);
    expect(verified).toBe("Marlena");
  });

  it("returns null for tampered cookie signature", async () => {
    const cookie = await signCookie("Patryk");
    const tampered = cookie.slice(0, -4) + "ffff";

    const verified = await verifyCookie(tampered);
    expect(verified).toBeNull();
  });

  it("returns null for tampered partner name", async () => {
    const cookie = await signCookie("Patryk");
    const sig = cookie.split(".")[1];
    const tampered = `Marlena.${sig}`;

    const verified = await verifyCookie(tampered);
    expect(verified).toBeNull();
  });

  it("returns null for unknown partner name or invalid format", async () => {
    expect(await verifyCookie(null)).toBeNull();
    expect(await verifyCookie(undefined)).toBeNull();
    expect(await verifyCookie("")).toBeNull();
    expect(await verifyCookie("Unknown.123456")).toBeNull();
    expect(await verifyCookie("NoDotHere")).toBeNull();
  });

  describe("Constant-Time String Comparison (timingSafeStringEqual)", () => {
    it("correctly identifies matching strings", async () => {
      expect(await timingSafeStringEqual("0070", "0070")).toBe(true);
      expect(await timingSafeStringEqual("secret-token-xyz", "secret-token-xyz")).toBe(true);
      expect(await timingSafeStringEqual("", "")).toBe(true);
      expect(await timingSafeStringEqual("Valencia 2026", "Valencia 2026")).toBe(true);
    });

    it("correctly rejects non-matching strings of same length", async () => {
      expect(await timingSafeStringEqual("0070", "0071")).toBe(false);
      expect(await timingSafeStringEqual("0070", "9070")).toBe(false);
      expect(await timingSafeStringEqual("abcd", "abce")).toBe(false);
    });

    it("correctly rejects non-matching strings of different lengths without throwing RangeError", async () => {
      expect(await timingSafeStringEqual("0070", "007")).toBe(false);
      expect(await timingSafeStringEqual("0070", "00700")).toBe(false);
      expect(await timingSafeStringEqual("0070", "")).toBe(false);
      expect(await timingSafeStringEqual("", "0070")).toBe(false);
      expect(await timingSafeStringEqual("short", "much-longer-string-comparison")).toBe(false);
      expect(await timingSafeStringEqual("0070", "0".repeat(10000))).toBe(false);
    });

    it("handles non-string, null, undefined, or malformed inputs safely", async () => {
      expect(await timingSafeStringEqual(null, "0070")).toBe(false);
      expect(await timingSafeStringEqual("0070", null)).toBe(false);
      expect(await timingSafeStringEqual(undefined, undefined)).toBe(false);
      expect(await timingSafeStringEqual(1234 as unknown as string, "1234")).toBe(false);
      expect(await timingSafeStringEqual({}, {})).toBe(false);
    });

    it("handles strings with null bytes and unicode safely", async () => {
      expect(await timingSafeStringEqual("\0abc", "\0abc")).toBe(true);
      expect(await timingSafeStringEqual("\0abc", "\0xyz")).toBe(false);
      expect(await timingSafeStringEqual("València", "València")).toBe(true);
      expect(await timingSafeStringEqual("València", "Valencia")).toBe(false);
    });
  });

  describe("Partner PIN Verification (verifyPartnerPin)", () => {
    it("validates Patryk default PIN (0070)", async () => {
      expect(await verifyPartnerPin("0070", "Patryk")).toBe(true);
      expect(await verifyPartnerPin(" 0070 ", "Patryk")).toBe(true);
      expect(await verifyPartnerPin("0071", "Patryk")).toBe(false);
    });

    it("validates Marlena default PIN (7496)", async () => {
      expect(await verifyPartnerPin("7496", "Marlena")).toBe(true);
      expect(await verifyPartnerPin(" 7496", "Marlena")).toBe(true);
      expect(await verifyPartnerPin("0000", "Marlena")).toBe(false);
    });

    it("supports inverted argument order (partner, pin)", async () => {
      expect(await verifyPartnerPin("Patryk", "0070")).toBe(true);
      expect(await verifyPartnerPin("Marlena", "7496")).toBe(true);
      expect(await verifyPartnerPin("Patryk", "9999")).toBe(false);
    });

    it("rejects non-4-digit strings and non-numeric characters", async () => {
      expect(await verifyPartnerPin("007", "Patryk")).toBe(false);
      expect(await verifyPartnerPin("00700", "Patryk")).toBe(false);
      expect(await verifyPartnerPin("abcd", "Patryk")).toBe(false);
      expect(await verifyPartnerPin("007a", "Patryk")).toBe(false);
      expect(await verifyPartnerPin("", "Patryk")).toBe(false);
    });

    it("respects custom environment variable PINs", async () => {
      process.env.APP_PIN_PATRYK = "1122";
      process.env.APP_PIN_MARLENA = "3344";

      expect(await verifyPartnerPin("1122", "Patryk")).toBe(true);
      expect(await verifyPartnerPin("0070", "Patryk")).toBe(false);

      expect(await verifyPartnerPin("3344", "Marlena")).toBe(true);
      expect(await verifyPartnerPin("7496", "Marlena")).toBe(false);
    });

    it("fails closed outside tests when a partner PIN is not configured", async () => {
      vi.stubEnv("NODE_ENV", "production");
      delete process.env.APP_PIN_PATRYK;

      expect(await verifyPartnerPin("0070", "Patryk")).toBe(false);
    });

    it("keeps deterministic fallback PINs available only in tests", async () => {
      vi.stubEnv("NODE_ENV", "test");
      delete process.env.APP_PIN_PATRYK;

      expect(await verifyPartnerPin("0070", "Patryk")).toBe(true);
    });
  });

  describe("Session secret configuration", () => {
    it("does not sign cookies without a configured secret outside tests", async () => {
      vi.stubEnv("NODE_ENV", "production");
      delete process.env.SESSION_SECRET;

      await expect(signCookie("Patryk")).rejects.toThrow("SESSION_SECRET");
    });

    it("rejects cookies without a configured secret outside tests", async () => {
      vi.stubEnv("NODE_ENV", "production");
      delete process.env.SESSION_SECRET;

      await expect(verifyCookie("Patryk.invalid-signature")).resolves.toBeNull();
    });
  });
});

describe("Sliding-Window Rate Limiting Engine", () => {
  const TEST_IP = "192.168.1.100";

  beforeEach(() => {
    authRateLimiter.clearAll();
  });

  afterEach(() => {
    authRateLimiter.clearAll();
  });

  it("exports singleton and aliases correctly", () => {
    expect(authRateLimiter).toBeDefined();
    expect(rateLimiter).toBe(authRateLimiter);
  });

  it("permits initial attempts with 5 remaining", () => {
    const status = authRateLimiter.checkRateLimit(TEST_IP);
    expect(status.allowed).toBe(true);
    expect(status.remainingAttempts).toBe(5);
    expect(status.lockedOut).toBe(false);
    expect(status.retryAfterSeconds).toBe(0);
  });

  it("decrements remaining attempts on failure and locks out on 5th failure", () => {
    const baseTime = 1000000;
    for (let i = 1; i <= 4; i++) {
      const res = authRateLimiter.recordFailedAttempt(TEST_IP, baseTime + i * 1000);
      expect(res.allowed).toBe(true);
      expect(res.remainingAttempts).toBe(5 - i);
      expect(res.lockedOut).toBe(false);
    }

    // 5th failure triggers lockout
    const fifth = authRateLimiter.recordFailedAttempt(TEST_IP, baseTime + 5000);
    expect(fifth.allowed).toBe(false);
    expect(fifth.remainingAttempts).toBe(0);
    expect(fifth.lockedOut).toBe(true);
    expect(fifth.retryAfterSeconds).toBe(60);

    // Subsequent check is also locked out
    const checkStatus = authRateLimiter.checkRateLimit(TEST_IP, baseTime + 6000);
    expect(checkStatus.allowed).toBe(false);
    expect(checkStatus.remainingAttempts).toBe(0);
    expect(checkStatus.lockedOut).toBe(true);
    expect(checkStatus.retryAfterSeconds).toBe(59);
  });

  it("unlocks after base lockout duration (60s) has elapsed", () => {
    const baseTime = 1000000;
    for (let i = 1; i <= 5; i++) {
      authRateLimiter.recordFailedAttempt(TEST_IP, baseTime + i * 1000);
    }

    // 65 seconds later (> 60s base lockout)
    const afterLockoutTime = baseTime + 70000;
    const status = authRateLimiter.checkRateLimit(TEST_IP, afterLockoutTime);
    expect(status.allowed).toBe(true);
    expect(status.lockedOut).toBe(false);
    expect(status.remainingAttempts).toBe(5);
  });

  it("enforces exponential lockout backoff on repeated lockouts (60s -> 120s -> 240s -> max 900s)", () => {
    const limiter = new SlidingWindowRateLimiter();
    let time = 1000000;

    // 1st lockout: 5 failures
    for (let i = 1; i <= 5; i++) {
      limiter.recordFailedAttempt(TEST_IP, time + i * 1000);
    }
    time += 5000;
    let status = limiter.checkRateLimit(TEST_IP, time);
    expect(status.lockedOut).toBe(true);
    expect(status.retryAfterSeconds).toBe(60);

    // Advance past 1st lockout
    time += 61000;
    expect(limiter.checkRateLimit(TEST_IP, time).allowed).toBe(true);

    // 2nd lockout: 5 failures -> 120s lockout
    for (let i = 1; i <= 5; i++) {
      limiter.recordFailedAttempt(TEST_IP, time + i * 1000);
    }
    time += 5000;
    status = limiter.checkRateLimit(TEST_IP, time);
    expect(status.lockedOut).toBe(true);
    expect(status.retryAfterSeconds).toBe(120);

    // Advance past 2nd lockout
    time += 121000;
    expect(limiter.checkRateLimit(TEST_IP, time).allowed).toBe(true);

    // 3rd lockout: 5 failures -> 240s lockout
    for (let i = 1; i <= 5; i++) {
      limiter.recordFailedAttempt(TEST_IP, time + i * 1000);
    }
    time += 5000;
    status = limiter.checkRateLimit(TEST_IP, time);
    expect(status.lockedOut).toBe(true);
    expect(status.retryAfterSeconds).toBe(240);

    // Advance past 3rd lockout and trigger 4th and 5th lockouts to verify max cap 900s
    time += 241000;
    for (let i = 1; i <= 5; i++) {
      limiter.recordFailedAttempt(TEST_IP, time + i * 1000);
    }
    time += 5000;
    // 4th lockout: 480s
    expect(limiter.checkRateLimit(TEST_IP, time).retryAfterSeconds).toBe(480);

    time += 481000;
    for (let i = 1; i <= 5; i++) {
      limiter.recordFailedAttempt(TEST_IP, time + i * 1000);
    }
    time += 5000;
    // 5th lockout: capped at 900s
    expect(limiter.checkRateLimit(TEST_IP, time).retryAfterSeconds).toBe(900);
  });

  it("resets limit upon explicit reset (successful authentication)", () => {
    authRateLimiter.recordFailedAttempt(TEST_IP);
    authRateLimiter.recordFailedAttempt(TEST_IP);
    expect(authRateLimiter.checkRateLimit(TEST_IP).remainingAttempts).toBe(3);

    authRateLimiter.resetRateLimit(TEST_IP);
    expect(authRateLimiter.checkRateLimit(TEST_IP).remainingAttempts).toBe(5);
  });

  it("isolates rate limits between different client IPs", () => {
    const IP1 = "10.0.0.1";
    const IP2 = "10.0.0.2";

    authRateLimiter.recordFailedAttempt(IP1);
    authRateLimiter.recordFailedAttempt(IP1);

    expect(authRateLimiter.checkRateLimit(IP1).remainingAttempts).toBe(3);
    expect(authRateLimiter.checkRateLimit(IP2).remainingAttempts).toBe(5);
  });

  it("expires attempts outside sliding window (60s)", () => {
    const baseTime = 1000000;
    // 2 failed attempts
    authRateLimiter.recordFailedAttempt(TEST_IP, baseTime);
    authRateLimiter.recordFailedAttempt(TEST_IP, baseTime + 1000);
    expect(authRateLimiter.checkRateLimit(TEST_IP, baseTime + 2000).remainingAttempts).toBe(3);

    // 61 seconds later
    const laterTime = baseTime + 62000;
    expect(authRateLimiter.checkRateLimit(TEST_IP, laterTime).remainingAttempts).toBe(5);
  });

  it("auto-prunes expired entries from memory store", () => {
    const limiter = new SlidingWindowRateLimiter();
    const t0 = 1000000;

    limiter.recordFailedAttempt("10.0.0.1", t0);
    limiter.recordFailedAttempt("10.0.0.2", t0);
    expect(limiter.getRecordCount()).toBe(2);

    // Advance past window (60s)
    limiter.pruneExpired(t0 + 70000);
    expect(limiter.getRecordCount()).toBe(0);
  });

  it("standalone helper functions checkRateLimit, recordFailedAttempt, resetRateLimit work identically", () => {
    expect(checkRateLimit("1.2.3.4").remainingAttempts).toBe(5);
    recordFailedAttempt("1.2.3.4");
    expect(checkRateLimit("1.2.3.4").remainingAttempts).toBe(4);
    resetRateLimit("1.2.3.4");
    expect(checkRateLimit("1.2.3.4").remainingAttempts).toBe(5);
  });

  it("extracts client IP from proxy headers correctly", () => {
    const headers1 = new Headers({ "x-forwarded-for": "203.0.113.195, 70.41.3.18" });
    expect(getClientIp(headers1)).toBe("203.0.113.195");

    const headers2 = new Headers({ "x-real-ip": "198.51.100.4" });
    expect(getClientIp(headers2)).toBe("198.51.100.4");

    const headers3 = new Headers({ "cf-connecting-ip": "192.0.2.1" });
    expect(getClientIp(headers3)).toBe("192.0.2.1");

    const headersEmpty = new Headers({});
    expect(getClientIp(headersEmpty)).toBe("127.0.0.1");

    expect(getClientIp(undefined)).toBe("127.0.0.1");
  });
});
