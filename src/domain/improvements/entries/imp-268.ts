/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Gate Every Optional Storage Member Behind a Capability Flag.
 * PART 2 — FOR AI / DEVELOPERS: IMP-268, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-268.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_268: ImprovementEntry = {
  id: 'IMP-268',
  title: 'Gate Every Optional Storage Member Behind a Capability Flag',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/engine/storage/storageAdapter.interface.ts',
    'src/engine/storage/browserStorageAdapters.ts',
    'src/engine/storage/nativeBridgeStorageAdapter.ts',
    'src/engine/storage/sqliteWasmStorageAdapter.ts',
    'src/engine/storage/resilientStorageAdapter.ts',
    'src/engine/storage/__tests__/storageOperationParity.test.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/storage/storageAdapter.interface.ts',
      requiredSubstrings: [
        'supportsFlush: boolean',
        'supportsClose: boolean',
        'export function hasStorageOperation',
        'export function assertStorageOperation',
      ],
      rationale:
        'A flag without the helper invites a direct `adapter.flush` probe again; the pair is what makes the absence loud.',
    },
    {
      filePath: 'src/engine/storage/nativeBridgeStorageAdapter.ts',
      requiredSubstrings: ['supportsFlush: false', 'supportsClose: false'],
      rationale:
        'The native bridge has no flush or close, and the iOS path must say so rather than appear to buffer.',
    },
  ],
};
