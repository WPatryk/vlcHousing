import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { readCheckinRoutes, resetTripState } from "./helpers/trip_state";

test.describe("Offline check-in on mobile", () => {
  test.beforeEach(resetTripState);
  test.afterAll(resetTripState);

  test("queues a tap while offline and syncs it when the connection returns", async ({ page, context }) => {
    await loginViaKeypad(page, "Patryk");
    await page.goto("/?tab=road-trip");
    await expect(page.getByTestId("trip-header")).toBeVisible();

    await context.setOffline(true);
    await page.getByRole("button", { name: "We're at Sieradz" }).tap();
    await expect(page.getByText("Position updates waiting to send: 1")).toBeVisible();
    await expect(page.getByTestId("trip-km-progress")).toContainText("225 /");

    await context.setOffline(false);
    await expect(page.getByText("Position updates waiting to send: 0")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("trip-km-progress")).toContainText("225 /");
  });

  test("keeps a confirmed town through an offline reload and then syncs it", async ({ page, context }) => {
    await loginViaKeypad(page, "Marlena");
    await page.goto("/?tab=road-trip");
    await expect(page.getByRole("button", { name: "We're at Sieradz" })).toBeEnabled();
    await context.setOffline(true);
    await page.getByRole("searchbox").fill("Dres");
    await page.getByRole("combobox", { name: "Select the town we're in" }).selectOption("de-dresden");
    await expect(page.getByTestId("trip-km-progress")).toHaveText(/^0 \//);
    await page.getByRole("button", { name: "We're here", exact: true }).tap();
    await expect(page.getByText("Position updates waiting to send: 1")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("trip-km-progress")).toHaveText("647 / 2,767 km");
    await context.setOffline(false);
    await expect(page.getByText("Position updates waiting to send: 0")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("trip-km-progress")).toHaveText("647 / 2,767 km");
  });

  test("keeps the tap-time route when another partner switches route before the queue syncs", async ({ page, browser, context }) => {
    await loginViaKeypad(page, "Patryk");
    await page.goto("/?tab=road-trip");
    await expect(page.getByTestId("trip-header")).toBeVisible();
    await context.setOffline(true);
    await page.getByRole("button", { name: "We're at Sieradz" }).tap();
    await expect(page.getByText("Position updates waiting to send: 1")).toBeVisible();

    const partnerContext = await browser.newContext();
    const partner = await partnerContext.newPage();
    await loginViaKeypad(partner, "Marlena");
    await partner.goto("/?tab=road-trip");
    await partner.getByRole("article", { name: "R2", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(partner.getByTestId("route-name")).toContainText("R2");

    await context.setOffline(false);
    await expect(page.getByText("Position updates waiting to send: 0")).toBeVisible();
    expect(await readCheckinRoutes()).toEqual(["R1"]);
    await page.reload();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(/^0 \//);

    await partner.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(partner.getByTestId("route-name")).toContainText("R1 ·");
    await partnerContext.close();
  });
});
