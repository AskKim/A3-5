/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two test files check the same kind of rule — "the shared engine code must not
 * name Pedigree words, must not reach up into the app, and must not loop back on itself". The file
 * lists and the word list they use live here, so the framework test and the app test cannot drift
 * apart: one list, two readers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `scripts/lib/architecture-scan.ts` — the file walker and the three file lists the architecture tests
 * share (`EXTRACTABLE_CORE_FILES`, `PURE_ZERO_DOM_CORE_FILES`, `PURE_EXTRACTABLE_UI_UTILS`) plus the
 * `DOMAIN_TERM_SCANNER_RE` word list. It reads the tree at call time, not at import time, so a test
 * sees the files that exist when it runs.
 *
 * Split in P2 of `handoff-v4-package-shell-and-gate-split`: `src/engine/__tests__/frameworkArchitecture
 * .test.ts` holds the framework half, `src/domain/__tests__/modularLayerArchitecture.test.ts` keeps the
 * Pedigree half. Both import from here, and nothing in this module may import the app or the domain.
 */

import fs from 'node:fs';
import path from 'node:path';

export const ROOT_DIR = process.cwd();

/** Every non-test `.ts`/`.tsx` file under `relDir`, sorted. Test folders and build output are skipped. */
export function walkNonTestTsFiles(relDir: string): string[] {
  const absDir = path.join(ROOT_DIR, relDir);
  if (!fs.existsSync(absDir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const childRel = path.posix.join(relDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }
      results.push(...walkNonTestTsFiles(childRel));
    } else if (
      entry.isFile() &&
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.test\.(ts|tsx)$/.test(entry.name)
    ) {
      results.push(childRel);
    }
  }
  return results.sort();
}

// Singular *and* plural, plus the species and housing words a leak is most likely to use.
// `does`, `ram`, `kid` and `stable` are deliberately absent: each is an ordinary English or
// computing word ("this does", RAM, stable sort) and would fail the scan on innocent code.
export const DOMAIN_TERM_SCANNER_RE =
  /\b(pedigree|livestock|animals?|rabbits?|rabbitry|bunn(y|ies)|hutch(es)?|coops?|poultry|chickens?|roosters?|hens?|pigs?|swine|sows?|boars?|cows?|cattle|bulls?|horses?|mares?|stallions?|foals?|donkeys?|mules?|lambs?|sheep|ewes?|goats?|pastures?|flocks?|herds?|kennels?|whelps?|farrowing|calv(es|ing)?|workspace|butchers?|carcass(es)?|meat|slaughter|tattoos?|sires?|dams?|litters?|breeds?|breeders?|breeding|fleece|wool|kindling|kindled|doe|bucks?)\b/i;

export const EXTRACTABLE_CORE_FILES: readonly string[] = Array.from(
  new Set([
    'src/engine/index.ts',
    'src/engine/binaryEncoding.ts',
    'src/engine/codecs/archiveAndCsvUtils.ts',
    ...walkNonTestTsFiles('src/engine/primitives'),
    ...walkNonTestTsFiles('src/engine/codecs'),
    ...walkNonTestTsFiles('src/engine/sync'),
    ...walkNonTestTsFiles('src/engine/bridge'),
    ...walkNonTestTsFiles('src/engine/storage'),
  ])
).sort();

export const PURE_ZERO_DOM_CORE_FILES: readonly string[] = Array.from(
  new Set([
    'src/engine/binaryEncoding.ts',
    'src/engine/codecs/archiveAndCsvUtils.ts',
    ...walkNonTestTsFiles('src/engine/primitives'),
    ...walkNonTestTsFiles('src/engine/codecs'),
    ...walkNonTestTsFiles('src/engine/sync'),
  ])
).sort();

export const PURE_EXTRACTABLE_UI_UTILS: readonly string[] = walkNonTestTsFiles('src/utils');
