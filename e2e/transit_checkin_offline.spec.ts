import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";

test.describe("Offline check-in on mobile", () => {
  test.beforeEach(resetTripState);
  test.afterAll(resetTripState);

  test("queues a tap while offline and syncs it when the connection returns", async ({ page, context }) => {
    await loginViaKeypad(page, "Patryk");
    await page.goto("/?tab=road-trip");
    await expect(page.getByTestId("trip-header")).toBeVisible();

    await context.setOffline(true);
    await page.getByRole("button", { name: "We're at Sieradz" }).tap();
    await expect(page.getByText("1 check-ins waiting to sync")).toBeVisible();
    await expect(page.getByTestId("trip-km-progress")).toContainText("225 /");

    await context.setOffline(false);
    await expect(page.getByText("0 check-ins waiting to sync")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("trip-km-progress")).toContainText("225 /");
  });
});
