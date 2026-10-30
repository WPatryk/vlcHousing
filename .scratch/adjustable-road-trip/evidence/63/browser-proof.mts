import { chromium, expect } from '@playwright/test';
import { createClient } from '@libsql/client';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loginViaKeypad } from '../../../../e2e/helpers/auth';
import { resetTripState } from '../../../../e2e/helpers/trip_state';

const MIN_TOUCH_TARGET_PX = 44;
const BUSY_TIMEOUT_MS = 5000;
const evidence = '.scratch/adjustable-road-trip/evidence/63/browser';
const browser = await chromium.launch();
const results = [];
const errors: string[] = [];
try {
  await mkdir(evidence, { recursive: true });
  for (const width of [1440, 390]) {
    for (const language of ['en', 'pl']) {
      await resetTripState();
      const database = createClient({ url: `file:${path.join(process.cwd(), '.e2e/properties.db')}` });
      try {
        await database.execute(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
        await database.execute("UPDATE trip_plan SET active_route_id='R1', entry_leg='PL_S8_A4', hotel_night_rate_eur=100");
      } finally { database.close(); }
      const context = await browser.newContext({ baseURL: 'http://localhost:3026', viewport: { width, height: width === 390 ? 844 : 900 } });
      const page = await context.newPage();
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('pageerror', error => errors.push(error.message));
      const copy = language === 'en'
        ? { settings: 'Trip settings', entry: 'Polish entry leg', save: 'Save settings', hotel: 'Hotel default (EUR/night)', checkpoint: "We're at Sieradz", queued: '1 check-ins waiting to sync', synced: '0 check-ins waiting to sync', route: 'Use this route', confirm: 'Switch route', stale: 'Your partner changed the route or Polish entry leg.', locked: 'The Polish entry leg cannot change after a check-in. Sync queued check-ins and keep the original entry leg.' }
        : { settings: 'Ustawienia podróży', entry: 'Polski dojazd', save: 'Zapisz ustawienia', hotel: 'Domyślny hotel (EUR/noc)', checkpoint: 'Jesteśmy w: Sieradz', queued: 'Meldunki oczekujące na synchronizację: 1', synced: 'Meldunki oczekujące na synchronizację: 0', route: 'Wybierz trasę', confirm: 'Zmień trasę', stale: 'Partner zmienił trasę lub polski dojazd.', locked: 'Nie można zmienić polskiego dojazdu po meldunku. Zsynchronizuj oczekujące meldunki i zachowaj dotychczasowy dojazd.' };
      try {
        await loginViaKeypad(page, 'Patryk');
        await page.evaluate(value => localStorage.setItem('vlc_lang_pref', value), language);
        await page.goto('/?tab=road-trip');
        await page.getByRole('button', { name: copy.settings, exact: true }).click();
        const settings = page.locator('#trip-settings-panel');
        const map = page.getByTestId('active-route-map');
        await settings.getByLabel(copy.entry).selectOption('PL_A2');
        await settings.getByRole('button', { name: copy.save, exact: true }).click();
        await expect(map).toHaveAttribute('data-entry', 'PL_A2');
        await settings.getByLabel(copy.entry).selectOption('PL_S8_A4');
        await settings.getByRole('button', { name: copy.save, exact: true }).click();
        await expect(map).toHaveAttribute('data-entry', 'PL_S8_A4');
        await settings.getByLabel(copy.hotel).fill('125');
        const partnerContext = await browser.newContext({ baseURL: 'http://localhost:3026' });
        try {
          const partner = await partnerContext.newPage();
          partner.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
          partner.on('pageerror', error => errors.push(error.message));
          await loginViaKeypad(partner, 'Marlena');
          await partner.goto('/?tab=road-trip');
          await partner.getByRole('button', { name: 'Trip settings', exact: true }).click();
          await partner.getByLabel('Polish entry leg').selectOption('PL_A2');
          await partner.getByRole('button', { name: 'Save settings', exact: true }).click();
          await expect(partner.getByTestId('active-route-map')).toHaveAttribute('data-entry', 'PL_A2');
          await settings.getByRole('button', { name: copy.save, exact: true }).click();
          await expect(settings.getByRole('alert')).toContainText(copy.stale);
          await expect(map).toHaveAttribute('data-entry', 'PL_A2');
          await expect(settings.getByLabel(copy.hotel)).toHaveValue('100');
        } finally { await partnerContext.close(); }
        await settings.getByLabel(copy.entry).selectOption('PL_S8_A4');
        await settings.getByRole('button', { name: copy.save, exact: true }).click();
        await expect(map).toHaveAttribute('data-entry', 'PL_S8_A4');
        await page.waitForLoadState('networkidle');
        await context.setOffline(true);
        await page.getByRole('button', { name: copy.checkpoint, exact: true }).click();
        await expect(page.getByText(copy.queued, { exact: true })).toBeVisible();
        await settings.getByLabel(copy.entry).selectOption('PL_A2');
        await settings.getByRole('button', { name: copy.save, exact: true }).click();
        await expect(settings.getByRole('alert')).toHaveText(copy.locked);
        await expect(page.getByText(copy.queued, { exact: true })).toBeVisible();
        await context.setOffline(false);
        await expect(page.getByText(copy.synced, { exact: true })).toBeVisible();
        await page.getByRole('button', { name: copy.settings, exact: true }).click();
        await page.getByRole('button', { name: copy.settings, exact: true }).click();
        await settings.getByLabel(copy.entry).selectOption('PL_A2');
        await settings.getByRole('button', { name: copy.save, exact: true }).click();
        await expect(settings.getByRole('alert')).toHaveText(copy.locked);
        await settings.scrollIntoViewIfNeeded();
        await page.evaluate(() => window.scrollBy(0, -(document.querySelector('header')?.getBoundingClientRect().height ?? 0)));
        await page.screenshot({ path: `${evidence}/blocked-${width}-${language}.png` });
        const controls = await page.locator('#trip-settings-panel input, #trip-settings-panel select, #trip-settings-panel button').evaluateAll(elements => elements.map(element => {
          const rect = element.getBoundingClientRect();
          return { label: element.textContent, tag: element.tagName, width: rect.width, height: rect.height };
        }));
        expect(controls.length).toBeGreaterThan(0);
        for (const control of controls) {
          expect(control.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
          expect(control.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
        }
        await page.reload();
        await expect(map).toHaveAttribute('data-entry', 'PL_S8_A4');
        await expect(page.getByTestId('trip-km-progress')).toHaveText('225 / 2,767 km');
        await page.getByRole('article', { name: 'R2', exact: true }).getByRole('button', { name: copy.route }).click();
        await expect(page.getByRole('alertdialog')).toBeVisible();
        await page.getByRole('button', { name: copy.confirm, exact: true }).click();
        await expect(page.getByTestId('route-name')).toContainText('R2');
        await expect(page.getByTestId('trip-km-progress')).toHaveText(/^0 \//);
        await page.getByRole('article', { name: 'R1', exact: true }).getByRole('button', { name: copy.route }).click();
        await expect(page.getByTestId('trip-km-progress')).toHaveText('225 / 2,767 km');
        results.push({ width, height: width === 390 ? 844 : 900, language, preProgressBothEntries: true, staleFormRejected: true, queuedChangeBlocked: true, storedChangeBlocked: true, corridorProgressRestored: true, controls });
      } finally { await context.close(); }
    }
  }
  expect(errors).toEqual([]);
  await writeFile(`${evidence}/results.json`, JSON.stringify({ browser: 'Chromium via Playwright fallback', journeys: results, consoleErrors: errors }, null, 2));
  console.log('PASS: all entry-leg/stale-form/queued-check-in/corridor-restoration journeys at both sizes in EN/PL; controls >=44px; zero console/page errors.');
} finally { await browser.close(); }
