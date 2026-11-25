import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.use({ serviceWorkers: "block" });

const PADRON_DOCUMENTS = [
  "Original passports (Patryk and Marlena)",
  "Rental contract for your main home (Contrato de Arrendamiento de Vivienda Habitual), at least 6 months, signed by all tenants",
  "Copy of the landlord's DNI/NIE",
  "Registration form (Hoja de Empadronamiento), filled in and signed",
];

test("Marlena plans her padrón with the documents list from the template", async ({ page }) => {
  const title = `Padrón Marleny ${test.info().retry}`;
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.clock.install({ time: new Date("2026-11-25T10:00:00+01:00") });
  await page.goto("/login");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await loginViaKeypad(page, "Marlena");
  await page.goto("/?tab=papers");
  const main = page.locator("main");

  await expect(main.getByText("Ask whether you can join Patryk's appointment on 27/11 12:30.", { exact: true })).toBeVisible();

  await main.getByRole("button", { name: "Add a procedure", exact: true }).click();
  const addSheet = page.getByRole("dialog", { name: "Add a procedure" });
  await addSheet.getByRole("combobox", { name: "Procedure" }).selectOption({ label: "Padrón (address registration)" });
  await expect(addSheet.getByRole("textbox", { name: "Name" })).toHaveValue("Padrón (address registration)");
  await addSheet.getByRole("textbox", { name: "Name" }).fill(title);
  await addSheet.getByRole("radio", { name: "Marlena" }).check();
  await addSheet.getByLabel("Date", { exact: true }).fill("2026-12-02");
  await addSheet.getByLabel("Time (optional)").fill("09:30");
  await addSheet.getByRole("button", { name: "Add procedure", exact: true }).click();
  await expect(addSheet).toBeHidden();

  const card = main.getByRole("listitem").filter({ has: page.getByRole("button", { name: `Open: ${title}`, exact: true }) });
  await expect(card).toContainText("Marlena · Appointment 02/12 09:30 · 0/4 documents ready");
  await card.getByRole("button", { name: `Open: ${title}`, exact: true }).click();
  const editSheet = page.getByRole("dialog", { name: "Edit procedure" });
  const documents = editSheet.getByRole("textbox", { name: /^Document: / });
  await expect(documents).toHaveCount(PADRON_DOCUMENTS.length);
  expect(await documents.evaluateAll(inputs => inputs.map(input => (input as HTMLInputElement).value))).toEqual(PADRON_DOCUMENTS);
  await editSheet.getByRole("checkbox", { name: `Ready: ${PADRON_DOCUMENTS[0]}` }).click();
  await expect(editSheet.getByRole("checkbox", { name: `Ready: ${PADRON_DOCUMENTS[0]}` })).toBeChecked();
  await editSheet.getByRole("button", { name: "Close", exact: true }).click();
  await expect(card).toContainText("1/4 documents ready");

  await card.getByRole("button", { name: `A4 printout: ${title}`, exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Appointments and forms: padrón and NIE Verde", exact: true })).toBeVisible();

  await page.goto("/?tab=calendar");
  const grid = main.locator(".calendar-grid");
  await expect(grid.getByRole("region", { name: "Wed 25/11" }).getByRole("button", { name: "Mikroczip (ISO 11784/11785)", exact: true })).toBeVisible();
  await main.getByRole("button", { name: "Next month", exact: true }).click();
  const appointment = grid.getByRole("region", { name: "Wed 02/12" }).getByRole("button", { name: title });
  await expect(appointment).toHaveText(`09:30 ${title}`);
  await appointment.click();
  await expect(page).toHaveURL(/tab=papers/);
  await expect(card).toBeVisible();
  expect(errors).toEqual([]);
});
