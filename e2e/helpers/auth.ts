import { Page, BrowserContext, expect } from "@playwright/test";
import crypto from "crypto";

const DEV_FALLBACK_SECRET = "vlc_housing_default_session_secret_2026";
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
      url: "http://localhost:3000",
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

  const partnerBtn = page.getByRole("button", { name: partner }).first();
  await partnerBtn.click();

  for (let index = 0; index < pin.length; index += 1) {
    const digit = pin[index];
    const digitBtn = page.getByRole("button", { name: digit, exact: true });
    await digitBtn.click();
    await expect(page.locator('input[name="pin"]')).toHaveValue(pin.slice(0, index + 1));
  }

  const unlockBtn = page.getByRole("button", { name: /Unlock Relocation Hub|Odblokuj/i });
  await expect(unlockBtn).toBeEnabled({ timeout: 5000 });
  await unlockBtn.click();
  await page.waitForURL("**/", { timeout: 15000 });
}
