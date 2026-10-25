import fs from 'node:fs';
import { chromium, expect } from '@playwright/test';

const root = 'D:/workspace/vlcHousing/worktrees/41-1-route-catalog';
const evidence = `${root}/.scratch/roadmap-trip-planner/evidence/41-1/toast-browser`;
const env = fs.readFileSync(`${root}/.env.local`, 'utf8');
if ('TURSO_DATABASE_URL' in process.env || /^\s*TURSO_DATABASE_URL\s*=/m.test(env)) {
  throw new Error('Remote DB guard failed');
}
const pin = env.match(/^APP_PIN_PATRYK\s*=\s*["']?([^\r\n"']+)/m)?.[1];
if (!pin) throw new Error('Local PIN missing');
fs.mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const consoleErrors = [];
const pageErrors = [];
const consoleWarnings = [];
page.on('pageerror', error => pageErrors.push(error.message));
page.on('console', message => {
  if (message.type() === 'error') consoleErrors.push(message.text());
  if (message.type() === 'warning') consoleWarnings.push(message.text());
});
const findings = [];
try {
  await page.goto('http://localhost:3001');
  await page.getByRole('button', { name: 'Unlock Relocation Hub' }).waitFor();
  // Wait for hydration before entering the private local PIN.
  await page.waitForLoadState('networkidle');
  for (const digit of pin) await page.getByRole('button', { name: digit, exact: true }).click();
  await page.getByRole('button', { name: 'Unlock Relocation Hub' }).click();
  await page.waitForURL('http://localhost:3001/');
  findings.push('Real local database login as Patryk passed');

  for (const [device, viewport] of Object.entries({
    desktop: { width: 1440, height: 900 },
    mobile: { width: 390, height: 844 },
  })) {
    await page.setViewportSize(viewport);
    for (const language of ['EN', 'PL']) {
      await page.goto('http://localhost:3001/?tab=mission-control');
      await page.getByRole('button', { name: new RegExp(`${language}$`) }).click();
      await page.locator('section[aria-label="Active Workspace"]').getByText('2,767 km', { exact: true }).waitFor();
      await page.screenshot({ path: `${evidence}/${device}-${language}-mission-control.png` });
      if (device === 'mobile') {
        await page.keyboard.press('Control+k');
        await page.getByRole('dialog').getByRole('textbox').fill('settings');
        await page.getByRole('option').filter({ hasText: language === 'EN' ? 'Relocation Profile Settings & Target Move Date' : 'Ustawienia Profilu Relokacji i Data Wyjazdu' }).click();
      } else {
        await page.getByRole('button', { name: language === 'EN' ? 'Settings' : 'Ustawienia', exact: true }).click();
      }
      await page.getByRole('dialog').getByText('2,767 km', { exact: true }).waitFor();
      await page.screenshot({ path: `${evidence}/${device}-${language}-settings.png` });
      await page.getByRole('button', { name: 'Close settings', exact: true }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.goto('http://localhost:3001/?tab=road-trip');
      await page.getByText(/\/ 2,767 km/).first().waitFor();
      await page.screenshot({ path: `${evidence}/${device}-${language}-road-trip.png` });
      await expect(page.getByRole('tablist', { name: 'Workspaces' })).not.toContainText(/2,650|2 650/);
      findings.push(`${device} ${viewport.width}x${viewport.height} ${language}: Mission Control, Settings open/close, Road Trip show 2,767 km; no stale navigation label`);
    }
  }
  await page.getByRole('button', { name: 'Open more workspaces', exact: true }).click();
  const routeButton = page.getByRole('button').filter({ hasText: '2,767 km' }).last();
  const bounds = await routeButton.boundingBox();
  const minimumTouchHeightPx = 44;
  expect(bounds?.height).toBeGreaterThanOrEqual(minimumTouchHeightPx);
  findings.push(`Mobile drawer route target height: ${bounds.height}px`);
  await page.screenshot({ path: `${evidence}/mobile-PL-drawer.png` });
  await page.getByRole('button', { name: 'Close drawer', exact: true }).click();
  await page.waitForLoadState('networkidle');
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
} finally {
  const observations = { findings, consoleErrors, pageErrors, consoleWarnings };
  fs.writeFileSync(`${evidence}/browser-observations.json`, JSON.stringify(observations, null, 2));
  console.log(JSON.stringify(observations, null, 2));
  await browser.close();
}
