/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pre-rename brand gate.
 *
 * The app was renamed once, and the old two-word name kept reappearing long after the display
 * rename: in a database alias, a format-tag prefix, a vault tag, an OCR header pattern, a P2P
 * comment and 3.6 MB of archived AI Studio exports. Every one was found by hand, after the fact.
 * A string that has already been swept out of the tree twice should not rely on a third manual
 * sweep, so this gate fails the build when it comes back:
 *
 *   1. anywhere in any tracked file — text or binary, including image metadata — in any spelling:
 *      spaced, hyphenated, underscored or joined;
 *   2. anywhere in a tracked path, in either word order;
 *   3. as the bare word on a brand surface, where "community" has no ordinary-language reason to
 *      appear at all (the entry HTML, package metadata, store listing, About/Help copy).
 *
 * Ordinary uses of the word are deliberately out of scope: the GPL text, GitHub community-ops
 * workflows, the feed-watch directory entry, community-service project notes and the SQLite
 * column named after them are all legitimate, and the registry entries quote the word in their
 * own forbidden-substring guards. Only the name, not the word, is forbidden.
 *
 * Assets are checked at byte level, so a stray text chunk or EXIF comment is caught too; rendered
 * pixels are not, because a screenshot of the old UI has to be looked at, not grepped.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

/** This file necessarily spells the pattern out, so it cannot scan itself. */
const SELF = 'scripts/verify-brand.ts';

/**
 * The old name in every spelling that still reads as the name. The reversed order is only checked on
 * paths, where no prose can live: "pedigree community maintainers" in a document is ordinary English.
 */
const BRAND_PATTERN = /communit(?:y|ies)[\s._\-–—]*pedigree/i;
const PATH_BRAND_PATTERN = /communit(?:y|ies)[\s._\-–—]*pedigree|pedigree[\s._\-–—]*communit(?:y|ies)/i;

/** On these files the bare word is the regression, not just the full name. */
const BRAND_SURFACES = [
  'index.html',
  'package.json',
  'metadata.json',
  'README.md',
  'public/404.html',
  'fastlane/metadata/android/en-US/title.txt',
  'fastlane/metadata/android/en-US/short_description.txt',
  'fastlane/metadata/android/en-US/full_description.txt',
  'src/app/pedigreeAppConfig.ts',
  'src/components/AboutModal.tsx',
];

const BARE_WORD = /communit/i;

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'coverage', '.next']);

function trackedFiles(): string[] {
  try {
    return execFileSync('git', ['ls-files', '-z'], {
      cwd: ROOT,
      maxBuffer: 64 * 1024 * 1024,
    })
      .toString('utf8')
      .split('\0')
      .filter(Boolean);
  } catch {
    return [];
  }
}

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

function relative(full: string): string {
  return path.relative(ROOT, full).split(path.sep).join('/');
}

function locate(rel: string, pattern: RegExp, violations: string[], read: string): void {
  const lines = read.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    if (pattern.test(lines[index])) {
      violations.push(`${rel}:${index + 1}: ${lines[index].trim().slice(0, 120)}`);
    }
  }
}

const violations: string[] = [];

const candidates = trackedFiles();
const files = (candidates.length > 0 ? candidates : walk(ROOT).map(relative))
  .filter((rel) => fs.existsSync(path.join(ROOT, rel)))
  .sort();

let binaries = 0;
for (const rel of files) {
  if (rel === SELF) continue;
  if (PATH_BRAND_PATTERN.test(rel)) violations.push(`${rel}: path`);

  // latin1 keeps every byte in one character, so this reads text and binary alike: a brand string
  // in a PNG text chunk, a jar comment or a lockfile is caught the same way as a source line.
  const bytes = fs.readFileSync(path.join(ROOT, rel));
  if (bytes.includes(0)) binaries += 1;
  locate(rel, BRAND_PATTERN, violations, bytes.toString('latin1'));
}

for (const rel of BRAND_SURFACES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    violations.push(`${rel}: brand surface is missing — update BRAND_SURFACES with the new path`);
    continue;
  }
  locate(rel, BARE_WORD, violations, fs.readFileSync(full, 'latin1'));
}

console.log(
  `[verify:brand] Checked ${files.length} tracked file(s) (${binaries} binary) and ${BRAND_SURFACES.length} brand surface(s).`
);

if (violations.length > 0) {
  for (const violation of violations) console.error(`[verify:brand] ${violation}`);
  console.error(
    `[verify:brand] FAIL — ${violations.length} pre-rename brand hit(s). Use the current name, not the old one.`
  );
  process.exit(1);
}

console.log(
  '[verify:brand] PASS — no pre-rename brand in any tracked path or file, and no bare "community" on a brand surface.'
);
