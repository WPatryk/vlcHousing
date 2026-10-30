import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { loginViaKeypad } from '../../../../e2e/helpers/auth';

const MIN_TOUCH_TARGET_PX = 44;
const evidence = '.scratch/adjustable-road-trip/evidence/62/browser';
const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: 'http://localhost:3026' });
const page = await context.newPage();
const errors: string[] = [];
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', error => errors.push(error.message));
try {
  await mkdir(evidence, { recursive: true });
  await page.clock.setFixedTime(new Date('2026-11-04T10:00:00+01:00'));
  await loginViaKeypad(page, 'Patryk');
  await page.goto('/?tab=road-trip');
  await page.getByRole('button', { name: 'Trip settings', exact: true }).click();
  const settings = page.locator('#trip-settings-panel');
  await settings.getByRole('button', { name: 'Pin days', exact: true }).click();
  await settings.getByRole('button', { name: 'Pin departure', exact: true }).click();
  await settings.getByLabel('Arrival (ISO timestamp with offset)', { exact: true }).fill('2026-11-08T15:00:00+01:00');
  await settings.getByRole('button', { name: 'Save settings', exact: true }).click();
  await expect(settings.getByRole('status')).toHaveText('Settings saved.');
  await page.getByRole('button', { name: "We're at Wrocław", exact: true }).click();
  await page.getByRole('button', { name: "We're at Dresden", exact: true }).click();
  const measurements = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const language of ['en', 'pl']) {
      await page.evaluate(value => localStorage.setItem('vlc_lang_pref', value), language);
      await page.reload();
      await expect(page.getByTestId('trip-km-progress')).toHaveText('647 / 2,767 km');
      await expect(page.getByTestId('plan-day-1')).toHaveCount(0);
      await expect(page.getByTestId('plan-day-2')).toContainText('10:00');
      await expect(page.getByText(language === 'en' ? 'Re-planned from your last check-in.' : 'Plan przeliczony od ostatniego meldunku.', { exact: true })).toBeVisible();
      await expect(page.getByTestId('replan-option-longer_break')).toBeVisible();
      await page.getByTestId('plan-day-2').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${evidence}/remaining-${width}-${language}.png` });
      await page.getByRole('button', { name: language === 'en' ? 'Trip settings' : 'Ustawienia podróży', exact: true }).click();
      const controls = await page.locator('#trip-settings-panel input, #trip-settings-panel select, #trip-settings-panel button, [data-testid="replan-banner"] button').evaluateAll(elements => elements.map(element => {
        const rect = element.getBoundingClientRect();
        return { text: element.textContent, tag: element.tagName, width: rect.width, height: rect.height };
      }));
      expect(controls.length).toBeGreaterThan(0);
      for (const control of controls) {
        expect(control.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
        expect(control.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
      }
      measurements.push({ width, height: width === 390 ? 844 : 900, language, controls });
    }
  }
  expect(errors).toEqual([]);
  await writeFile(`${evidence}/results.json`, JSON.stringify({ browser: 'Chromium via Playwright fallback', journeys: measurements, consoleErrors: errors }, null, 2));
  console.log('PASS: recorded progress, remaining plan, suggestions and reload in EN/PL at 1440x900 and390x844; all touched controls >=44px; zero console errors.');
} finally {
  await context.close();
  await browser.close();
}
