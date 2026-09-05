import { describe, it, expect } from "vitest";
import { isWhitelisted, applySecurityHeaders } from "@/middleware";
import { NextResponse } from "next/server";

describe("Middleware Whitelist & Security Headers", () => {
  it("whitelists public routes including /sw.js and manifest.json", () => {
    expect(isWhitelisted("/login")).toBe(true);
    expect(isWhitelisted("/manifest.json")).toBe(true);
    expect(isWhitelisted("/sw.js")).toBe(true);
    expect(isWhitelisted("/icons/icon-192x192.png")).toBe(true);
    expect(isWhitelisted("/api/export/calendar")).toBe(true);
    expect(isWhitelisted("/api/export/calendar?token=xyz")).toBe(true);
  });

  it("does not whitelist protected workspace routes", () => {
    expect(isWhitelisted("/")).toBe(false);
    expect(isWhitelisted("/transit")).toBe(false);
    expect(isWhitelisted("/landing")).toBe(false);
    expect(isWhitelisted("/api/diagnostics/health")).toBe(false);
  });

  it("applies enterprise security headers to responses", () => {
    const res = NextResponse.next();
    applySecurityHeaders(res);

    expect(res.headers.get("Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload"
    );
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(res.headers.get("Permissions-Policy")).toContain(
      "geolocation=(self)"
    );
  });
});
