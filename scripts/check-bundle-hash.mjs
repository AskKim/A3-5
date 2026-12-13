#!/usr/bin/env node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the entry script a build really has, so a screen check can prove the
 * browser is running that build and not an older one from the worker's cache.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `node scripts/check-bundle-hash.mjs [dir]` reads `index.html` in `dir` (default `dist/`), finds the
 * entry chunk (`assets/index-*.js`), and prints its name with the first 12 hex of its sha256:
 *
 *   entry assets/index-BuMz3yu2.js sha256 9f3c1a2b7d4e
 *
 * Compare `assets/index-<hash>.js` with the script the page loads:
 *   page.evaluate(() => Array.from(document.scripts).map((s) => s.src).filter((s) => /assets\/index-/.test(s)))
 * A different name means an older bundle; reload once, then compare again before you measure.
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.argv[2] ?? 'dist');
const indexPath = path.join(dir, 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error(`No ${indexPath}. Run \`npm run build\` first, then copy dist/ to a fresh folder.`);
  process.exit(1);
}
const html = fs.readFileSync(indexPath, 'utf8');
const entry = /assets\/index-[A-Za-z0-9_-]+\.js/.exec(html)?.[0] ?? null;
if (entry === null) {
  console.error(`No assets/index-*.js entry in ${indexPath}; this is not a Vite build.`);
  process.exit(1);
}
const entryPath = path.join(dir, entry);
if (!fs.existsSync(entryPath)) {
  console.error(`index.html names ${entry} but ${entryPath} is missing; the folder is not a complete build.`);
  process.exit(1);
}
const digest = createHash('sha256').update(fs.readFileSync(entryPath)).digest('hex').slice(0, 12);
console.log(`entry ${entry} sha256 ${digest}`);
