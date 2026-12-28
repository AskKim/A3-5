#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when the storage place is called an archive again in source or docs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `cold-store-glossary` gate (`scripts/verify-cold-store.ts`).
 *
 * `archived` is a state of an animal record; the cold store is where offloaded data sits. The rename
 * that split the two words holds only while nothing types the old storage language back in, so this
 * gate walks tracked files (`git ls-files`, so an untracked draft cannot slip past CI), applies the
 * rule in `src/domain/coldStoreGlossary.ts` and reports every hit with a `file:line`.
 *
 * Scope and exemptions (historical snapshots, the third-party OCR file, the rule's own source) live
 * in the rule module, where they are unit-tested. A backup ZIP may keep the word "archive": it is a
 * file format, not the cold store.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CHILD_PROCESS_MAX_BUFFER_BYTES } from './lib/processCommand';
import {
  COLD_STORE_GLOSSARY_RULE,
  findColdStoreWordHits,
  isColdStoreScanned,
} from '../src/domain/coldStoreGlossary';

interface ColdStoreHit {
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

const hits: ColdStoreHit[] = [];
let scannedFiles = 0;

for (const file of files) {
  if (!isColdStoreScanned(file)) continue;

  let buffer: Buffer;
  try {
    buffer = fs.readFileSync(path.join(root, file));
  } catch {
    // Best-effort: an unreadable tracked path is skipped.
    continue;
  }
  if (isBinary(buffer)) continue;
  scannedFiles += 1;

  for (const hit of findColdStoreWordHits(file, buffer.toString('utf8'))) {
    hits.push({ file, line: hit.line, text: hit.text });
  }
}

if (hits.length === 0) {
  console.log(
    `[cold-store-glossary] PASS — no archive word names the cold store in ${scannedFiles} tracked files.`
  );
  process.exit(0);
}

console.error(
  `[cold-store-glossary] FAIL — ${hits.length} place(s) still call the cold store an archive:`
);
for (const hit of hits) {
  console.error(`\n  ${hit.file}:${hit.line}`);
  console.error(`    ${hit.text}`);
}
console.error(
  `\n${COLD_STORE_GLOSSARY_RULE}\n` +
    'Rename the storage side to the cold store (OPFS `/cold`, `offloaded_cold_key`). ' +
    'Keep "archived" for the state of an animal record, and "archive" only for a backup ZIP.\n'
);
process.exit(1);
