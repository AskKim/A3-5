/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when `.github/structure.txt` and the real tree disagree. A file in
 * `.github/` or `.github/workflows/` with no line in the map is an error, and so is a map line that
 * names a `.github/` file or folder that no longer exists. A map that hides a file, or points at a
 * deleted one, sends the next reader to the wrong place.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Structure-map freshness gate (`scripts/verify-structure.ts`).
 *
 * `.github/structure.txt` is hand-maintained. Nothing read it, so it drifted: it listed ten
 * workflows and no `.github/repo-health.json` while the tree held forty-two and the file existed,
 * and the omission only surfaced when a reader compared the two by hand. This gate compares both
 * directions on every run.
 *
 * The comparison reads the tree's own lines: a line is a map entry only when it carries a `├──`
 * or `└──` marker, and the entry's name is the first token after that marker, with any trailing
 * ` <--` note removed. So prose above and below the tree cannot satisfy a file by mentioning it.
 * Nesting comes from the marker prefix (four characters per level), so each entry resolves to a
 * real path and a directory's name is not matched against a file somewhere else.
 *
 * What it checks:
 *   - every file directly in `.github/` (the map's own `structure.txt` included);
 *   - every file in `.github/workflows/` and `.github/instructions/`;
 *   - every map entry that resolves under `.github/` or `.github/workflows/` — file or folder —
 *     still exists on disk.
 *
 * Folders are checked only where the map lists one under `.github/` (`.github/workflows/` and
 * `.github/instructions/`). A missing folder is a stale line too: renaming a folder leaves the map
 * pointing at a path a reader cannot open.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const GITHUB_DIR = path.join(ROOT, '.github');
const WORKFLOWS_DIR = path.join(GITHUB_DIR, 'workflows');
const INSTRUCTIONS_DIR = path.join(GITHUB_DIR, 'instructions');
const STRUCTURE_PATH = path.join(GITHUB_DIR, 'structure.txt');

interface Entry {
  /** Name as written in the map, with any trailing `/` removed. */
  name: string;
  /** Whether the map wrote it with a trailing `/`. */
  isFolder: boolean;
  /** Path relative to the repository root, or `null` when the entry sits outside `.github/`. */
  relativePath: string | null;
}

/** One entry per map line that carries a tree marker, resolved through its nesting level. */
function listedEntries(text: string): Entry[] {
  const entries: Entry[] = [];
  const stack: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const marker = /^([│ ]*)[├└]── (.*)$/.exec(line);
    if (!marker) continue;
    const depth = marker[1].length / 4;
    const raw = marker[2]
      .replace(/\s*<--.*$/, '')
      .split(/\s+/)[0]
      .trim();
    if (raw === '') continue;
    const isFolder = raw.endsWith('/');
    const name = isFolder ? raw.slice(0, -1) : raw;
    stack.length = depth;
    const parents = stack.slice(0, depth);
    const relativePath = [...parents, name].join('/');
    stack.push(name);
    entries.push({
      name,
      isFolder,
      relativePath:
        relativePath === '.github' || relativePath.startsWith('.github/') ? relativePath : null,
    });
  }
  return entries;
}

/** Every regular file in one directory, sorted. */
function filesIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
}

if (!fs.existsSync(STRUCTURE_PATH)) {
  console.error('[verify:structure] FAIL — .github/structure.txt is missing.');
  process.exit(1);
}

const entries = listedEntries(fs.readFileSync(STRUCTURE_PATH, 'utf8'));
const listedNames = new Set(entries.map((entry) => entry.name));
const expected: { label: string; name: string }[] = [
  ...filesIn(GITHUB_DIR).map((name) => ({ label: `.github/${name}`, name })),
  ...filesIn(WORKFLOWS_DIR).map((name) => ({ label: `.github/workflows/${name}`, name })),
  ...filesIn(INSTRUCTIONS_DIR).map((name) => ({ label: `.github/instructions/${name}`, name })),
];

const missing = expected.filter((entry) => !listedNames.has(entry.name));
const stale = entries.filter(
  (entry) => entry.relativePath !== null && !fs.existsSync(path.join(ROOT, entry.relativePath))
);

if (missing.length === 0 && stale.length === 0) {
  console.log(
    `[verify:structure] PASS — .github/structure.txt names all ${expected.length} file(s) in .github/, .github/workflows/ and .github/instructions/, and every .github/ entry in it exists.`
  );
  process.exit(0);
}

if (missing.length > 0) {
  console.error(
    `[verify:structure] FAIL — .github/structure.txt does not name ${missing.length} file(s) that exist:`
  );
  for (const entry of missing) console.error(`  - ${entry.label}`);
  console.error(
    '\nAdd a tree line for each one under `.github/`, `.github/workflows/` or `.github/instructions/`.\n'
  );
}
if (stale.length > 0) {
  console.error(
    `[verify:structure] FAIL — .github/structure.txt names ${stale.length} .github/ ${stale.length === 1 ? 'entry' : 'entries'} that no longer exist:`
  );
  for (const entry of stale) console.error(`  - ${entry.relativePath}${entry.isFolder ? '/' : ''}`);
  console.error('\nDelete the stale tree line, or restore the file it names.\n');
}
process.exit(1);
