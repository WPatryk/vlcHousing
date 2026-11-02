# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: departure_exception.spec.ts >> sets, shares and clears a departure time for one day at 390 in en
- Location: e2e\departure_exception.spec.ts:50:9

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 3

- Array []
+ Array [
+   "Failed to load resource: net::ERR_FAILED",
+ ]
```

# Test source

```ts
  52  |       const copy = translations[language];
  53  |       const departure = copy.departureException;
  54  |       const errors: string[] = [];
  55  |       await page.setViewportSize(viewport);
  56  |       await page.clock.setFixedTime(BEFORE_DEPARTURE);
  57  |       await context.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
  58  |       page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  59  |       page.on("pageerror", error => errors.push(error.message));
  60  |       await loginViaKeypad(page, "Patryk");
  61  |       await page.goto("/?tab=road-trip");
  62  |       const partnerContext = await browser.newContext({ viewport });
  63  |       try {
  64  |         await partnerContext.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
  65  |         const partner = await partnerContext.newPage();
  66  |         await partner.clock.setFixedTime(BEFORE_DEPARTURE);
  67  |         partner.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  68  |         partner.on("pageerror", error => errors.push(error.message));
  69  |         await loginViaKeypad(partner, "Marlena");
  70  |         await partner.goto("/?tab=road-trip");
  71  |         await partner.getByRole("button", { name: copy.drivingAllowance.title, exact: true }).click();
  72  | 
  73  |         const open = page.getByRole("button", { name: copy.drivingAllowance.title, exact: true });
  74  |         await open.click();
  75  |         const form = page.getByTestId("departure-form");
  76  |         const date = form.getByLabel(departure.date, { exact: true });
  77  |         const time = form.getByLabel(departure.time, { exact: true });
  78  |         const normal = form.getByRole("button", { name: departure.normal, exact: true });
  79  |         const save = form.getByRole("button", { name: departure.save, exact: true });
  80  |         const [day4, day6] = language === "pl" ? ["śr., 4 lis", "pt., 6 lis"] : ["Wed 4 Nov", "Fri 6 Nov"];
  81  |         await expect(date.locator("option")).toHaveText(language === "pl" ? ["śr., 4 lis", "czw., 5 lis", "pt., 6 lis"] : ["Wed 4 Nov", "Thu 5 Nov", "Fri 6 Nov"]);
  82  |         await expect(time).toHaveAttribute("type", "time");
  83  |         await expect(time).toHaveValue("07:00");
  84  |         await expect(save).toBeDisabled();
  85  |         const sizes = { open: await getControlSize(open), date: await getControlSize(date), time: await getControlSize(time), normal: await getControlSize(normal), save: await getControlSize(save) };
  86  |         await time.fill("09:30");
  87  |         await expect(form.getByTestId("departure-start")).toContainText("09:30");
  88  |         await expect(form.getByTestId("allowance-preview")).toContainText(departure.unknown);
  89  |         await expect(save).toBeEnabled();
  90  |         await mkdir(evidence, { recursive: true });
  91  |         await form.scrollIntoViewIfNeeded();
  92  |         await page.screenshot({ path: `${evidence}/preview-${viewport.width}-${language}.png`, fullPage: true });
  93  |         await context.setOffline(true);
  94  |         await save.click();
  95  |         await expect(form.getByRole("alert")).toHaveText(copy.tripSave.offline);
  96  |         await context.setOffline(false);
  97  |         await save.click();
  98  |         await expect(page.getByText(`${departure.saved}: ${day4} 09:30`, { exact: true })).toBeVisible();
  99  |         await expect(page.getByTestId("plan-day-2")).toContainText("09:30–");
  100 |         await expect(page.getByTestId("plan-day-3")).toContainText("07:00–");
  101 | 
  102 |         await page.reload();
  103 |         await open.click();
  104 |         await expect(page.getByText(`${departure.saved}: ${day4} 09:30`, { exact: true })).toBeVisible();
  105 |         await expect(time).toHaveValue("09:30");
  106 |         await page.screenshot({ path: `${evidence}/reloaded-${viewport.width}-${language}.png`, fullPage: true });
  107 | 
  108 |         await date.selectOption("2026-11-06");
  109 |         await time.fill("13:00");
  110 |         await expect(form.getByTestId("departure-conflicts")).toContainText(departure.night.replace("{night}", "3").replace("{town}", "Béziers").replace("{state}", departure.held));
  111 |         await expect(save).toBeDisabled();
  112 |         await page.screenshot({ path: `${evidence}/conflict-${viewport.width}-${language}.png`, fullPage: true });
  113 |         await form.getByLabel(copy.routeCosts.arrival, { exact: true }).fill("2026-11-06T22:00:00+01:00");
  114 |         await expect(form.getByTestId("departure-conflicts")).toHaveCount(0);
  115 |         await expect(save).toBeDisabled();
  116 |         const confirm = form.getByLabel(departure.confirm, { exact: true });
  117 |         const confirmBox = await getControlSize(confirm);
  118 |         await page.screenshot({ path: `${evidence}/confirmation-${viewport.width}-${language}.png`, fullPage: true });
  119 |         await confirm.check();
  120 |         await expect(save).toBeEnabled();
  121 |         await save.click();
  122 |         await expect(page.getByText(`${departure.saved}: ${day4} 09:30; ${day6} 13:00`, { exact: true })).toBeVisible();
  123 |         await expect(page.getByTestId("plan-day-3-lock")).toHaveText(copy.roadTrip.stayHeld);
  124 | 
  125 |         await partner.reload();
  126 |         await partner.getByRole("button", { name: copy.drivingAllowance.title, exact: true }).click();
  127 |         await expect(partner.getByText(`${departure.saved}: ${day4} 09:30; ${day6} 13:00`, { exact: true })).toBeVisible();
  128 |         await expect(partner.getByTestId("plan-day-2")).toContainText("09:30–");
  129 |         await partner.screenshot({ path: `${evidence}/partner-${viewport.width}-${language}.png`, fullPage: true });
  130 | 
  131 |         await date.selectOption("2026-11-04");
  132 |         await normal.click();
  133 |         await expect(time).toHaveValue("07:00");
  134 |         await save.click();
  135 |         await expect(page.getByText(`${departure.saved}: ${day6} 13:00`, { exact: true })).toBeVisible();
  136 |         await expect(page.getByTestId("plan-day-2")).toContainText("07:00–");
  137 |         await page.screenshot({ path: `${evidence}/cleared-${viewport.width}-${language}.png`, fullPage: true });
  138 | 
  139 |         const partnerForm = partner.getByTestId("departure-form");
  140 |         await partnerForm.getByLabel(departure.date, { exact: true }).selectOption("2026-11-05");
  141 |         await partnerForm.getByLabel(departure.time, { exact: true }).fill("08:00");
  142 |         await partnerForm.getByRole("button", { name: departure.save, exact: true }).click();
  143 |         await expect(partnerForm.getByRole("alert")).toHaveText(copy.tripSave.outdated);
  144 | 
  145 |         const client = database();
  146 |         try {
  147 |           const [row] = (await client.execute("SELECT day_departure_times, arrival_at FROM trip_plan")).rows;
  148 |           expect(JSON.parse(String(row.day_departure_times))).toEqual([{ date: "2026-11-06", time: "13:00" }]);
  149 |           expect(row.arrival_at).toBe("2026-11-06T22:00:00+01:00");
  150 |           expect((await client.execute("SELECT night_index, node_id, status FROM trip_overnight_stays")).rows.map(stay => [stay.night_index, stay.node_id, stay.status])).toEqual([[3, "fr-beziers", "suggested"]]);
  151 |         } finally { client.close(); }
> 152 |         expect(errors).toEqual([]);
      |                        ^ Error: expect(received).toEqual(expected) // deep equality
  153 |         await writeFile(`${evidence}/observations-${viewport.width}-${language}.json`, JSON.stringify({ viewport, language, errors, controls: { ...sizes, confirm: confirmBox },
  154 |           journeys: ["set", "preview", "offline refusal", "save", "day card", "reload", "booking conflict", "arrival confirmation", "partner view", "clear", "outdated screen", "held stop unchanged"] }, null, 2));
  155 |       } finally { await partnerContext.close(); }
  156 |     });
  157 |   }
  158 | }
  159 | 
```