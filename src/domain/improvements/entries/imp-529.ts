/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `HerdBossImporter.parse` was one 1,698-line method. It is now three lines that ask one runner for the import, and that runner names each pass.
 * PART 2 — FOR AI / DEVELOPERS: IMP-529, allocated from `claims/IMP-529.json` (claimToken below).
 *
 * `parse` used to hold the whole import: indexing, the animals/cages pass, Sire/Dam resolution,
 * the records pass, photo staging and the QA preview all shared one 1,698-line body and one set
 * of locals. `runHerdBossImport` now orchestrates `prepareHerdBossImport` (archive indexing and
 * every accumulator), `importPrimaryTables` (PASS 1), `resolveSireDamReferences` (PASS 2),
 * `importSecondaryRecords` (PASS 3) and `stagePhotosAndFinishImport` (photos, diagnostics and
 * the returned preview). The counters the passes share are exposed as getter/setter pairs so a
 * closure declared during preparation still feeds the final counts. No mapping, ordering,
 * message or row value changed: the four HerdBoss suites pass unchanged.
 */
import type { ImprovementEntry } from '../types';

export const IMP_529: ImprovementEntry = {
  id: 'IMP-529',
  claimToken: '76166221-1260-49dc-b42c-066d4566a88a',
  title: 'The HerdBoss Import Is One Runner Over Named Passes',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/importers/herdBossImporter.ts',
    'src/domain/improvements/entries/imp-529.ts',
    'src/domain/improvements/prose/imp-529.ts',
    'src/domain/improvements/claims/IMP-529.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/importers/herdBossImporter.ts',
      requiredSubstrings: [
        'function runHerdBossImport(',
        'function prepareHerdBossImport(',
        'function importPrimaryTables(',
        'function resolveSireDamReferences(',
        'function importSecondaryRecords(',
        'function stagePhotosAndFinishImport(',
        'return runHerdBossImport(inputs, existingSnapshot, options);',
      ],
    },
  ],
};
