/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two chunks no longer import each other anywhere in the build. The fix was to
 * stop two storage modules reaching for a wrapper they did not need, and to put modules that are
 * always loaded together in the same chunk — not to add rows to the list of allowed cycles.
 * PART 2 — FOR AI / DEVELOPERS: IMP-427, allocated from `claims/IMP-427.json` (claimToken below).
 *
 * The structural-debt handoff's first block: `scripts/chunk-cycle-allowlist.json` held 18 cycles at
 * 119 chunks / 657 static edges; it now holds none at 117 chunks / 636 edges. Four changes, each at
 * the module import that created the cycle:
 *
 * - `offThreadWorkerClient` and `capturedIdeasStore` imported the `storage/opfsTempStream` facade for
 *   helpers that live in `@engine/storage/opfsStream`. The facade also *is* the module that wires the
 *   domain UUID generator, so importing it pulled `opfsStream` and `domain/models` into a chunk the
 *   caller did not otherwise need. Both now import the engine module directly.
 * - `domain/importers/conflictResolver` imported `isSampleTestingId` from the demo-data generator;
 *   the predicate has lived in `models.ts` all along, so the production importer now reads it there.
 * - The `storage-sqlite` group took in the `sqlite*` helpers (including `sqliteRowMappers`) and
 *   `storage/storageAdapter.interface`; `domain-foundations` took `taskMaster`, `journal`,
 *   `judgeNotebook`, `mileageTaxLog`, `backupStatus` and `cloudAppFolderSync`. Every member is code
 *   the same chunks already loaded — the IMP-274 `htmlDocument` precedent — so no boot byte, no
 *   normalizer definition and no behaviour moved.
 *
 * Measured on the same build: boot closure 32 chunks / 1,265 KiB -> 30 / 1,262, precache 149 / 5,841
 * KiB -> 147 / 5,832, largest code chunk unchanged at 526 KiB. All of it is recorded in
 * `scripts/chunk-budget.json` by `--write-budget`, so the ceilings came down with the graph.
 *
 * `MODULE_STATUS` hides `ocr-parser` at rest, so a hidden build tolerates stale allowlist rows
 * silently; `verify:hidden-builds` refuses that tree for the same reason and could not be used here.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_427: ImprovementEntry = {
  id: 'IMP-427',
  claimToken: '17cae4ee-b540-4564-8edf-753de02d279e',
  title: 'Zero Circular Chunks: Ownership Fixed At The Import, Allowlist Emptied',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'vite.config.ts',
    'src/storage/offThreadWorkerClient.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/domain/importers/conflictResolver.ts',
    'scripts/chunk-cycle-allowlist.json',
    'scripts/chunk-budget.json',
    'src/storage/__tests__/postImportHardening.test.ts',
    'src/domain/improvements/claims/IMP-427.json',
    'src/domain/improvements/entries/imp-427.ts',
    'src/domain/improvements/prose/imp-427.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/chunk-cycle-allowlist.json',
      requiredSubstrings: ['[]'],
      forbiddenSubstrings: ['<->'],
      rationale:
        'The ratchet is empty because the graph is: a cycle key can only come back as a new failure, never as a re-recorded allowance.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"chunkCount": 118', '"staticEdges": 648'],
      rationale:
        'Both fell with the fix, so they are pinned at the measured value: the next slice must move them down deliberately rather than inherit headroom. Re-recorded again on 2026-12-02 when the screen and domain splits took the graph to 115 chunks / 635 edges, then to 631 edges when the prompt corpus became its own `prompts-prose` data chunk — the ratchet only ever moves down.',
    },
    {
      filePath: 'src/storage/offThreadWorkerClient.ts',
      requiredSubstrings: ["from '@engine/storage/opfsStream'"],
      forbiddenSubstrings: ["'./opfsTempStream'"],
      rationale:
        'Importing the facade here is what made offThreadWorkerClient and storage-sqlite import each other; the engine module carries the same helpers without the domain generator.',
    },
    {
      filePath: 'src/storage/capturedIdeasStore.ts',
      requiredSubstrings: ["from '@engine/storage/opfsStream'"],
      forbiddenSubstrings: ["'./opfsTempStream'"],
      rationale:
        'The ideas store only needs OPFS read/purge helpers, so the facade import was a one-way edge into the sqlite chunk for no behaviour.',
    },
    {
      filePath: 'src/domain/importers/conflictResolver.ts',
      requiredSubstrings: ['isSampleTestingId'],
      forbiddenSubstrings: ["from '../sampleData'"],
      rationale:
        'A production importer that pulls the 3,000-line demo generator cannot be reasoned about separately; the predicate lives in models.ts.',
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: [
        'sqliteIdbPersistence',
        'sqliteRowMappers',
        'taskMaster',
        'cloudAppFolderSync',
      ],
      rationale:
        'The four groupings are the fix for the remaining cycles; dropping one from its group rebuilds the cycle without failing a type check.',
    },
  ],
};
