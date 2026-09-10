import { test, expect } from "@playwright/test";
import { AUTH_COOKIE_NAME } from "./helpers/auth";

test.describe("Authentication & Session Lifecycle (E2E)", () => {
  test("should authenticate Patryk via keypad PIN 0070 and set session cookie", async ({ page, context }) => {
    await page.goto("/login");

    const patrykBtn = page.getByRole("button", { name: "Patryk" }).first();
    await expect(patrykBtn).toBeVisible();
    await patrykBtn.click();

    // Keypad PIN 0070
    await page.getByRole("button", { name: "0", exact: true }).click();
    await page.getByRole("button", { name: "0", exact: true }).click();
    await page.getByRole("button", { name: "7", exact: true }).click();
    await page.getByRole("button", { name: "0", exact: true }).click();

    const unlockBtn = page.getByRole("button", { name: /Unlock Relocation Hub/i });
    await expect(unlockBtn).toBeEnabled();
    await unlockBtn.click();

    // Assert redirection to home
    await expect(page).toHaveURL("http://localhost:3000/");
    await expect(page.locator("header")).toBeVisible();

    // Assert session cookie is set
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === AUTH_COOKIE_NAME);
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.value).toContain("Patryk");
  });

  test("should authenticate Marlena via keypad PIN 7496 and set session cookie", async ({ page, context }) => {
    await page.goto("/login");

    const marlenaBtn = page.getByRole("button", { name: "Marlena" }).first();
    await expect(marlenaBtn).toBeVisible();
    await marlenaBtn.click();

    // Keypad PIN 7496
    await page.getByRole("button", { name: "7", exact: true }).click();
    await page.getByRole("button", { name: "4", exact: true }).click();
    await page.getByRole("button", { name: "9", exact: true }).click();
    await page.getByRole("button", { name: "6", exact: true }).click();

    const unlockBtn = page.getByRole("button", { name: /Unlock Relocation Hub/i });
    await expect(unlockBtn).toBeEnabled();
    await unlockBtn.click();

    // Assert redirection to home
    await expect(page).toHaveURL("http://localhost:3000/");
    await expect(page.locator("header")).toBeVisible();

    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === AUTH_COOKIE_NAME);
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.value).toContain("Marlena");
  });

  test("should display error message on invalid PIN and support keypad clear/delete", async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": "10.0.1.1" });
    await page.goto("/login");

    const patrykBtn = page.getByRole("button", { name: "Patryk" }).first();
    await patrykBtn.click();

    // Enter digits: 1, 2, 3, 4
    await page.getByRole("button", { name: "1", exact: true }).click();
    await page.getByRole("button", { name: "2", exact: true }).click();
    await page.getByRole("button", { name: "3", exact: true }).click();
    await page.getByRole("button", { name: "4", exact: true }).click();

    // Test DEL button
    const delBtn = page.locator("button[aria-label='DEL'], button:has(svg.lucide-delete)");
    await delBtn.click();
    // Enter 5
    await page.getByRole("button", { name: "5", exact: true }).click();

    const unlockBtn = page.getByRole("button", { name: /Unlock Relocation Hub/i });
    await unlockBtn.click();

    // Assert error message shown
    const errorMsg = page.locator("p.text-rose-700");
    await expect(errorMsg).toBeVisible();
    await expect(errorMsg).toContainText(/Incorrect PIN|Niepoprawny/i);

    // Test C (Clear) button
    await page.getByRole("button", { name: "C", exact: true }).click();
    await expect(unlockBtn).toBeDisabled();
  });

  test("should trigger temporary rate limit lockout after multiple invalid attempts", async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": "10.0.2.2" });
    await page.goto("/login");

    const patrykBtn = page.getByRole("button", { name: "Patryk" }).first();
    await patrykBtn.click();

    // Exhaust attempts on this dedicated IP
    for (let i = 0; i < 5; i++) {
      await page.getByRole("button", { name: "C", exact: true }).click();
      await page.getByRole("button", { name: "8", exact: true }).click();
      await page.getByRole("button", { name: "8", exact: true }).click();
      await page.getByRole("button", { name: "8", exact: true }).click();
      await page.getByRole("button", { name: "8", exact: true }).click();

      const unlockBtn = page.getByRole("button", { name: /Unlock Relocation Hub/i });
      await unlockBtn.click();
      await page.waitForTimeout(150);
    }

    const errorMsg = page.locator("p.text-rose-700");
    await expect(errorMsg).toBeVisible();
    await expect(errorMsg).toContainText(/locked out|zablokowane/i);
  });

  test("should support partner context filtering in Header HUD after login", async ({ page }) => {
    await page.goto("/login");

    const patrykBtn = page.getByRole("button", { name: "Patryk" }).first();
    await patrykBtn.click();
    for (const d of "0070") {
      await page.getByRole("button", { name: d, exact: true }).click();
    }
    await page.getByRole("button", { name: /Unlock Relocation Hub/i }).click();
    await expect(page).toHaveURL("http://localhost:3000/");

    const partnerGroup = page.getByRole("group", { name: /Filter by partner/i });
    await expect(partnerGroup).toBeVisible();

    const allBtn = partnerGroup.getByRole("button", { name: /Cała Rodzina|Whole Family|Wszyscy|All/i });
    const patrykFilterBtn = partnerGroup.getByRole("button", { name: /Patryk/i });
    const marlenaFilterBtn = partnerGroup.getByRole("button", { name: /Marlena/i });
    const bothFilterBtn = partnerGroup.getByRole("button", { name: /Razem|Both/i });

    await patrykFilterBtn.click();
    await expect(patrykFilterBtn).toHaveAttribute("aria-pressed", "true");

    await marlenaFilterBtn.click();
    await expect(marlenaFilterBtn).toHaveAttribute("aria-pressed", "true");

    await bothFilterBtn.click();
    await expect(bothFilterBtn).toHaveAttribute("aria-pressed", "true");

    await allBtn.click();
    await expect(allBtn).toHaveAttribute("aria-pressed", "true");
  });
});
