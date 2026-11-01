import { expect, test } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace } from "./helpers/navigation";

const SEEDED_PROPERTY = "Sunny Renovated Penthouse in Benimaclet";
const VIEWING_DATE = "2026-12-20";
const VIEWING_DATE_EN = "Sun 20 Dec";

test.describe("Viewing and receipt mutation boundaries", () => {
  test("synchronizes a seeded property viewing to the timeline", async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "housing");

    const property = page.locator("article, tr, div.group").filter({ hasText: SEEDED_PROPERTY }).first();
    await property.getByRole("button", { name: "Schedule Viewing" }).click();
    await page.locator("input[type=date]").fill(VIEWING_DATE);
    await page.getByRole("button", { name: "Virtual Video Walkthrough" }).click();
    await page.getByRole("button", { name: "Schedule Viewing", exact: true }).last().click();
    await expect(page.getByText(`Viewing scheduled for \"${SEEDED_PROPERTY}\" on ${VIEWING_DATE}`)).toBeVisible();

    await switchWorkspace(page, "timeline");
    const timelineRow = page.locator("tr").filter({ hasText: `[Virtual Video Walkthrough] ${SEEDED_PROPERTY}` });
    await expect(timelineRow).toBeVisible();
    await expect(timelineRow.getByText(VIEWING_DATE_EN, { exact: true })).toBeVisible();
  });

  test("reconciles seeded Route A receipts into the runway once", async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "road-trip");

    const syncButton = page.getByRole("button", { name: "Copy to moving expenses" });
    await syncButton.click();
    await expect(page.getByText("Copied to moving expenses under Fuel and tolls.")).toBeVisible();
    await syncButton.click();
    await expect(page.getByText("Copied to moving expenses under Fuel and tolls.")).toBeVisible();
  });
});
