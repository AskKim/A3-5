/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last reachable arms of the record pipeline and the storage and utility
 * layer under it — nested-zip import, the archive and CSV refusals, the backup size guards, the
 * crash log's corrupt state, the sync outbox, the SQLite WASM adapter, the canvas helpers and the
 * virtual window — now have tests, including the arms the previous slice skipped as awkward.
 * PART 2 — FOR AI / DEVELOPERS: IMP-605, the execution of `handoff-coverage-gaps-10` from the
 * measured 2026-12-03 report on 5976cc60 (universalPedigreeImporter 89.89 %, localSyncChannels
 * 90.76 %, backupArchive 89.28 %, crashLogger 92.59 %, archiveAndCsvUtils 87.07 %,
 * useVirtualWindow 72.28 %, sqliteWasmStorageAdapter 72.94 %, canvasUtils 41.42 % lines).
 * Allocated from `claims/IMP-605.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_605: ImprovementEntry = {
  id: 'IMP-605',
  claimToken: '39d01c27-f53e-4e47-aa71-8030007d6264',
  title: 'The Pipeline Refusals And The Persistence Layer Are Tested',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/__tests__/universalPedigreeImporterResiduals.test.ts',
    'src/domain/__tests__/universalPedigreeImporterLifecycleColumns.test.ts',
    'src/engine/__tests__/archiveAndCsvUtilsRefusals.test.ts',
    'src/domain/__tests__/backupArchiveGuards.test.ts',
    'src/storage/__tests__/crashLoggerCorruptState.test.ts',
    'src/storage/__tests__/crashLoggerPressure.test.ts',
    'src/storage/__tests__/localSyncChannelsResiduals.test.ts',
    'src/storage/__tests__/localSyncChannelsFolderPush.test.ts',
    'src/engine/storage/__tests__/sqliteWasmStorageAdapterBranches.test.ts',
    'src/utils/__tests__/canvasUtilsBranches.test.ts',
    'src/utils/__tests__/useVirtualWindowBranches.test.ts',
    'docs/plans/handoff-coverage-gaps-10.yaml',
    'src/domain/improvements/claims/IMP-605.json',
    'src/domain/improvements/entries/imp-605.ts',
    'src/domain/improvements/prose/imp-605.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/__tests__/universalPedigreeImporterResiduals.test.ts',
      requiredSubstrings: ['reads a table that arrived inside a zip inside a zip', 'counts a nested sheet once'],
    },
    {
      filePath: 'src/domain/__tests__/universalPedigreeImporterLifecycleColumns.test.ts',
      requiredSubstrings: ['keeps the lifecycle record and the exact grams', 'falls back to the human weight label'],
    },
    {
      filePath: 'src/engine/__tests__/archiveAndCsvUtilsRefusals.test.ts',
      requiredSubstrings: ['accepts exactly the documented number of files', 'memory-protection reason'],
    },
    {
      filePath: 'src/domain/__tests__/backupArchiveGuards.test.ts',
      requiredSubstrings: ['refuses a .zip whose size is past the archive ceiling', 'JSON ceiling'],
    },
    {
      filePath: 'src/storage/__tests__/crashLoggerCorruptState.test.ts',
      requiredSubstrings: ['config that is not JSON at all', 'bare scalar'],
    },
    {
      filePath: 'src/storage/__tests__/crashLoggerPressure.test.ts',
      requiredSubstrings: ['logs a critical heap sample once per band change', 'periodic snapshot when verbose'],
    },
    {
      filePath: 'src/storage/__tests__/localSyncChannelsFolderPush.test.ts',
      requiredSubstrings: ['reports unsupported when the browser has no folder picker', 'operation ceiling'],
    },
    {
      filePath: 'src/storage/__tests__/localSyncChannelsResiduals.test.ts',
      requiredSubstrings: ['keeps every pending operation when no delta file', 'drops the oldest operations'],
    },
    {
      filePath: 'src/engine/storage/__tests__/sqliteWasmStorageAdapterBranches.test.ts',
      requiredSubstrings: ['too short to be a database', 'wrong header'],
    },
    {
      filePath: 'src/utils/__tests__/canvasUtilsBranches.test.ts',
      requiredSubstrings: ['keeps a small image at its own size', 'proportionally shrinks an oversized image'],
    },
    {
      filePath: 'src/utils/__tests__/useVirtualWindowBranches.test.ts',
      requiredSubstrings: ['empty window for a negative or fractional item count', 'legible minimum of 20px'],
    },
  ],
};
