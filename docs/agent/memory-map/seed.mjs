/**
 * PART 1 — FOR HUMANS: builds the browser profile the memory map measures from: a workspace of 427
 * animals, generated from the CSVs beside this file, no typing and no network.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `node docs/agent/memory-map/seed.mjs [--force]` writes `<scratch>/mm-seed`, where `<scratch>` is
 * `os.tmpdir()`. `measure.mjs` calls this when the seed is missing, so a clean checkout can run the
 * memory map without a hand-made profile. The folder is outside `src/`, `public/` and `dist/`, it is
 * not imported by the app, and it is rebuildable byte for byte from the committed CSVs.
 *
 * The seed is a persistent Chromium profile, because that is where the SQLite-on-OPFS workspace the
 * app builds lives. One onboarding, one CSV import, one assertion that the herd is the 300 active the
 * CSVs describe; `measure.mjs` then copies this folder per width so every run starts from the same
 * workspace.
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');
export const SCRATCH = tmpdir();
export const SEED = join(SCRATCH, 'mm-seed');
export const BASE = 'http://127.0.0.1:3001/';
const HERD_CSV = join(here, 'herd-large-427.csv');
const FORCE = process.argv.includes('--force');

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

const page = {};

/** Onboard a fresh workspace and import the seeded herd, then assert the counts the steps rely on. */
async function buildSeed() {
  rmSync(SEED, { recursive: true, force: true });
  mkdirSync(SEED, { recursive: true });
  const context = await chromium.launchPersistentContext(SEED, {
    headless: true,
    viewport: { width: 1280, height: 900 },
    args: ['--enable-precise-memory-info'],
    env: browserEnv(),
  });
  page.context = context;
  const first = context.pages()[0] ?? (await context.newPage());
  await first.goto(BASE, { waitUntil: 'domcontentloaded' });
  await first.waitForTimeout(6000);

  const close = first.getByRole('button', { name: /Close device capability notice/i });
  if (await close.count()) await close.first().click().catch(() => {});
  const name = first.getByRole('textbox', { name: 'Name' });
  await name.fill('Memory Map Seed', { timeout: 20000 });
  await first.getByRole('button', { name: /^Continue$/ }).first().click();
  await first.waitForTimeout(1200);
  await first.locator('input[type="checkbox"]').first().check();
  await first.getByRole('button', { name: /^Continue$/ }).first().click();
  await first.waitForTimeout(1200);
  const radios = first.locator('input[type="radio"]');
  if ((await radios.count()) >= 1) await radios.first().check({ force: true });
  await first.getByRole('button', { name: /Finish setup/i }).first().click();
  await first.waitForTimeout(8000);

  await first.goto(`${BASE}import-export/`, { waitUntil: 'domcontentloaded' });
  await first.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  await first.waitForTimeout(6000);
  // The hub is one long page of sections, so the import control is found by its own words rather than
  // by a position. Two attempts: a slow first paint under load must not fail the seed.
  const pickCsv = first.getByRole('button', { name: /Select (a )?CSV|Choose CSV/i }).first();
  let chooser = null;
  for (let attempt = 0; attempt < 2 && !chooser; attempt += 1) {
    await pickCsv.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    [chooser] = await Promise.all([
      first.waitForEvent('filechooser', { timeout: 60000 }).catch(() => null),
      pickCsv.click({ timeout: 30000 }).catch(() => {}),
    ]);
    if (!chooser) await first.waitForTimeout(2000);
  }
  if (!chooser) throw new Error('the Import / Export hub showed no "Select CSV" control at /import-export/');
  await chooser.setFiles(HERD_CSV);
  await first.waitForTimeout(8000);
  await first.getByRole('button', { name: /Merge \d+ Animals/i }).click({ timeout: 60000 });
  await first.waitForTimeout(15000);

  await first.goto(`${BASE}herd/`, { waitUntil: 'domcontentloaded' });
  await first.waitForTimeout(6000);
  // The CSVs describe 300 active records plus a 127-node ancestor tree, so this is the one number the
  // steps depend on: 300 active. A different number means the seed is not the data the map was read on.
  const text = await first.locator('main').innerText({ timeout: 15000 });
  const active = text.match(/Active \((\d+)\)/)?.[1];
  await context.close();
  if (active !== '300') {
    throw new Error(`the seeded workspace has ${active ?? 'no'} active animals; the CSVs describe 300`);
  }
  console.log(`[memory-map] seed built at ${SEED} (Active (${active}))`);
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
