// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the worker that actually ships, not a stand-in: after `npm run build` this
 * proves the offline worker waits for the page to ask it to take over, claims the page when it activates,
 * and lists only files this build emitted — so the page decides when a reload lands on the new build.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Built service worker (`dist/sw.js`).
 *
 * `src/__tests__/serviceWorker.test.ts` drives `src/sw.ts` against stubbed worker globals, which is where
 * the behaviour lives; this file covers what the bundler makes of it. Workbox rewrites the install
 * listener and inlines the precache manifest, so a stub suite cannot catch a bundling regression (an
 * install handler dropped by tree-shaking, or a manifest carrying a previous build's chunk names).
 *
 * It is skipped when `dist/` has not been built yet — `verify:coverage` runs before `npm run build` —
 * and runs in the same command that builds, so the sandbox always exercises it once the build exists.
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const DIST = path.resolve(process.cwd(), 'dist');
const WORKER_PATH = path.join(DIST, 'sw.js');
const MANIFEST_PATH = path.join(DIST, 'build.json');

interface BuildManifest {
  readonly entry?: string;
  readonly commit?: string;
  readonly dev?: boolean;
}

const built = existsSync(WORKER_PATH) && existsSync(MANIFEST_PATH);
const suite = built ? describe : describe.skip;

suite('built service worker (dist/sw.js)', () => {
  const worker = built ? readFileSync(WORKER_PATH, 'utf8') : '';
  const manifest = built ? (JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as BuildManifest) : {};

  it('leaves a new worker waiting instead of taking control on install', () => {
    expect(worker).toContain('SKIP_WAITING');
    const install = /addEventListener\(\s*[`'"]install[`'"][\s\S]{0,120}?skipWaiting/.exec(worker);
    expect(install?.[0], 'a worker must not skip waiting on install; the page applies it after saves').toBeFalsy();
  });

  it('claims open pages when it activates', () => {
    expect(worker).toContain('clients.claim');
  });

  it('leaves the shell index.html without a service-worker registration script', () => {
    const html = readFileSync(path.join(DIST, 'index.html'), 'utf8');
    expect(html).not.toMatch(/serviceWorker|registerSW|register-sw|sw\.js|virtual:pwa/i);
  });

  it('precaches only files this build emitted, and names the built entry', () => {
    const urls = [...worker.matchAll(/\{"revision":[^}]*?"url":"([^"]+)"/g)].map((match) => match[1]);
    expect(urls.length).toBeGreaterThan(0);

    for (const url of urls) {
      expect(existsSync(path.join(DIST, url)), `${url} is precached but was not emitted`).toBe(true);
    }

    const entries = urls.filter((url) => /^assets\/index-[\w-]+\.js$/.test(url));
    expect(entries).toEqual([manifest.entry]);
    expect(manifest.dev).toBe(false);
    expect(manifest.commit, 'the built manifest must name the commit it came from').toMatch(
      /^[0-9a-f]{7,40}(\+dirty)?$/
    );
  });
});
