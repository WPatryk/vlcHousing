import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { signCookie, verifyCookie, AUTH_COOKIE_NAME } from "./auth";

describe("Auth Utilities (HMAC Cookie)", () => {
  const originalSecret = process.env.SESSION_SECRET;

  beforeEach(() => {
    process.env.SESSION_SECRET = "test_super_secret_session_key_123456";
  });

  afterEach(() => {
    process.env.SESSION_SECRET = originalSecret;
  });

  it("exports correct cookie name", () => {
    expect(AUTH_COOKIE_NAME).toBe("vlc_partner_session");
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
});
