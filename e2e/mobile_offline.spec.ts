import { expect, test } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.describe("Mobile offline household journey", () => {
  test("uses the mobile drawer, then serves the registered-worker shell offline", async ({ page, context }) => {
    await loginViaKeypad(page, "Patryk");

    const drawerButton = page.getByRole("button", { name: "Open all sections" });
    await expect(drawerButton).toBeVisible();
    expect((await drawerButton.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await drawerButton.tap();

    const papersButton = page.getByRole("button", { name: /^(Life in Valencia|Życie w Walencji)/i }).last();
    await expect(papersButton).toBeVisible();
    await papersButton.tap();
    await expect(page.getByRole("heading", { name: /Taxes in Spain or Poland|Podatki w Hiszpanii czy w Polsce/i })).toBeVisible();

    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise<void>((resolve) => navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true }));
      }
    });

    await page.reload();
    await expect(page.locator("header")).toBeVisible();
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator("header")).toBeVisible();
    await context.setOffline(false);
  });
});
