/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tells IndexNow which pages just changed, so Bing and its partners re-crawl
 * them. Run by hand after publishing; it never runs in a deploy workflow.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Manual IndexNow Ping (`npm run indexnow`).
 *
 * IndexNow is a push notification, not a publishing step: nothing here may be wired into
 * `deploy-pages.yml` or `release.yml`, and this script never touches the live branch. It reads the
 * built sitemap, so the URLs it submits are exactly the URLs the site advertises, and it needs two
 * environment values — `INDEXNOW_KEY` and `INDEXNOW_HOST` — that live only in the operator's shell
 * or repository secrets, never in the tree.
 *
 * Usage:
 *   INDEXNOW_KEY=… INDEXNOW_HOST=askkim.github.io npm run indexnow [-- --dist=dist] [-- --dry-run]
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

function readArg(name) {
  const prefix = `--${name}=`;
  const match = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  return match?.slice(prefix.length);
}

function readFlag(name) {
  return process.argv.slice(2).includes(`--${name}`);
}

function main() {
  const key = (process.env.INDEXNOW_KEY ?? '').trim();
  const host = (process.env.INDEXNOW_HOST ?? '').trim();
  if (!key || !host) {
    console.error(
      '[indexnow] BLOCKED — set INDEXNOW_KEY and INDEXNOW_HOST in the environment. Nothing is submitted.'
    );
    process.exit(2);
  }

  const distDir = path.resolve(readArg('dist') ?? 'dist');
  const sitemap = readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((match) => match[1]);
  if (urls.length === 0) {
    console.error('[indexnow] BLOCKED — the built sitemap lists no URLs.');
    process.exit(2);
  }

  const payload = {
    host,
    key,
    keyLocation: `https://${host}/${key}.txt`,
    urlList: urls,
  };

  if (readFlag('dry-run')) {
    console.log(`[indexnow] DRY RUN — would submit ${urls.length} URL(s) for ${host}.`);
    return;
  }

  return fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  }).then(async (response) => {
    if (!response.ok) {
      console.error(`[indexnow] FAIL — IndexNow answered HTTP ${response.status}.`);
      process.exitCode = 1;
      return;
    }
    console.log(`[indexnow] PASS — submitted ${urls.length} URL(s) for ${host}.`);
  });
}

await main();
