export type Partner = "Patryk" | "Marlena";

export const AUTH_COOKIE_NAME = "vlc_partner_session";

const DEV_FALLBACK_SECRET = "vlc_housing_default_session_secret_2026";

async function getHmacKey(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET || DEV_FALLBACK_SECRET;
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Signs a partner identifier using Web Crypto HMAC SHA-256.
 * Returns formatted string: `${partner}.${signatureHex}`
 */
export async function signCookie(partner: Partner): Promise<string> {
  const key = await getHmacKey();
  const data = new TextEncoder().encode(partner);
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, data);
  const sigHex = Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${partner}.${sigHex}`;
}

/**
 * Verifies a signed session cookie value.
 * Returns Partner name on success, null if invalid or tampered.
 */
export async function verifyCookie(cookieValue?: string | null): Promise<Partner | null> {
  if (!cookieValue) return null;

  const dotIndex = cookieValue.indexOf(".");
  if (dotIndex === -1) return null;

  const partner = cookieValue.slice(0, dotIndex);
  if (partner !== "Patryk" && partner !== "Marlena") return null;

  const expectedCookie = await signCookie(partner as Partner);
  if (expectedCookie !== cookieValue) return null;

  return partner as Partner;
}
