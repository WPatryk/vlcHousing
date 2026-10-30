import { expect, test } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";

test.beforeEach(resetTripState);

test.describe("Mobile offline relocation journey", () => {
  test("uses the mobile drawer, then serves the registered-worker shell offline", async ({ page, context }) => {
    await loginViaKeypad(page, "Patryk");

    const drawerButton = page.getByRole("button", { name: "Open more workspaces" });
    await expect(drawerButton).toBeVisible();
    expect((await drawerButton.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await drawerButton.tap();

    const roadTripButton = page.getByRole("button", { name: /Road Trip|Route A Transit|Trasa Samochodowa A/i });
    await expect(roadTripButton).toBeVisible();
    await roadTripButton.tap();
    await expect(page.getByText(/2,767 km|2767 km/i).first()).toBeVisible();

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
