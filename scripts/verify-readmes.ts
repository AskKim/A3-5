/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks every layer folder has a README and that it names the modules beside it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Folder README gate.
 *
 * A folder README is the only map a reuser has of a layer, and it rots silently: a module is added
 * and the README never mentions it, or a module is moved and the README keeps citing a path that no
 * longer exists. Nothing caught either, so `npm run verify:readmes` fails on:
 *
 *   1. a layer directory under `src/` with no README at all;
 *   2. a module in a documented folder (`*.ts` / `*.tsx`, tests excluded) its README never names;
 *   3. a `.ts` / `.tsx` file a README names that exists in no source folder in the repo.
 *
 * Numbered elisions in the `part-01.ts … part-05.ts` style are expanded, because the registry README
 * legitimately summarises five files that way, and `*.test.ts(x)` citations are ignored so a README
 * may still point a reader at a test that lives in another layer.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');

const MODULE_FILE = /\.tsx?$/;
const TEST_FILE = /\.(?:test|spec)\.tsx?$/;
const CITED_FILE = /([A-Za-z0-9_][A-Za-z0-9_.-]*\.tsx?)\b/g;
const ELISION =
  /([A-Za-z0-9_.-]*?)(\d+)\.(tsx?)[\s`]{0,12}(?:…|\.\.\.|–|—|~|to)[\s`]{0,12}([A-Za-z0-9_.-]*?)(\d+)\.\3/g;
const SKIP_DIR = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  '.next',
  'old',
  'import',
  'export',
  // Archive exports and hand-written docs are not source: a citation must name a file the build ships.
  'docs',
]);

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

function relative(full: string): string {
  return path.relative(ROOT, full).split(path.sep).join('/');
}

/** Every basename the source tree owns, so a citation can be checked against real files. */
function collectOwnedBasenames(): Set<string> {
  const owned = new Set<string>();
  for (const full of walk(ROOT)) owned.add(path.basename(full));
  return owned;
}

/** Expands `part-01.ts … part-05.ts` into every numbered name in the range. */
function expandElisions(text: string, into: Set<string>): void {
  for (const match of text.matchAll(ELISION)) {
    const [, prefix, rawStart, ext, prefix2, rawEnd] = match;
    if (prefix !== prefix2) continue;
    const start = Number(rawStart);
    const end = Number(rawEnd);
    if (!Number.isInteger(start) || !Number.isInteger(end)) continue;
    if (end < start || end - start > 50) continue;
    for (let value = start; value <= end; value += 1) {
      into.add(`${prefix}${String(value).padStart(rawStart.length, '0')}.${ext}`);
    }
  }
}

const problems: string[] = [];
const owned = collectOwnedBasenames();
const readmes = walk(SRC_DIR).filter((full) => path.basename(full) === 'README.md');

/** Every immediate `src/` directory is a layer, so every one of them must document itself. */
const layers = fs
  .readdirSync(SRC_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== '__tests__')
  .map((entry) => entry.name)
  .sort();

for (const layer of layers) {
  if (!fs.existsSync(path.join(SRC_DIR, layer, 'README.md'))) {
    problems.push(`src/${layer}/ is a layer with no README.md — every layer documents the modules it owns.`);
  }
}

// The root of `src/` is a layer too: it holds the boot entries and links every folder below it.
if (!fs.existsSync(path.join(SRC_DIR, 'README.md'))) {
  problems.push('src/README.md is missing — the source root documents the entry files and links every layer.');
}

for (const readme of readmes) {
  const folder = path.dirname(readme);
  const text = fs.readFileSync(readme, 'utf8');
  const named = new Set<string>();

  // A glob such as `*.test.ts` is a pattern, not a citation of a file named `test.ts`.
  for (const match of text.matchAll(CITED_FILE)) {
    if (typeof match.index === 'number' && text.slice(match.index - 2, match.index) === '*.') continue;
    named.add(match[1]);
  }
  expandElisions(text, named);

  const modules = fs
    .readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile() && MODULE_FILE.test(entry.name))
    .map((entry) => entry.name)
    .sort();

  for (const module of modules) {
    if (TEST_FILE.test(module) || named.has(module)) continue;
    problems.push(`${relative(path.join(folder, module))} is never named by ${relative(readme)}.`);
  }

  for (const citation of named) {
    if (TEST_FILE.test(citation)) continue;
    if (!owned.has(citation)) {
      problems.push(
        `${relative(readme)} names ${citation}, which exists in no folder the repo owns.`
      );
    }
  }
}

if (problems.length > 0) {
  console.error(`[verify:readmes] FAIL — ${problems.length} README drift(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `[verify:readmes] PASS — ${layers.length} layers documented; ${readmes.length} folder README(s) name every module in their folder.`
);
