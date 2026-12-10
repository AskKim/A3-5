/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when `.github/structure.txt` no longer names every file in
 * `.github/` and `.github/workflows/`. The file is the map a new agent reads to find a workflow
 * or a config file, so a missing line sends it looking for something the map says is not there.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Structure-map freshness gate (`scripts/verify-structure.ts`).
 *
 * `.github/structure.txt` is hand-maintained. Nothing read it, so it drifted: it listed ten
 * workflows and no `.github/repo-health.json` while the tree held forty-two and the file existed,
 * and the omission only surfaced when a reader compared the two by hand. This gate compares them
 * on every run.
 *
 * The comparison reads the tree's own lines: a line is a map entry only when it carries a `├──`
 * or `└──` marker, and the entry's name is the first token after that marker, with any trailing
 * ` <--` note removed. So prose above and below the tree cannot satisfy a file by mentioning it.
 *
 * What it checks:
 *   - every file directly in `.github/` (the map's own `structure.txt` included);
 *   - every file in `.github/workflows/`.
 *
 * A directory is not checked, because the map names directories only where a reader needs them.
 * Files are matched by base name, so a file that moves inside `.github/` would still be listed —
 * the check is that the name is findable, not that its path is exact.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const GITHUB_DIR = path.join(ROOT, '.github');
const WORKFLOWS_DIR = path.join(GITHUB_DIR, 'workflows');
const STRUCTURE_PATH = path.join(GITHUB_DIR, 'structure.txt');

/** One entry per map line that carries a tree marker, as the name written after it. */
function listedNames(text: string): Set<string> {
  const names = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    const marker = /[├└]──\s+(\S+)/.exec(line);
    if (!marker) continue;
    names.add(marker[1]);
  }
  return names;
}

/** Every regular file in one directory, sorted, as `path`-relative entries. */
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

const names = listedNames(fs.readFileSync(STRUCTURE_PATH, 'utf8'));
const expected: { label: string; name: string }[] = [
  ...filesIn(GITHUB_DIR).map((name) => ({ label: `.github/${name}`, name })),
  ...filesIn(WORKFLOWS_DIR).map((name) => ({ label: `.github/workflows/${name}`, name })),
];

const missing = expected.filter((entry) => !names.has(entry.name));

if (missing.length === 0) {
  console.log(
    `[verify:structure] PASS — .github/structure.txt names all ${expected.length} file(s) in .github/ and .github/workflows/.`
  );
  process.exit(0);
}

console.error(
  `[verify:structure] FAIL — .github/structure.txt does not name ${missing.length} file(s) that exist:`
);
for (const entry of missing) console.error(`  - ${entry.label}`);
console.error(
  '\nAdd a tree line for each one under `.github/` or `.github/workflows/`, with a short `<--` note when the name alone does not say what the file is for.\n'
);
process.exit(1);
