/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Our import samples were written here by hand, yet one of them was read as a
 * real Evans export. This check keeps the label on them. It fails when a file in the import-samples
 * folder has no row on that folder's README saying where it came from, when a row names a file that is
 * not there, and when the README loses the sentence that none of these files came out of real software.
 * It runs with the normal gates, so a landing cannot slip past it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Fixtures verifier (`scripts/verify-fixtures.ts`) — proves defect FX-1: a sample file that no page
 * labels, so a reader takes it for a real export from Evans Software or Everbreed.
 *
 * Read-only and cheap: one directory listing and one page read, no build, no `dist/`. Both the English
 * sentence and the README are the source of truth; there is no second list to drift.
 *
 * Fails on: the origin sentence missing from the README; a sample with no README row; a row with no
 * origin column; a row that names a file the folder does not hold; an empty folder.
 */

import { readdirSync, readFileSync } from 'node:fs';

const DIR = 'docs/fixtures/import-samples';
const README = `${DIR}/README.md`;

/** The one sentence that says the samples are ours. Every sample page must keep it word for word. */
const ORIGIN_SENTENCE =
  'None of these files has ever come out of Evans Software or Everbreed, or any other real software.';

/** One `| \`file\` | who made it | what it is |` row from the README's table. */
const TABLE_ROW = /^\|\s*`([^`]+)`\s*\|\s*([^|]*?)\s*\|/;

const readme = readFileSync(README, 'utf8');
const sampleFiles = readdirSync(DIR)
  .filter((name) => name !== 'README.md' && !name.startsWith('.'))
  .sort();

const listed = new Map<string, string>();
for (const line of readme.split('\n')) {
  const match = TABLE_ROW.exec(line.trim());
  if (match) listed.set(match[1], match[2]);
}

const failures: string[] = [];

if (!readme.includes(ORIGIN_SENTENCE)) {
  failures.push(
    `${README}: the origin sentence is missing. Put this line back, word for word: "${ORIGIN_SENTENCE}"`
  );
}

if (sampleFiles.length === 0) {
  failures.push(`${DIR}: no sample file is here. The reader tests need one, and the label needs the file.`);
}

for (const file of sampleFiles) {
  const origin = listed.get(file);
  if (origin === undefined) {
    failures.push(
      `${file}: no row in ${README}. Add a row saying who made it and what it is, and say it is not a real export.`
    );
  } else if (origin.length === 0) {
    failures.push(`${file}: its row in ${README} does not say where it came from. Fill the "Who made it" column.`);
  }
}

for (const file of listed.keys()) {
  if (!sampleFiles.includes(file)) {
    failures.push(`${file}: listed in ${README} but not in ${DIR}. Remove the row or restore the file.`);
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`[verify:fixtures] FAIL ${failure}`);
  console.error(
    `[verify:fixtures] FAIL — ${failures.length} fixture label problem(s). The page is ${README}.`
  );
  process.exit(1);
}

console.log(
  `[verify:fixtures] PASS — ${sampleFiles.length} sample(s) are listed in ${README} with their origin, and the page still says none of them came from real software.`
);
