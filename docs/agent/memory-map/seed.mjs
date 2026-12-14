/**
 * PART 1 — FOR HUMANS: builds the browser profile the memory map measures from: a workspace of 427
 * animals, generated from the CSVs beside this file, with no typing, no click and no network.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `node docs/agent/memory-map/seed.mjs [--force]` writes `<scratch>/mm-seed`, where `<scratch>` is
 * `os.tmpdir()`. `measure.mjs` calls this when the seed is missing, so a clean checkout can run the
 * memory map without a hand-made profile. The folder is outside `src/`, `public/` and `dist/`, it is
 * not imported by the app, and it is rebuildable byte for byte from the committed CSVs.
 *
 * The seed is a persistent Chromium profile, because that is where the SQLite-on-OPFS workspace the
 * app builds lives. Two halves, both outside the app:
 *
 * 1. `buildSeedBackupJson()` runs `seed-backup.ts` in Node, which reads the CSVs through the app's
 *    own importer and writes the backup the app's own exporter writes.
 * 2. `writeSeedIntoStorage()` opens the app origin with its scripts blocked, so the app does not
 *    boot and does not write an empty workspace first, then writes the backup's JSON into the
 *    record a real Restore leaves: IndexedDB `pedigree_local_db` → `sqlite_files` →
 *    `pedigree_fallback_json`. On the next load the keeper build's own boot recovery
 *    (`findRecoveredBackupSnapshot`) reads that record and builds its SQLite image itself.
 *
 * Proof of that stored form, from one real Restore / Replace of this same file on the keeper build
 * at 390 and 1280: OPFS `db/pedigree_master.sqlite` becomes 561,152 B of `SQLite format 3`, and
 * IndexedDB `pedigree_local_db` → `sqlite_files` holds `pedigree_fallback_json` (a structured-clone
 * object, 427 animals, 512,931 B of JSON text) beside `pedigree_write_epoch`; the rolling backup
 * store holds one snapshot of the same herd. Nothing in the app changes: the harness writes the
 * record; the keeper boot reads it.
 */
import { chromium } from 'playwright';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');
export const SCRATCH = tmpdir();
export const SEED = join(SCRATCH, 'mm-seed');
export const SEED_BACKUP = join(SEED, 'seed-backup.json');
export const BASE = 'http://127.0.0.1:3001/';
const HERD_CSV = join(here, 'herd-large-427.csv');
const FORCE = process.argv.includes('--force');

/** The two storage names a real restore writes; kept here because the harness writes them. */
const IDB_DB_NAME = 'pedigree_local_db';
const IDB_STORE_NAME = 'sqlite_files';
const IDB_FALLBACK_SNAPSHOT_KEY = 'pedigree_fallback_json';

/**
 * Chromium's system libraries live under the home folder on a rootless machine
 * (`scripts/setup-browser-libs.sh`, which says no variable needs setting because `browser-harness.ts`
 * reads them itself). This script is plain Node, so it sets the one variable itself when that folder
 * is there — the same folder, the same libraries, nothing system-wide.
 */
export function browserEnv() {
  const libs = join(homedir(), '.local', 'pw-libs', 'usr', 'lib', 'x86_64-linux-gnu');
  const env = { ...process.env };
  if (existsSync(libs) && !(env.LD_LIBRARY_PATH ?? '').includes(libs)) {
    env.LD_LIBRARY_PATH = env.LD_LIBRARY_PATH ? `${libs}:${env.LD_LIBRARY_PATH}` : libs;
  }
  return env;
}

/** Start the keeper build's static server on 3001, or reuse one that already answers. */
export async function startServer() {
  const alive = await fetch(BASE, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok).catch(() => false);
  if (alive) return { stop: () => {}, started: false };
  if (!existsSync(join(root, 'dist', 'index.html'))) {
    throw new Error('dist/ is missing — run `npm run build` (keeper, base /) before the memory map');
  }
  const child = spawn('npx', ['vite', 'preview', '--port', '3001', '--strictPort', '--host', '127.0.0.1'], {
    cwd: root,
    stdio: 'ignore',
  });
  for (let attempt = 0; attempt < 60; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const up = await fetch(BASE, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok).catch(() => false);
    if (up) return { stop: () => child.kill('SIGTERM'), started: true };
  }
  child.kill('SIGTERM');
  throw new Error('the keeper build did not answer on http://127.0.0.1:3001/');
}

/** Run `seed-backup.ts` in Node: the CSVs go in through the app's importer, one backup JSON comes out. */
export function buildSeedBackupJson(target = SEED_BACKUP) {
  mkdirSync(dirname(target), { recursive: true });
  execFileSync('npx', ['tsx', join(here, 'seed-backup.ts'), target], {
    cwd: root,
    stdio: 'inherit',
    env: browserEnv(),
  });
  if (!existsSync(target)) throw new Error(`the seed backup was not written to ${target}`);
  return target;
}

/**
 * Writes the backup's JSON into the app's own fallback record on the app origin, then loads the app
 * normally. The first load runs with every script blocked so the app cannot seed an empty workspace
 * over the record before it is written; after that the keeper build boots and restores by itself.
 */
export async function writeSeedIntoStorage(context, jsonPath = SEED_BACKUP) {
  const page = context.pages()[0] ?? (await context.newPage());
  const blockScripts = (route) => {
    const request = route.request();
    if (request.resourceType() === 'script') return route.abort();
    return route.continue();
  };
  await page.route('**/*', blockScripts);
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const jsonText = readFileSync(jsonPath, 'utf8');
  const written = await page.evaluate(
    async ({ dbName, storeName, key, text }) => {
      const snapshot = JSON.parse(text);
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(dbName, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(storeName)) req.result.createObjectStore(storeName);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(snapshot, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      const readBack = await new Promise((resolve, reject) => {
        const req = indexedDB.open(dbName, 1);
        req.onsuccess = () => {
          const tx = req.result.transaction(storeName, 'readonly');
          const get = tx.objectStore(storeName).get(key);
          get.onsuccess = () => {
            req.result.close();
            resolve(get.result);
          };
          get.onerror = () => reject(get.error);
        };
        req.onerror = () => reject(req.error);
      });
      return {
        animals: Array.isArray(readBack?.animals) ? readBack.animals.length : 0,
        bytes: text.length,
      };
    },
    { dbName: IDB_DB_NAME, storeName: IDB_STORE_NAME, key: IDB_FALLBACK_SNAPSHOT_KEY, text: jsonText }
  );
  await page.unroute('**/*', blockScripts);
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(9000);
  return { page, written };
}

/** Onboard nothing: write the seed into storage, let the keeper build open it, and prove the counts. */
async function buildSeed() {
  rmSync(SEED, { recursive: true, force: true });
  mkdirSync(SEED, { recursive: true });
  buildSeedBackupJson();
  const context = await chromium.launchPersistentContext(SEED, {
    headless: true,
    viewport: { width: 1280, height: 900 },
    args: ['--enable-precise-memory-info'],
    env: browserEnv(),
  });
  const { page, written } = await writeSeedIntoStorage(context);
  await page.goto(`${BASE}herd/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(6000);
  // The CSVs describe 300 active records plus a 127-node ancestor tree, so this is the one number the
  // steps depend on: 300 active. A different number means the seed is not the data the map was read on.
  const text = await page.locator('main').innerText({ timeout: 15000 });
  const active = text.match(/Active \((\d+)\)/)?.[1];
  const stored = await page.evaluate(async () => {
    try {
      const dir = await navigator.storage.getDirectory();
      const dbDir = await dir.getDirectoryHandle('db');
      const file = await (await dbDir.getFileHandle('pedigree_master.sqlite')).getFile();
      const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      return { bytes: file.size, head: new TextDecoder().decode(head).replace(/\0/g, '') };
    } catch (error) {
      return { error: String(error) };
    }
  });
  await context.close();
  if (active !== '300') {
    throw new Error(`the seeded workspace has ${active ?? 'no'} active animals; the CSVs describe 300`);
  }
  if (stored.error || !/SQLite format 3/.test(stored.head ?? '')) {
    throw new Error(
      `the keeper build did not build its SQLite image from the written record: ${JSON.stringify(stored)}`
    );
  }
  console.log(
    `[memory-map] seed built at ${SEED} — wrote ${written.bytes} B / ${written.animals} animals into ` +
      `IndexedDB ${IDB_DB_NAME}.${IDB_STORE_NAME}.${IDB_FALLBACK_SNAPSHOT_KEY}; keeper boot wrote ` +
      `/db/pedigree_master.sqlite ${stored.bytes} B (Active (${active}))`
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = await startServer();
  try {
    if (FORCE || !existsSync(SEED)) await buildSeed();
    else console.log(`[memory-map] seed already at ${SEED} (pass --force to rebuild)`);
  } finally {
    server.stop();
  }
}

export { buildSeed, HERD_CSV };
