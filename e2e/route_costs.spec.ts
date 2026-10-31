import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace } from "./helpers/navigation";
import { resetTripState } from "./helpers/trip_state";

test.beforeEach(resetTripState);

test("a EUR 100 receipt reduces the computed route budget and survives reload", async ({ page }) => {
  await loginViaKeypad(page, "Patryk");
  await switchWorkspace(page, "road-trip");
  await expect(page.getByTestId("route-budget")).toHaveText("€862.46");
  await expect(page.getByTestId("remaining-budget")).toContainText("€862.46");
  await page.getByRole("button", { name: /^Tolls/ }).click();
  await page.getByPlaceholder("Motorway section (e.g. A36 Mulhouse)").fill("Route cost E2E receipt");
  await page.getByPlaceholder("Amount (€)").fill("100");
  await Promise.all([
    page.waitForResponse(response => response.request().method() === "POST" && response.status() === 200),
    page.getByRole("button", { name: "Add toll" }).click(),
  ]);
  await page.getByRole("button", { name: "Summary", exact: true }).click();
  await expect(page.getByTestId("remaining-budget")).toContainText("€762.46");
  await page.reload();
  await expect(page.getByTestId("remaining-budget")).toContainText("€762.46");
  await expect(page.getByTestId("active-route-km")).toContainText("2,767 km");
  await expect(page.locator("body")).not.toContainText("662.33");
  await expect(page.locator("body")).not.toContainText("2,650");
  await page.getByRole("button", { name: /^Tolls/ }).click();
  await page.getByText("Route cost E2E receipt", { exact: true }).locator("xpath=ancestor::div[contains(@class, 'p-3.5')]").getByTitle("Remove this toll").click();
});
