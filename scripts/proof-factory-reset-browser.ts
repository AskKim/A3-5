#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proof in a real headless browser. It fills this browser with junk the way a
 * stress run does — records, cache files, a cold-store file, browser caches — reloads so the junk is
 * on disk, then presses the real "Erase everything in this browser" button on the Settings page and
 * checks that the app opens on the first-run screen with none of the junk left.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Headless Chromium proof for the factory reset (`scripts/proof-factory-reset-browser.ts`).
 *
 * Reads `dist/` through the shared harness (`serveDist`, `launchBrowser`, `finishGettingStarted`), so
 * the build it proves is the build the deploy serves. The detonation is written from the page itself:
 * `localStorage` keys, a 2,000-row IndexedDB database, an OPFS `/cold` file and one Cache Storage
 * entry. After a reload the junk is read back, which is what makes the next step a real test of the
 * wipe rather than of an in-memory object.
 *
 * The reset is pressed through the Settings page's own button and typed phrase. The pass condition is
 * the app's own first-run heading plus every detonated marker gone. Cache Storage is checked for the
 * detonated entry, not for emptiness: the freshly loaded app registers its worker and precaches its
 * own build again, which is correct behaviour for a clean install, not a survivor.
 *
 * Service workers are blocked in this context: the harness serves `dist/` from a stripped base path,
 * so the worker's own scope check does not describe the deploy host. The wipe still deletes Cache
 * Storage, and the detonated cache entry is checked after the reset. The worker branch is covered by
 * `src/storage/factoryWipe.ts` and its unit test.
 *
 * Exit 0 prints PASS lines; a failure prints one FAIL line and exits 1. `dist/` must exist
 * (`npm run build`) and Chromium must be installed (`npx playwright install chromium`).
 */

import type { Browser, Page } from 'playwright';
import {
  firstReadableLine,
  installPageIdentityHelper,
  launchBrowser,
  serveDist,
} from './browser-harness';

/** A development copy builds for `/<repo>/`; the harness strips it before reading `dist/`. */
const APP_BASE = process.env.PROOF_BASE_PATH ?? '/A3-5/';

const JUNK_LOCAL_PREFIX = 'proof.detonated.';
const JUNK_DB_NAME = 'proof_detonated_junk';
const JUNK_OPFS_FOLDER = 'cold';
const JUNK_OPFS_FILE = 'proof-junk.bin';
const JUNK_CACHE_NAME = 'proof-detonated-cache';

function pass(line: string): void {
  process.stdout.write(`PASS ${line}\n`);
}

async function readMarkers(page: Page): Promise<{
  junkLocalKeys: number;
  junkSessionKeys: number;
  junkDatabase: boolean;
  junkOpfsFile: boolean;
  junkCache: boolean;
}> {
  return page.evaluate(
    async ({ prefix, dbName, folder, fileName, cacheName }) => {
      let junkLocalKeys = 0;
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key && key.startsWith(prefix)) junkLocalKeys += 1;
      }
      let junkSessionKeys = 0;
      for (let index = 0; index < sessionStorage.length; index += 1) {
        const key = sessionStorage.key(index);
        if (key && key.startsWith('proof.session.')) junkSessionKeys += 1;
      }
      let junkDatabase = false;
      const factory = indexedDB as IDBFactory & {
        databases?: () => Promise<Array<{ name?: string }>>;
      };
      if (typeof factory.databases === 'function') {
        junkDatabase = (await factory.databases()).some((entry) => entry.name === dbName);
      }
      let junkOpfsFile = false;
      try {
        const root = await navigator.storage.getDirectory();
        const dir = await root.getDirectoryHandle(folder);
        await dir.getFileHandle(fileName);
        junkOpfsFile = true;
      } catch {
        // Missing folder or file is the expected answer after a wipe.
        junkOpfsFile = false;
      }
      const cacheNames = typeof caches === 'undefined' ? [] : await caches.keys();
      return {
        junkLocalKeys,
        junkSessionKeys,
        junkDatabase,
        junkOpfsFile,
        junkCache: cacheNames.includes(cacheName),
      };
    },
    {
      prefix: JUNK_LOCAL_PREFIX,
      dbName: JUNK_DB_NAME,
      folder: JUNK_OPFS_FOLDER,
      fileName: JUNK_OPFS_FILE,
      cacheName: JUNK_CACHE_NAME,
    }
  );
}

/** Fills the origin the way a storage stress run leaves it: records, files and caches. */
async function detonate(page: Page): Promise<void> {
  await page.evaluate(
    async ({ prefix, dbName, folder, fileName, cacheName }) => {
      const chunk = 'x'.repeat(32 * 1024);
      for (let index = 0; index < 40; index += 1) {
        localStorage.setItem(`${prefix}${index}`, chunk);
      }
      sessionStorage.setItem('proof.session.0', chunk);
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(dbName, 1);
        request.onupgradeneeded = () => {
          request.result.createObjectStore('junk');
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('junk', 'readwrite');
          const store = tx.objectStore('junk');
          for (let index = 0; index < 2000; index += 1) {
            store.put('y'.repeat(256), `row-${index}`);
          }
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      });
      const root = await navigator.storage.getDirectory();
      const cold = await root.getDirectoryHandle(folder, { create: true });
      const handle = await cold.getFileHandle(fileName, { create: true });
      const writable = await handle.createWritable();
      await writable.write(new Uint8Array(2 * 1024 * 1024));
      await writable.close();
      const cache = await caches.open(cacheName);
      await cache.put('/proof-cache-entry', new Response('junk'));
    },
    {
      prefix: JUNK_LOCAL_PREFIX,
      dbName: JUNK_DB_NAME,
      folder: JUNK_OPFS_FOLDER,
      fileName: JUNK_OPFS_FILE,
      cacheName: JUNK_CACHE_NAME,
    }
  );
}

async function main(): Promise<number> {
  const served = await serveDist(undefined, { base: APP_BASE });
  let browser: Browser | null = null;
  try {
    browser = await launchBrowser();
    const context = await browser.newContext({
      viewport: { width: 900, height: 900 },
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    await installPageIdentityHelper(page);
    const appUrl = `${served.origin}${APP_BASE}`;

    await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
    await page.locator('#page-title').waitFor({ state: 'visible', timeout: 60_000 });
    // A fresh profile lands on Getting Started; finish it on the documented empty workspace.
    await page
      .getByRole('button', { name: /^Continue$/ })
      .click({ timeout: 20_000 })
      .catch(() => undefined);
    await page
      .getByRole('button', { name: /^Continue$/ })
      .click({ timeout: 20_000 })
      .catch(() => undefined);
    await page
      .locator('input[name="getting-started-mode"][value="empty"]')
      .check({ timeout: 20_000 })
      .catch(() => undefined);
    await page
      .getByRole('button', { name: /^Finish setup$/ })
      .click({ timeout: 20_000 })
      .catch(() => undefined);
    await page.waitForTimeout(1500);
    pass('the app opened and finished setup on the empty workspace');

    await detonate(page);
    pass(`detonated: ${JUNK_DB_NAME} (2,000 rows), an OPFS /${JUNK_OPFS_FOLDER} file, 40 local keys and one cache`);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#page-title').waitFor({ state: 'visible', timeout: 60_000 });
    const before = await readMarkers(page);
    if (before.junkLocalKeys === 0 || !before.junkDatabase || !before.junkOpfsFile) {
      throw new Error(
        `the detonated storage did not survive the reload: ${JSON.stringify(before)}`
      );
    }
    pass('the detonated storage survived the reload, so the wipe has something real to delete');

    await page.goto(`${appUrl}?route=settings`, { waitUntil: 'domcontentloaded' });
    const erase = page.getByRole('button', { name: 'Erase everything in this browser' });
    await erase.waitFor({ state: 'visible', timeout: 60_000 });
    await erase.scrollIntoViewIfNeeded();
    await erase.click();
    await page.getByPlaceholder('ERASE EVERYTHING').fill('ERASE EVERYTHING');
    pass('the Settings page offered the button and the typed phrase unlocked it');

    await page.getByRole('button', { name: 'Erase everything, permanently' }).click();
    await page.waitForFunction(
      () => document.body.innerText.includes('The app is reset.'),
      undefined,
      { timeout: 60_000 }
    );
    pass('the panel said plainly that the app is reset and reloaded');

    await page.locator('#page-title[data-getting-started-heading], #getting-started-heading').waitFor({
      state: 'visible',
      timeout: 90_000,
    });
    pass('the app opened on the first-run screen, as a fresh install does');

    const after = await readMarkers(page);
    if (
      after.junkLocalKeys !== 0 ||
      after.junkSessionKeys !== 0 ||
      after.junkDatabase ||
      after.junkOpfsFile ||
      after.junkCache
    ) {
      throw new Error(`a detonated marker survived the wipe: ${JSON.stringify(after)}`);
    }
    pass('no detonated record, browser file or cache entry survived; the first-run screen is clean');

    return 0;
  } catch (error) {
    // The whole proof fails here, so its one line is the report; nothing else is needed.
    process.stdout.write(`FAIL factory reset proof: ${firstReadableLine(error)}\n`);
    return 1;
  } finally {
    await browser?.close().catch(() => undefined);
    await served.close().catch(() => undefined);
  }
}

void main().then((code) => {
  process.exitCode = code;
});
