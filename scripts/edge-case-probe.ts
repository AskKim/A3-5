/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cuts the internet while the app is open and checks what a keeper sees: a
 * weigh-in while offline, and the birth certificate they print or save as a PDF. Also lists the
 * delete confirmations the browser can reach, so the wording can be read on the real screens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Offline probe for the edge-case sweep. Drives the built app (`dist/` with base `/`) in Chromium:
 * onboarding, sample herd, an animal page, then the two paths the first sweep could not reach —
 * a weigh-in while offline, and a `.PDF` certificate download while offline. Prints a transcript so
 * the result can be quoted in `docs/agent/reports/WALK_FINDINGS.md`.
 *
 * Run: npx vite build --base=/ && npx vite preview --port 4173 --host 0.0.0.0 &
 *      npx tsx scripts/edge-case-probe.ts
 */

import { chromium, type Page } from 'playwright';

const BASE = process.env.PROBE_BASE || 'http://127.0.0.1:4173/';
const DISCOVER = process.argv.includes('--discover');

function log(...parts: unknown[]) {
  console.log(...parts);
}

async function clickIfVisible(page: Page, pattern: RegExp, timeout = 2000): Promise<string | null> {
  const buttons = page.locator('button, a');
  const count = await buttons.count();
  for (let i = 0; i < count; i++) {
    const el = buttons.nth(i);
    const text = ((await el.textContent()) || '').trim();
    if (!pattern.test(text)) continue;
    if (!(await el.isVisible().catch(() => false))) continue;
    if (await el.isDisabled().catch(() => false)) continue;
    await el.click({ timeout }).catch(() => undefined);
    return text;
  }
  return null;
}

async function dump(page: Page, label: string) {
  const names: string[] = [];
  const buttons = page.locator('button, a');
  const count = await buttons.count();
  for (let i = 0; i < count && names.length < 60; i++) {
    const el = buttons.nth(i);
    if (!(await el.isVisible().catch(() => false))) continue;
    const text = ((await el.textContent()) || '').trim().replace(/\s+/g, ' ');
    const aria = (await el.getAttribute('aria-label')) || '';
    names.push(`${text || '(no text)'}${aria ? ` [${aria}]` : ''}`);
  }
  log(`\n--- ${label} ---`);
  for (const name of names) log('  •', name);
}

async function onboard(page: Page) {
  for (let i = 0; i < 25; i++) {
    const body = (await page.textContent('body')) || '';
    if (/STEP 3 OF 3/.test(body)) break;
    const clicked =
      (await clickIfVisible(page, /Continue|Next|Get started|Start/i)) ||
      (await clickIfVisible(page, /Rabbit/i)) ||
      (await clickIfVisible(page, /Try the sample herd|Sample herd|Load sample/i));
    if (!clicked) await page.waitForTimeout(400);
  }
  for (let i = 0; i < 10; i++) {
    const done = await clickIfVisible(page, /Finish setup|Start using|Enter the app|Open workspace/i);
    if (done) break;
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1500);
}

async function openAnimal(page: Page) {
  await clickIfVisible(page, /^Herd$/i);
  await page.waitForTimeout(1200);
  const opened = await clickIfVisible(page, /NZR-104/);
  await page.waitForTimeout(1500);
  return opened;
}

async function swControlled(page: Page) {
  return page.evaluate(() => Boolean(navigator.serviceWorker?.controller));
}

const run = async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  const failures: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') log('[console error]', msg.text().slice(0, 200));
  });
  page.on('pageerror', (err) => failures.push(err.message));

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await onboard(page);
  await clickIfVisible(page, /^Dismiss$/i);
  log('sample herd clicked:', await clickIfVisible(page, /Load a sample herd/i));
  await page.waitForTimeout(3000);
  await clickIfVisible(page, /^Dismiss$/i);

  // A second load gives the service worker control of the page, so the offline reload is real.
  await page.waitForTimeout(1500);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  log('service worker controls the page:', await swControlled(page));

  if (process.argv.includes('--vault')) {
    log('saved a vault backup:', await clickIfVisible(page, /Save to Vault/i));
    await page.waitForTimeout(2500);
    const opened = await clickIfVisible(page, /Open Backups|Backups/i);
    log('backups opened:', opened);
    await page.waitForTimeout(1500);
    const trigger = page.locator('button[aria-label^="Delete backup"]').first();
    const hasTrigger = (await trigger.count()) > 0;
    log('vault delete trigger present:', hasTrigger);
    if (hasTrigger) {
      await trigger.click({ timeout: 3000 }).catch(() => undefined);
      await page.waitForTimeout(400);
      const alert = await page.locator('[role="alert"]').first().textContent().catch(() => null);
      log('vault confirm:', (alert || '(none)').replace(/\s+/g, ' ').trim());
      await clickIfVisible(page, /^Keep$/i);
    }
    await browser.close();
    return;
  }

  if (process.argv.includes('--walk')) {
    await clickIfVisible(page, /^Dashboard$/i);
    await page.waitForTimeout(1200);
    await dump(page, 'dashboard');
    for (const nav of ['Journal', 'Economics', 'Feed', 'Judge', 'Judge Notebook', 'Backups']) {
      const went = await clickIfVisible(page, new RegExp(`^${nav}$`, 'i'));
      if (!went) continue;
      await page.waitForTimeout(1200);
      const triggers = page.locator('button[aria-label^="Delete "], button[aria-label^="Remove "]');
      const count = await triggers.count();
      log(`\n=== ${nav}: ${count} delete trigger(s) ===`);
      if (count === 0) continue;
      await triggers.first().click({ timeout: 2000 }).catch(() => undefined);
      await page.waitForTimeout(400);
      const alert = await page.locator('[role="alert"]').first().textContent().catch(() => null);
      log('  confirm:', (alert || '(none)').replace(/\s+/g, ' ').trim());
      await clickIfVisible(page, /^Keep$/i);
    }
    await browser.close();
    return;
  }

  if (DISCOVER) {
    log('animal card clicked:', await openAnimal(page));
    await dump(page, 'animal page');
    await browser.close();
    return;
  }

  log('animal card clicked (online):', await openAnimal(page));

  // ---- Offline from here ----
  await context.setOffline(true);
  log('\n=== network offline ===');
  await page.reload({ waitUntil: 'domcontentloaded' }).catch((err) => log('reload error:', err.message));
  await page.waitForTimeout(2500);
  const offlineText = (await page.textContent('body')) || '';
  log('offline reload says "Offline Ready":', /Offline Ready/i.test(offlineText));
  log('animal card clicked (offline):', await openAnimal(page));

  // Weigh-in while offline.
  const weighInOpened = await clickIfVisible(page, /Log Weight \/ Care/i);
  log('weigh-in form opened offline:', Boolean(weighInOpened));
  if (weighInOpened) {
    const weightInput = page.locator('input[inputmode="decimal"], input[type="number"]').first();
    await weightInput.fill('11 lb 2 oz').catch(async () => {
      await weightInput.fill('5000').catch(() => undefined);
    });
    const summary = page.getByLabel(/Short summary/i);
    await summary.fill('Offline weigh-in probe').catch(() => undefined);
    await page.getByRole('button', { name: /Save Entry/i }).click().catch(() => undefined);
    await page.waitForTimeout(2000);
    const afterSave = (await page.textContent('body')) || '';
    log('offline weigh-in visible on the page:', /Offline weigh-in probe/.test(afterSave));
    log('form still open after save:', /Save Entry/.test(afterSave));
  }

  // Certificate PDF while offline.
  const certOpened = await clickIfVisible(page, /^Birth Cert$/i);
  log('\ncertificate preview opened offline:', Boolean(certOpened));
  if (certOpened) {
    await page.waitForTimeout(800);
    const previewText = (await page.textContent('body')) || '';
    log('preview names the animal:', /Cinnamon Hollow Ember/.test(previewText));
    log('preview has the certificate heading:', /Birth Certificate|Certificate of Birth/i.test(previewText));
    // The .PDF path is the browser print dialog over the local preview. Stub print() so the probe can
    // see the click land without opening a modal dialog.
    await page.evaluate(() => {
      (window as unknown as { __printed?: boolean }).__printed = false;
      window.print = () => {
        (window as unknown as { __printed?: boolean }).__printed = true;
      };
    });
    const clicked = await clickIfVisible(page, /Print \/ Save PDF/i);
    await page.waitForTimeout(500);
    const printed = await page.evaluate(
      () => Boolean((window as unknown as { __printed?: boolean }).__printed)
    );
    log('print/save-as-PDF clicked:', clicked, '| print() ran:', printed);
  }

  await context.setOffline(false);
  log('\npage errors:', JSON.stringify(failures.slice(0, 3)));
  await browser.close();
};

void run();
