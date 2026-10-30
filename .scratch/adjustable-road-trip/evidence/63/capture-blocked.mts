import { chromium, expect } from '@playwright/test';
import { loginViaKeypad } from '../../../../e2e/helpers/auth';
const ALERT_BOTTOM_RESERVE_PX = 260;
const HEADER_GAP_PX = 80;
const browser = await chromium.launch();
try {
  for (const width of [1440, 390]) {
    for (const language of ['en', 'pl']) {
      const context = await browser.newContext({ baseURL: 'http://localhost:3026', viewport: { width, height: width === 390 ? 844 : 900 } });
      try {
        const page = await context.newPage();
        await loginViaKeypad(page, 'Patryk');
        await page.evaluate(value => localStorage.setItem('vlc_lang_pref', value), language);
        await page.goto('/?tab=road-trip');
        await expect(page.getByTestId('trip-km-progress')).toHaveText('225 / 2,767 km');
        await page.getByRole('button', { name: language === 'en' ? 'Trip settings' : 'Ustawienia podróży', exact: true }).click();
        const settings = page.locator('#trip-settings-panel');
        await settings.getByLabel(language === 'en' ? 'Polish entry leg' : 'Polski dojazd').selectOption('PL_A2');
        await settings.getByRole('button', { name: language === 'en' ? 'Save settings' : 'Zapisz ustawienia', exact: true }).click();
        await expect(settings.getByRole('alert')).toContainText(language === 'en' ? 'The Polish entry leg cannot change after a check-in.' : 'Nie można zmienić polskiego dojazdu po meldunku.');
        await settings.getByRole('alert').scrollIntoViewIfNeeded();
        await page.evaluate(({ bottomReserve, headerGap }) => {
          const alert = document.querySelector('#trip-settings-panel [role="alert"]')!;
          const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 0;
          window.scrollBy(0, alert.getBoundingClientRect().top - Math.max(headerHeight + headerGap, innerHeight - bottomReserve));
        }, { bottomReserve: ALERT_BOTTOM_RESERVE_PX, headerGap: HEADER_GAP_PX });
        await page.screenshot({ path: `.scratch/adjustable-road-trip/evidence/63/browser/blocked-${width}-${language}.png` });
      } finally { await context.close(); }
    }
  }
  console.log('Captured the actual blocked-entry explanation at all four language/size combinations.');
} finally { await browser.close(); }
