export type Partner = "Patryk" | "Marlena";

export const AUTH_COOKIE_NAME = "vlc_partner_session";

const TEST_FALLBACK_SECRET = "vlc_housing_default_session_secret_2026";
const TEST_FALLBACK_PINS: Record<Partner, string> = {
  Patryk: "0070",
  Marlena: "7496",
};

export interface PartnerConfig {
  name: string;
  pin: string;
}

function getConfiguredValue(name: string): string | undefined {
  const value = process.env[name];
  return value && value !== "undefined" ? value : undefined;
}

function getPartnerPin(partner: Partner): string | undefined {
  const configuredPin = getConfiguredValue(`APP_PIN_${partner.toUpperCase()}`);
  return configuredPin ?? (process.env.NODE_ENV === "test" ? TEST_FALLBACK_PINS[partner] : undefined);
}

export const PARTNERS: Record<Partner, PartnerConfig> = {
  get Patryk() {
    return {
      name: "Patryk",
      pin: getPartnerPin("Patryk") ?? "",
    };
  },
  get Marlena() {
    return {
      name: "Marlena",
      pin: getPartnerPin("Marlena") ?? "",
    };
  },
};

/**
 * Constant-time string comparison using Web Crypto API (crypto.subtle) SHA-256 digest normalization.
 * Hashes both strings into 32-byte buffers, compares in constant-time via byte XOR accumulation,
 * and combines with a.length === b.length to eliminate timing side-channels and buffer length mismatch errors.
 * Compatible with Next.js Edge Runtime, Node.js, and browser environments.
 */
export async function timingSafeStringEqual(a: unknown, b: unknown): Promise<boolean> {
  if (typeof a !== "string" || typeof b !== "string") {
    return false;
  }
  const lengthMatch = a.length === b.length;

  const enc = new TextEncoder();
  const hashA = await globalThis.crypto.subtle.digest("SHA-256", enc.encode(a));
  const hashB = await globalThis.crypto.subtle.digest("SHA-256", enc.encode(b));
  const bufA = new Uint8Array(hashA);
  const bufB = new Uint8Array(hashB);

  let mismatch = 0;
  for (let i = 0; i < bufA.length; i++) {
    mismatch |= bufA[i] ^ bufB[i];
  }
  return mismatch === 0 && lengthMatch;
}

/**
 * Verifies a 4-digit partner PIN in constant time against PARTNERS[partner].pin.
 * Supports both verifyPartnerPin(pin, partner) and verifyPartnerPin(partner, pin).
 */
export async function verifyPartnerPin(inputPin: string, partner: Partner): Promise<boolean>;
export async function verifyPartnerPin(partner: Partner, inputPin: string): Promise<boolean>;
export async function verifyPartnerPin(arg1: string, arg2: string): Promise<boolean> {
  let pin: string;
  let partner: Partner;
  if (arg1 === "Patryk" || arg1 === "Marlena") {
    partner = arg1;
    pin = arg2;
  } else {
    pin = arg1;
    partner = arg2 as Partner;
  }

  if (typeof pin !== "string" || !/^\d{4}$/.test(pin.trim())) {
    return false;
  }

  const partnerConfig = PARTNERS[partner];
  if (!partnerConfig) {
    return false;
  }

  return timingSafeStringEqual(pin.trim(), partnerConfig.pin);
}

async function getHmacKey(): Promise<CryptoKey> {
  const secret = getConfiguredValue("SESSION_SECRET");
  if (!secret && process.env.NODE_ENV !== "test") {
    throw new Error("SESSION_SECRET must be configured outside tests.");
  }
  const enc = new TextEncoder();
  return globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret ?? TEST_FALLBACK_SECRET),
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
  const signatureBuffer = await globalThis.crypto.subtle.sign("HMAC", key, data);
  const sigHex = Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${partner}.${sigHex}`;
}

/**
 * Verifies a signed session cookie value in constant time.
 * Returns Partner name on success, null if invalid or tampered.
 */
export async function verifyCookie(cookieValue?: string | null): Promise<Partner | null> {
  if (!cookieValue) return null;

  const dotIndex = cookieValue.indexOf(".");
  if (dotIndex === -1) return null;

  const partner = cookieValue.slice(0, dotIndex);
  if (partner !== "Patryk" && partner !== "Marlena") return null;

  let expectedCookie: string;
  try {
    expectedCookie = await signCookie(partner as Partner);
  } catch {
    return null;
  }
  const isValid = await timingSafeStringEqual(expectedCookie, cookieValue);
  if (!isValid) return null;

  return partner as Partner;
}
