/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Point the Architecture Docs at the Current Type and Adapter Names.
 * PART 2 — FOR AI / DEVELOPERS: IMP-237, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-237.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_237: ImprovementEntry = {
  id: 'IMP-237',
  title: 'Point the Architecture Docs at the Current Type and Adapter Names',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: ['ARCHITECTURE.md', 'EXTRACTION_INVENTORY.md'],
  invariants: [
    {
      filePath: 'ARCHITECTURE.md',
      requiredSubstrings: ['`models.ts`: Canonical entities (`WorkspaceSettings`', 'Defines the `StorageAdapter` contract'],
      forbiddenSubstrings: ['BarnStorageAdapter', 'BarnSettings'],
      rationale:
        'These two lines are the first description of the domain models and the storage contract a contributor reads; a stale or invented type name sends them looking for a symbol that is not in the tree.',
    },
    {
      filePath: 'EXTRACTION_INVENTORY.md',
      requiredSubstrings: ['Alpha 2 `StorageAdapter` contract', '`WorkspaceSnapshot`'],
      forbiddenSubstrings: ['BarnStorageAdapter', 'BarnDatabaseSnapshot'],
      rationale:
        'The inventory is the extraction map; a contract name that does not exist makes the extraction read as if the storage boundary were already branded.',
    },
  ],
};
