import { test, expect } from "@playwright/test";
import { createClient } from "@libsql/client";
import path from "node:path";
import { loginViaKeypad } from "./helpers/auth";

const database = createClient({
  url: `file:${path.join(process.cwd(), ".e2e/properties.db")}`,
});
test.beforeAll(async () => {
  await database.execute(
    "UPDATE relocation_profile SET vehicle_height_with_box_m = 2",
  );
});
test.afterAll(async () => {
  await database.execute(
    "UPDATE trip_overnight_stays SET status = 'cancelled' WHERE booking_ref = 'STAY-416D'",
  );
  await database.execute(
    "UPDATE relocation_profile SET vehicle_height_with_box_m = NULL",
  );
  database.close();
});

test("warns about a low garage, persists a locked night for both partners, and cancels it", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  const night = page.getByTestId("overnight-1");
  await expect(night.getByText(/Tentative stop · not booked/)).toBeVisible();
  await expect(night.getByLabel("Price per night (€)")).toHaveValue("100");
  await night.getByLabel("Hotel name").fill("Journey hotel");
  await night.getByLabel("Address", { exact: true }).fill("1 Journey Street");
  await night.getByLabel("Booking reference").fill("STAY-416D");
  await night.getByLabel("Parking fee (€)").fill("12");
  await night.getByLabel("Garage height limit (m)").fill("2.04");
  await expect(night.getByText(/The garage is too low/)).toBeVisible();
  await expect(
    night.getByRole("button", { name: "Save as booked", exact: true }),
  ).toBeDisabled();
  await night.getByLabel("Garage height limit (m)").fill("2.05");
  await expect(night.getByText(/at least 5 cm higher than the measured car/)).toBeVisible();
  await night.getByRole("button", { name: "Save as booked", exact: true }).click();
  await expect(night.getByText("Booked stay", { exact: true })).toBeVisible();
  await page.reload();
  await expect(night.getByText("Journey hotel", { exact: true })).toBeVisible();
  await night.getByRole("button", { name: "Hotel check-in card (QR)" }).click();
  const dialog = page.getByRole("dialog", {
    name: "Hotel check-in card",
  });
  await expect(dialog.getByText("STAY-416D", { exact: true })).toBeVisible();
  await expect(
    dialog.locator('svg[viewBox="0 0 160 160"] path'),
  ).toHaveAttribute("d", /M/);
  await expect(dialog).not.toContainText(/Dog|Pet|Baron/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    night.getByRole("link", { name: "Open in Google Maps", exact: true }),
  ).toHaveAttribute(
    "href",
    "https://www.google.com/maps/search/?api=1&query=1%20Journey%20Street",
  );
  const partnerContext = await browser.newContext();
  const partner = await partnerContext.newPage();
  await loginViaKeypad(partner, "Marlena");
  await partner.goto("/?tab=road-trip");
  await expect(
    partner
      .getByTestId("overnight-1")
      .getByText("Journey hotel", { exact: true }),
  ).toBeVisible();
  await partnerContext.close();
  await night.getByRole("button", { name: "Remove booking from the app" }).click();
  await expect(night.getByText(/Tentative stop · not booked/)).toBeVisible();
  await page.reload();
  await expect(night.getByText(/Tentative stop · not booked/)).toBeVisible();
  await expect(
    night.getByRole("button", { name: "Hotel check-in card (QR)" }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});
