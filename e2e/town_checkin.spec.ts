import { expect, test } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";

test.describe("Known-town check-ins", () => {
  test.beforeEach(resetTripState);
  test.afterAll(resetTripState);

  test("confirms a keyboard-selected town, replans from it and shares it with both partners", async ({ page, browser }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await loginViaKeypad(page, "Patryk");
    await page.clock.setFixedTime(new Date("2026-11-03T14:00:00+01:00"));
    await page.goto("/?tab=road-trip");
    const progress = page.getByTestId("trip-km-progress");
    await expect(progress).toHaveText("0 / 2,767 km");
    await page.getByRole("searchbox", { name: "Find a town on this route" }).fill("Dres");
    const select = page.getByRole("combobox", { name: "Select the town we're in" });
    await select.focus();
    await select.press("ArrowDown");
    await select.press("Enter");
    await expect(select).toHaveValue("de-dresden");
    await expect(progress).toHaveText("0 / 2,767 km");
    await expect(page.getByText(/About 647 km from departure/)).toBeVisible();
    await page.getByRole("button", { name: "We're here", exact: true }).click();
    await expect(page.getByText("Position updates waiting to send: 0")).toBeVisible();
    await expect(progress).toHaveText("647 / 2,767 km");
    await expect(page.getByTestId("plan-day-1")).toContainText("km 647");
    await page.reload();
    await expect(progress).toHaveText("647 / 2,767 km");

    const partnerContext = await browser.newContext();
    try {
      const partner = await partnerContext.newPage();
      partner.on("pageerror", error => errors.push(error.message));
      partner.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      await loginViaKeypad(partner, "Marlena");
      await partner.clock.setFixedTime(new Date("2026-11-03T17:00:00+01:00"));
      await partner.goto("/?tab=road-trip");
      await expect(partner.getByTestId("trip-km-progress")).toHaveText("647 / 2,767 km");
      await partner.getByRole("searchbox").fill("Nurem");
      await partner.getByRole("combobox", { name: "Select the town we're in" }).selectOption("de-nuernberg");
      await partner.getByRole("button", { name: "We're here", exact: true }).click();
      await expect(partner.getByText("Position updates waiting to send: 0")).toBeVisible();
      await expect(partner.getByTestId("trip-km-progress")).toHaveText("991 / 2,767 km");
      await page.reload();
      await expect(progress).toHaveText("991 / 2,767 km");
    } finally { await partnerContext.close(); }
    expect(errors).toEqual([]);
  });

  test("clears a draft location on route change and never records unmatched text", async ({ page }) => {
    await loginViaKeypad(page);
    await page.goto("/?tab=road-trip");
    const search = page.getByRole("searchbox", { name: "Find a town on this route" });
    const select = page.getByRole("combobox", { name: "Select the town we're in" });
    await search.fill("Atlantis");
    await expect(page.getByText(/No listed town matches/)).toBeVisible();
    await expect(page.getByRole("button", { name: "We're here", exact: true })).toBeDisabled();
    await search.fill("Bourg");
    await select.selectOption("fr-bourg-en-bresse");
    await page.getByRole("article", { name: "R2", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R2");
    await expect(select).toHaveValue("");
    await expect(select.locator('option[value="fr-bourg-en-bresse"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "We're here", exact: true })).toBeDisabled();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(/^0 \//);
    await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1 ·");
  });

  test("shows distance context and usable town controls in both languages and screen sizes", async ({ page }, testInfo) => {
    const errors: string[] = [];
    const measurements: unknown[] = [];
    const evidence = testInfo.outputPath("browser");
    await mkdir(evidence, { recursive: true });
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await loginViaKeypad(page);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      for (const language of ["en", "pl"]) {
        await page.evaluate(value => localStorage.setItem("vlc_lang_pref", value), language);
        await page.goto("/?tab=road-trip");
        const search = page.getByRole("searchbox");
        const select = page.locator("#town-checkin-select");
        const confirm = page.getByRole("button", { name: language === "en" ? "We're here" : "Jesteśmy tutaj", exact: true });
        await search.fill("Dres");
        await select.selectOption("de-dresden");
        await confirm.scrollIntoViewIfNeeded();
        const controls = await Promise.all([search, select, confirm].map(async control => control.boundingBox()));
        for (const bounds of controls) {
          expect(bounds?.height).toBeGreaterThanOrEqual(44);
          expect(bounds?.width).toBeGreaterThanOrEqual(44);
        }
        await expect(page.getByTestId("trip-km-progress")).toHaveText(language === "pl" ? "0 / 2767 km" : "0 / 2,767 km");
        await page.screenshot({ path: `${evidence}/town-${width}-${language}.png` });
        measurements.push({ width, language, controls });
      }
    }
    expect(errors).toEqual([]);
    await writeFile(`${evidence}/observations.json`, JSON.stringify({ measurements, errors }, null, 2));
  });
});
