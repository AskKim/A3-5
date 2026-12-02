/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Render-Level Store Harness.
 * PART 2 — FOR AI / DEVELOPERS: IMP-127, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-127.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_127: ImprovementEntry = {
  id: 'IMP-127',
  title: 'Render-Level Store Harness',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/__tests__/workspaceStoreIntegration.test.tsx',
    'src/hooks/__tests__/support/memoryStorageAdapter.ts',
    'src/storage/__tests__/support/inMemoryOpfs.ts',
    'package.json',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/workspaceStoreIntegration.test.tsx',
      requiredSubstrings: ['@vitest-environment jsdom', 'renderHook', 'importJsonBackup'],
      rationale:
        'Without the jsdom environment or a real render the file silently degrades to the same unit-level coverage it replaces.',
    },
    {
      filePath: 'src/hooks/__tests__/support/memoryStorageAdapter.ts',
      requiredSubstrings: ['replaceSnapshot', 'loadSnapshot', 'structuredClone'],
      rationale:
        'A shallow adapter that hands back the same object would hide the identity bugs the harness exists to catch.',
    },
  ],
};
