import { test, expect, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.use({ serviceWorkers: "block" });

const VET_CHECK = "Kontrola u weterynarza 24–48 h przed lotem";
/** The seeded flight; papers.spec.ts reads dates counted from it. */
const SEEDED_FLIGHT_ON = "2026-12-30";

async function saveFlight(page: Page, flightOn: string) {
  const flight = page.getByRole("region", { name: "Flight with the cat" });
  await flight.getByLabel("Flight date").fill(flightOn);
  await flight.getByRole("button", { name: "Save flight date", exact: true }).click();
  await expect(flight.getByLabel("Flight date")).toHaveValue(flightOn);
}

test("Marlena moves the cat flight and sees the rabies status and the vet check date follow it", async ({ page }) => {
  const name = `Kot ${test.info().retry}`;
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.clock.install({ time: new Date("2026-11-25T10:00:00+01:00") });
  await page.goto("/login");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await loginViaKeypad(page, "Marlena");
  await page.goto("/?tab=pets");
  const main = page.locator("main");
  const vetCheck = main.locator("div").filter({ has: page.getByText(VET_CHECK, { exact: true }) }).last();

  await saveFlight(page, SEEDED_FLIGHT_ON);
  await expect(vetCheck.getByText("Target date: Mon 28 Dec", { exact: true })).toBeVisible();

  await main.getByRole("button", { name: "Add a pet", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Add a pet" });
  await sheet.getByLabel("Name (required)").fill(name);
  await sheet.getByLabel("Microchip number").fill("616093900000001");
  await sheet.getByLabel("Microchip date").fill("2026-10-01");
  await sheet.getByLabel("Rabies vaccine date").fill("2026-12-10");
  await sheet.getByLabel("Rabies vaccine valid until").fill("2027-12-10");
  await sheet.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(sheet).toBeHidden();
  const cat = main.getByRole("listitem").filter({ has: page.getByRole("button", { name: `Pet details: ${name}`, exact: true }) });
  await expect(cat).toContainText("Rabies vaccine: Valid only from Thu 31 Dec (21 days after the first vaccine)");

  try {
    await saveFlight(page, "2027-01-04");

    await expect(cat).toContainText("Rabies vaccine: Valid for the flight");
    await expect(vetCheck.getByText("Target date: Sat 2 Jan", { exact: true })).toBeVisible();
    await cat.getByRole("button", { name: `Pet travel papers (A4): ${name}`, exact: true }).click();
    const pass = page.getByRole("dialog", { name: "Pet travel papers for the EU", exact: true });
    await expect(pass.getByText("VALID FOR TRAVEL", { exact: true })).toBeVisible();
    await expect(pass.getByText("616093900000001").first()).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await page.goto("/?tab=pets");
    await saveFlight(page, SEEDED_FLIGHT_ON);
    await expect(vetCheck.getByText("Target date: Mon 28 Dec", { exact: true })).toBeVisible();
  }
});
