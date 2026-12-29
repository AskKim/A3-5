/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Blocks the app's retired old name from creeping back into files.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Retired-brand spelling gate (`scripts/verify-naming.ts`).
 *
 * IMP-257 moved the last storage keys, format tags, vault tag, OCR boilerplate and sync literals off
 * the pre-rename two-token brand. Nothing stopped a later edit from typing the old spelling back in:
 * an old database name, tag or host reintroduced the compatibility branch the rename had just
 * removed, and a copy-from hop would send new writes to a name the app no longer reads.
 *
 * The rule itself lives in `src/domain/namingPolicy.ts`, where its exemptions are unit-tested. This
 * script only walks tracked files (`git ls-files`, so an untracked draft cannot slip past CI by
 * staying local), skips binaries and reports every hit with a `file:line`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ARCHIVE_DIR, findRetiredBrandHits } from '../src/domain/namingPolicy';
import { CHILD_PROCESS_MAX_BUFFER_BYTES } from './lib/processCommand';

interface NamingHit {
  file: string;
  line: number;
  text: string;
}

const root = process.cwd();
const files = execFileSync('git', ['ls-files', '-z'], {
  cwd: root,
  maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
})
  .toString('utf8')
  .split('\0')
  .filter(Boolean);

const isBinary = (buffer: Buffer): boolean => {
  const limit = Math.min(buffer.length, 8192);
  for (let i = 0; i < limit; i += 1) {
    if (buffer[i] === 0) return true;
  }
  return false;
};

const hits: NamingHit[] = [];
let scannedFiles = 0;

for (const file of files) {
  if (file.startsWith(ARCHIVE_DIR)) continue;

  let buffer: Buffer;
  try {
    buffer = fs.readFileSync(path.join(root, file));
  } catch {
    // Best-effort cleanup/skip: unreadable tracked path is skipped.
    continue;
  }
  if (isBinary(buffer)) continue;
  scannedFiles += 1;

  for (const hit of findRetiredBrandHits(file, buffer.toString('utf8'))) {
    hits.push({ file, line: hit.line, text: hit.text });
  }
}

if (hits.length === 0) {
  console.log(
    `[verify:naming] PASS — no retired pre-rename brand spelling in ${scannedFiles} tracked files.`
  );
  process.exit(0);
}

console.error(
  `[verify:naming] FAIL — ${hits.length} retired pre-rename brand spelling occurrence(s) in tracked files:`
);
for (const hit of hits) {
  console.error(`\n  ${hit.file}:${hit.line}`);
  console.error(`    ${hit.text}`);
}
console.error(
  '\nUse the canonical `pedigree` token for identifiers, database names, tags, hosts and fixtures. ' +
    `Only \`${'docs/archive/'}\`, a forbiddenSubstrings declaration in the improvements registry and a ` +
    '`naming-gate: allow` line are exempt.\n'
);
process.exit(1);
