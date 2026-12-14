/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Walks the built app on a phone-sized screen, from opening it to printing one
 * pedigree, and prints what each screen says. Modes cover the five angles of the third edge-case
 * sweep: first day with the sample herd, an empty workspace, the saved Birth Cert .PDF, and a vault
 * snapshot restored.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives the built app (`dist/`, base `/`) in Chromium at 390×844. Every mode prints a plain
 * transcript that can be quoted in `docs/agent/reports/WALK_FINDINGS.md`.
 *
 * Run: npx vite build --base=/ && npx vite preview --port 4173 --host 0.0.0.0 &
 *      npx tsx scripts/edge-case-probe-3.ts --first-day
 */

import { chromium, type BrowserContext, type Page } from 'playwright';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.PROBE_BASE || 'http://127.0.0.1:4173/';
// Each run gets its own scratch folder, so two chats or two runs never overwrite each other.
const OUT = process.env.PROBE_OUT || mkdtempSync(join(tmpdir(), 'edge-case-probe-3-'));
const MODE = process.argv.find((arg) => arg.startsWith('--')) ?? '--first-day';

function log(...parts: unknown[]) {
  console.log(...parts);
}

const clean = (text: string | null | undefined) => (text || '').replace(/\s+/g, ' ').trim();

async function clickIfVisible(page: Page, pattern: RegExp, timeout = 2500): Promise<string | null> {
  const buttons = page.locator('button, a, [role="button"]');
  const count = await buttons.count();
  for (let i = 0; i < count; i++) {
    const el = buttons.nth(i);
    const text = clean(await el.textContent().catch(() => ''));
    if (!pattern.test(text)) continue;
    if (!(await el.isVisible().catch(() => false))) continue;
    if (await el.isDisabled().catch(() => false)) continue;
    await el.click({ timeout }).catch(() => undefined);
    return text;
  }
  return null;
}

async function dump(page: Page, label: string, limit = 40) {
  log(`\n--- ${label} ---`);
  log('text:', clean(await page.textContent('body').catch(() => '')).slice(0, 900));
  const names: string[] = [];
  const buttons = page.locator('button, a, [role="button"]');
  const count = await buttons.count();
  for (let i = 0; i < count && names.length < limit; i++) {
    const el = buttons.nth(i);
    if (!(await el.isVisible().catch(() => false))) continue;
    const text = clean(await el.textContent().catch(() => ''));
    const aria = (await el.getAttribute('aria-label')) || '';
    if (!text && !aria) continue;
    names.push(`${text || '(icon)'}${aria ? ` [${aria}]` : ''}`);
  }
  for (const name of names) log('  •', name);
}

async function shot(page: Page, name: string) {
  mkdirSync(OUT, { recursive: true });
  const path = join(OUT, `${name}.png`);
  await page.screenshot({ path, fullPage: false }).catch(() => undefined);
  log(`screenshot: ${path}`);
}

async function openApp(context: BrowserContext, withSample: boolean) {
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') log('[console error]', msg.text().slice(0, 200));
  });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  // Onboarding: four short steps, each with one Continue/Next. The sample herd is offered on a step.
  for (let i = 0; i < 30; i++) {
    const body = clean(await page.textContent('body').catch(() => ''));
    if (/Print a pedigree|Load a sample herd/i.test(body) === false && /Finish setup|Enter the app|Open workspace/i.test(body)) break;
    if (withSample && /Load a sample herd/i.test(body)) break;
    const clicked = await clickIfVisible(page, /^(Continue|Next|Get started|Start)[^]*$/i);
    if (!clicked) await clickIfVisible(page, /^Rabbit$/i);
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(600);
  return { page, errors };
}

async function onboardToBoard(page: Page, withSample: boolean) {
  for (let i = 0; i < 6; i++) {
    const body = clean(await page.textContent('body').catch(() => ''));
    if (/Choose how to start/i.test(body)) break;
    const clicked = await clickIfVisible(page, /^Continue/);
    if (!clicked) await page.waitForTimeout(500);
    await page.waitForTimeout(400);
  }
  dump(page, 'onboarding step 3');
  await shot(page, withSample ? '01a-start-step' : '10a-start-step');
  if (withSample) {
    const radio = page.getByRole('radio', { name: /Explore with a sample herd/i });
    await radio.check({ timeout: 3000 }).catch((err) => log('sample radio:', err.message));
    log('sample herd radio checked:', await radio.isChecked().catch(() => false));
  }
  await page.waitForTimeout(300);
  log('finish clicked:', await clickIfVisible(page, /^Finish setup/));
  await page.waitForTimeout(4000);
  await clickIfVisible(page, /^Dismiss$/i);
  await page.waitForTimeout(1000);
}

const launch = async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
  });
  return { browser, context };
};

const firstDay = async () => {
  const { browser, context } = await launch();
  const { page, errors } = await openApp(context, true);
  await onboardToBoard(page, true);
  dump(page, 'hub after sample herd');
  await shot(page, '01-hub');

  const herd = await clickIfVisible(page, /^Herd$/i);
  log('\nherd opened:', herd);
  await page.waitForTimeout(1500);
  dump(page, 'herd list');
  await shot(page, '02-herd');

  const animal = await clickIfVisible(page, /NZR-104/);
  log('\nanimal opened:', animal);
  await page.waitForTimeout(1500);
  dump(page, 'animal page');
  await shot(page, '03-animal');

  log('\npedigree clicked:', await clickIfVisible(page, /^Pedigree$/i));
  await page.waitForTimeout(1500);
  dump(page, 'pedigree');
  await shot(page, '04-pedigree');

  log('\npreview clicked:', await clickIfVisible(page, /^Export \.HTM \/ Print PDF$/i));
  await page.waitForTimeout(2000);
  dump(page, 'print preview', 20);
  await shot(page, '05-preview');

  await page.evaluate(() => {
    (window as unknown as { __printed?: number }).__printed = 0;
    window.print = () => {
      (window as unknown as { __printed?: number }).__printed =
        ((window as unknown as { __printed?: number }).__printed || 0) + 1;
    };
  });
  const print = await clickIfVisible(page, /^(Print \/ Save PDF|Print|Print or Save)$/i);
  await page.waitForTimeout(600);
  log('print clicked:', print, '| print() runs:', await page.evaluate(() => (window as unknown as { __printed?: number }).__printed));
  await shot(page, '06-print');

  log('\npage errors:', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
};

const emptyWalk = async () => {
  const { browser, context } = await launch();
  const { page, errors } = await openApp(context, false);
  await onboardToBoard(page, false);
  dump(page, 'hub, brand new workspace');
  await shot(page, '10-empty-hub');

  let index = 11;
  const visit = async (label: RegExp) => {
    const went = await clickIfVisible(page, label);
    if (!went) return false;
    await page.waitForTimeout(1500);
    dump(page, `empty: ${went}`, 18);
    await shot(page, `${index}-empty-${String(went).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
    index++;
    return true;
  };

  for (const label of [/^All Species$/i, /^Dashboard$/i, /^Herd$/i, /^Breeding$/i, /^Pedigree$/i]) {
    await visit(label);
  }

  // The rest live behind the header menu; open it fresh each time because a route change closes it.
  for (const label of [/^Tasks$/i, /^Bench$/i, /^Shows? Table$/i, /^E-?Legs?$/i, /^Reports$/i, /^Settings$/i, /^Import \/ Export Hub$/i]) {
    await page.locator('[aria-label="More actions"]').first().click().catch(() => undefined);
    await page.waitForTimeout(500);
    if (!(await visit(label))) {
      dump(page, 'more-actions menu', 25);
      await page.keyboard.press('Escape').catch(() => undefined);
    }
  }

  log('\npage errors:', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
};

async function replaceWithFixture(page: Page, fixture: string) {
  await page.getByRole('button', { name: /^Settings$/ }).first().click().catch(() => undefined);
  await page.waitForTimeout(600);
  // The Import / Export hub is reachable from the Settings overview and the header menu.
  const opened =
    (await clickIfVisible(page, /Import \/ Export & Backup/i)) ||
    (await clickIfVisible(page, /Import \/ Export Hub/i));
  if (!opened) {
    await page.locator('[aria-label="More actions"]').first().click().catch(() => undefined);
    await page.waitForTimeout(400);
    await clickIfVisible(page, /Import \/ Export Hub/i);
  }
  await page.waitForTimeout(1200);
  log('import/export opened:', Boolean(opened), '| route text:', clean(await page.textContent('body')).includes('Restore / Replace'));
  const inputs = page.locator('input[type="file"]');
  log('file inputs:', await inputs.count());
  const path = `docs/fixtures/edge-cases/${fixture}`;
  await inputs.nth(1).setInputFiles(path);
  await page.waitForTimeout(2500);
  const confirm = page.getByRole('button', { name: /Confirm & (Replace Workspace Data|Merge Into Workspace)/i });
  const hasConfirm = (await confirm.count()) > 0;
  const inspector = clean(await page.locator('body').textContent()).slice(0, 1200);
  log('inspector:', inspector);
  if (hasConfirm) {
    await confirm.first().click();
    await page.waitForTimeout(4000);
  }
  log('restore toast/body:', clean(await page.textContent('body')).slice(0, 400));
  await page.waitForTimeout(1500);
}

const capturePdf = async (page: Page, clickPattern: RegExp, name: string) => {
  await page.evaluate(() => {
    const w = window as unknown as { __pdfChunks?: string[]; __pdfName?: string };
    w.__pdfChunks = [];
    const original = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob: Blob) => {
      if (blob.type === 'application/pdf') {
        w.__pdfName = (blob as File).name || 'download.pdf';
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          (w.__pdfChunks ||= []).push(result.slice(result.indexOf(',') + 1));
        };
        reader.readAsDataURL(blob);
      }
      return original(blob);
    };
  });
  await clickIfVisible(page, clickPattern, 6000);
  for (let i = 0; i < 40; i++) {
    const chunks = await page.evaluate(() => (window as unknown as { __pdfChunks?: string[] }).__pdfChunks || []);
    if (chunks.length > 0) break;
    await page.waitForTimeout(250);
  }
  const result = await page.evaluate(() => ({
    chunks: (window as unknown as { __pdfChunks?: string[] }).__pdfChunks || [],
    name: (window as unknown as { __pdfName?: string }).__pdfName || '',
  }));
  mkdirSync(OUT, { recursive: true });
  if (result.chunks.length === 0) {
    log('no PDF blob captured');
    return null;
  }
  const bytes = Buffer.from(result.chunks[0], 'base64');
  const path = join(OUT, name);
  writeFileSync(path, bytes);
  log(`saved PDF ${path} (${bytes.byteLength} bytes) as ${result.name}`);
  return path;
};

const certCheck = async () => {
  const { browser, context } = await launch();
  const { page, errors } = await openApp(context, true);
  await onboardToBoard(page, true);
  await replaceWithFixture(page, '11-long-accented-names.json');

  await clickIfVisible(page, /^Herd$/i);
  await page.waitForTimeout(1500);
  log('\nherd opened, accented animal clicked:', await clickIfVisible(page, /Bramblewood/));
  await page.waitForTimeout(1500);
  dump(page, 'accented animal page', 15);
  await shot(page, '30-accented-animal');

  log('birth cert clicked:', await clickIfVisible(page, /^Birth Cert$/i));
  await page.waitForTimeout(2000);
  const dialogText = clean(await page.locator('[role="dialog"]').first().textContent().catch(() => null));
  log('birth cert dialog:', dialogText.slice(0, 700));
  await shot(page, '31-birth-cert-preview');

  // The preview document itself is the print output.
  const preview = await page.evaluate(() => {
    const frame = document.querySelector('iframe');
    const doc = frame?.contentDocument;
    return doc ? doc.documentElement.outerHTML : '';
  });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'birth-cert-preview.html'), preview);
  log('preview html bytes:', preview.length);
  log('preview text:', clean(preview.replace(/<[^>]+>/g, ' ')).slice(0, 500));

  await capturePdf(page, /^Download \.PDF$/i, 'birth-cert-download.pdf');

  // The browser's own print of that same preview, for a side-by-side.
  const printPage = await context.newPage();
  await printPage.setContent(preview, { waitUntil: 'load' });
  await printPage.evaluate(() => document.fonts.ready);
  await printPage.pdf({
    path: join(OUT, 'birth-cert-print.pdf'),
    format: 'Letter',
    landscape: true,
    printBackground: true,
    preferCSSPageSize: true,
  });
  log('print PDF written');

  log('\npage errors:', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
};

const vaultCheck = async () => {
  const { browser, context } = await launch();
  const { page, errors } = await openApp(context, true);
  await onboardToBoard(page, true);
  await replaceWithFixture(page, '21-one-photo.json');
  await clickIfVisible(page, /^Herd$/i);
  await page.waitForTimeout(1200);
  log('\nphoto herd:', clean(await page.textContent('body')).slice(0, 300));

  await clickIfVisible(page, /^Dashboard$/i);
  await page.waitForTimeout(1200);
  log('save to vault clicked:', await clickIfVisible(page, /Save to Vault/i));
  await page.waitForTimeout(3500);

  await replaceWithFixture(page, '11-long-accented-names.json');
  await clickIfVisible(page, /^Herd$/i);
  await page.waitForTimeout(1200);
  log('\nherd before restore:', clean(await page.textContent('body')).slice(0, 260));

  // Find the vault panel and restore the snapshot.
  const opened = await clickIfVisible(page, /Open Backups|Backups/i);
  log('vault opened:', opened);
  await page.waitForTimeout(1500);
  dump(page, 'vault panel', 25);
  const restore = page.getByRole('button', { name: /^Restore$/ }).first();
  log('restore trigger count:', await restore.count());
  await restore.click({ timeout: 4000 }).catch((err) => log('restore click:', err.message));
  await page.waitForTimeout(500);
  log('confirm clicked:', await clickIfVisible(page, /^Confirm Restore$/i));
  await page.waitForTimeout(5000);
  log('\nafter restore body:', clean(await page.textContent('body')).slice(0, 500));
  await shot(page, '40-after-vault-restore');

  await clickIfVisible(page, /^Herd$/i);
  await page.waitForTimeout(1500);
  log('\nherd after restore:', clean(await page.textContent('body')).slice(0, 400));
  await shot(page, '41-herd-after-vault-restore');

  await clickIfVisible(page, /Edge Photo Doe/);
  await page.waitForTimeout(1500);
  log('\nanimal after restore:', clean(await page.textContent('body')).slice(0, 600));
  await shot(page, '42-photo-after-restore');

  await clickIfVisible(page, /^Breeding$/i);
  await page.waitForTimeout(1500);
  log('\nbreeding after restore:', clean(await page.textContent('body')).slice(0, 400));
  await shot(page, '43-breeding-after-restore');

  log('\npage errors:', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
};

const emptyActions = async () => {
  const { browser, context } = await launch();
  const { page, errors } = await openApp(context, false);
  await onboardToBoard(page, false);
  log('downloads accepted:', true);
  const downloads: string[] = [];
  page.on('download', (d) => downloads.push(d.suggestedFilename()));

  // Herd: the first action on an empty herd opens the animal editor.
  await clickIfVisible(page, /^Herd$/i);
  await page.waitForTimeout(1200);
  log('\nadd animal clicked:', await clickIfVisible(page, /Register First Rabbit/i));
  await page.waitForTimeout(1500);
  dump(page, 'empty herd: add animal form', 15);
  await shot(page, '20-empty-add-animal');
  await page.keyboard.press('Escape').catch(() => undefined);
  await page.waitForTimeout(600);

  // Pedigree: the blank template is the only action on an empty herd.
  await clickIfVisible(page, /^Pedigree$/i);
  await page.waitForTimeout(1200);
  log('\nblank template clicked:', await clickIfVisible(page, /Print \/ Export Blank Pedigree Template/i));
  await page.waitForTimeout(2000);
  dump(page, 'empty pedigree: blank template', 12);
  await shot(page, '21-empty-blank-template');
  await page.keyboard.press('Escape').catch(() => undefined);
  await page.waitForTimeout(600);

  // Breeding: logging a pairing with no animals must give a sentence, not silence.
  await clickIfVisible(page, /^Breeding$/i);
  await page.waitForTimeout(1200);
  log('\nlog breeding clicked:', await clickIfVisible(page, /^Log Rabbit Breeding$/i));
  await page.waitForTimeout(1500);
  const breedingText = clean(await page.textContent('body'));
  log('breeding empty result:', breedingText.slice(breedingText.indexOf('Logger'), breedingText.indexOf('Logger') + 500));
  await shot(page, '22-empty-log-breeding');

  // Import / Export: an empty export must say what it wrote, not fail in silence.
  await page.locator('[aria-label="More actions"]').first().click().catch(() => undefined);
  await page.waitForTimeout(600);
  const opened =
    (await clickIfVisible(page, /^Import \/ Export Hub$/i)) ||
    (await clickIfVisible(page, /Open Import \/ Export Hub/i));
  log('\nimport/export opened:', opened);
  await page.waitForTimeout(1200);
  log('empty backup clicked:', await clickIfVisible(page, /Timestamped Full Backup \(\.JSON\)/i));
  await page.waitForTimeout(3500);
  log('empty backup toast:', clean(await page.textContent('body')).slice(0, 700));
  log('downloads:', JSON.stringify(downloads));
  await shot(page, '23-empty-backup');

  // Settings on a brand new workspace.
  await page.getByRole('button', { name: /^Settings$/ }).first().click().catch(() => undefined);
  await page.waitForTimeout(1500);
  dump(page, 'empty settings', 12);
  await shot(page, '24-empty-settings');

  log('\npage errors:', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
};

const run = async () => {
  if (MODE === '--empty') return emptyWalk();
  if (MODE === '--empty-actions') return emptyActions();
  if (MODE === '--cert') return certCheck();
  if (MODE === '--vault') return vaultCheck();
  return firstDay();
};

void run();
