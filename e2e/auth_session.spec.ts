import { test, expect } from "@playwright/test";
import { AUTH_COOKIE_NAME, loginViaKeypad } from "./helpers/auth";

test.describe("Authentication & Session Lifecycle (E2E)", () => {
  test("redirects an unauthenticated visitor from the protected home route", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("button", { name: "Patryk" }).first()).toBeVisible();
  });

  test("allows a valid partner session to open the protected home route", async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await page.goto("/");

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1, name: /^(Today|Dziś)$/ })).toBeVisible();
  });

  test("should authenticate Patryk via keypad PIN 0070 and set session cookie", async ({ page, context }) => {
    await loginViaKeypad(page, "Patryk");

    // Assert redirection to home
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("navigation", { name: /^(Sections|Sekcje)$/ })).toBeVisible();

    // Assert session cookie is set
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === AUTH_COOKIE_NAME);
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.value).toContain("Patryk");
  });

  test("should authenticate Marlena via keypad PIN 7496 and set session cookie", async ({ page, context }) => {
    await loginViaKeypad(page, "Marlena");

    // Assert redirection to home
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("navigation", { name: /^(Sections|Sekcje)$/ })).toBeVisible();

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

    const unlockBtn = page.getByRole("button", { name: /Sign in/i });
    await unlockBtn.click();

    // Assert error message shown
    const errorMsg = page.locator("p[role=alert]");
    await expect(errorMsg).toBeVisible();
    await expect(errorMsg).toContainText(/Incorrect PIN|Niepoprawny/i);

    // Test C (Clear) button
    await page.getByRole("button", { name: "Clear PIN", exact: true }).click();
    await expect(unlockBtn).toBeDisabled();
  });

  test("should trigger temporary rate limit lockout after multiple invalid attempts", async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": "10.0.2.2" });
    await page.goto("/login");

    const patrykBtn = page.getByRole("button", { name: "Patryk" }).first();
    await patrykBtn.click();

    // Exhaust attempts on this dedicated IP
    for (let i = 0; i < 5; i++) {
      await page.getByRole("button", { name: "Clear PIN", exact: true }).click();
      await page.getByRole("button", { name: "8", exact: true }).click();
      await page.getByRole("button", { name: "8", exact: true }).click();
      await page.getByRole("button", { name: "8", exact: true }).click();
      await page.getByRole("button", { name: "8", exact: true }).click();

      const unlockBtn = page.getByRole("button", { name: /Sign in/i });
      await unlockBtn.click();
    }

    const errorMsg = page.locator("p[role=alert]");
    await expect(errorMsg).toBeVisible();
    await expect(errorMsg).toContainText(/Too many attempts|Za dużo prób/i);
  });

  test("should support partner context filtering on the tasks screen after login", async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await expect(page).toHaveURL("/");
    await page.goto("/?tab=tasks");

    const partnerGroup = page.getByRole("group", { name: /Show items for/i });
    await expect(partnerGroup).toBeVisible();

    const allBtn = partnerGroup.getByRole("button", { name: /Everyone|Wszyscy/i });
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
