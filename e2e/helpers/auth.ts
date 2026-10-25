import { Page, BrowserContext, expect } from "@playwright/test";
import crypto from "crypto";

const DEV_FALLBACK_SECRET = "vlc_housing_default_session_secret_2026";
const HYDRATION_RETRY_TIMEOUT_MS = 1000;
const MAX_KEYPAD_CLICK_ATTEMPTS = 2;
export const AUTH_COOKIE_NAME = "vlc_partner_session";

export function generateSignedSessionCookie(partner: "Patryk" | "Marlena"): string {
  const secret = process.env.SESSION_SECRET || DEV_FALLBACK_SECRET;
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(partner);
  const signatureHex = hmac.digest("hex");
  return `${partner}.${signatureHex}`;
}

export async function authenticateContext(
  context: BrowserContext,
  partner: "Patryk" | "Marlena" = "Patryk"
): Promise<void> {
  const cookieValue = generateSignedSessionCookie(partner);
  await context.addCookies([
    {
      name: AUTH_COOKIE_NAME,
      value: cookieValue,
      url: `http://localhost:${process.env.E2E_PORT ?? 3000}`,
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    },
  ]);
}

export async function loginViaKeypad(
  page: Page,
  partner: "Patryk" | "Marlena" = "Patryk",
  pin: string = partner === "Patryk" ? "0070" : "7496"
): Promise<void> {
  await page.goto("/login");
  await page.waitForLoadState("domcontentloaded");

  if (partner === "Marlena") {
    await page.getByRole("button", { name: partner }).first().click();
    await expect(page.locator('input[name="partner"]')).toHaveValue(partner);
  }

  for (let index = 0; index < pin.length; index += 1) {
    const digit = pin[index];
    const digitBtn = page.getByRole("button", { name: digit, exact: true });
    const pinInput = page.locator('input[name="pin"]');
    const expectedPin = pin.slice(0, index + 1);

    for (let attempt = 0; attempt < MAX_KEYPAD_CLICK_ATTEMPTS; attempt += 1) {
      await digitBtn.click();
      try {
        await expect(pinInput).toHaveValue(expectedPin, { timeout: HYDRATION_RETRY_TIMEOUT_MS });
        break;
      } catch {
        if (attempt === MAX_KEYPAD_CLICK_ATTEMPTS - 1) throw new Error("Login keypad did not accept input.");
      }
    }
  }

  const unlockBtn = page.getByRole("button", { name: /Unlock Relocation Hub|Odblokuj/i });
  await expect(unlockBtn).toBeEnabled({ timeout: 5000 });
  await unlockBtn.click();
  await page.waitForURL("**/", { timeout: 15000 });
}
