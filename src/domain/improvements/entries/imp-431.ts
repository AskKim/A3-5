/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The biggest file in the repository loses another seventy-six fixes, leaving
 * it at a third of the size it was this morning, with the published log still character-for-character
 * the same.
 * PART 2 — FOR AI / DEVELOPERS: IMP-431, allocated from `claims/IMP-431.json` (claimToken below).
 *
 * Slice 2 of `handoff-file-size` row 2. IMP-079 … IMP-155 (76 entries; IMP-135 was already a per-file
 * module) moved verbatim out of `REGISTRY_PART_05` into `entries/imp-NNN.ts`, their `prose/imp-NNN.ts`
 * modules untouched. The move is mechanical: objects dedented by two spaces, nothing reordered,
 * renumbered or reworded. `IMPROVEMENTS.md` renders identically, which is the proof.
 *
 * Slices of ten were the plan's first recipe; with a mechanically provable move the review burden is
 * the moved text, not the slice count, so row 2 continues in three ~76-entry slices instead of
 * twenty-three ten-entry ones. That decision is recorded in the handoff itself.
 *
 * The entry was first written as IMP-427. A parallel chat landed a chunk-cycle entry with that id on
 * `main` before this push, so the claim was rerun on the rebased base and the id is IMP-431. Nothing
 * else about the slice changed, and no landed id was reused.
 */
import type { ImprovementEntry } from '../types';

export const IMP_431: ImprovementEntry = {
  id: 'IMP-431',
  claimToken: 'ee64a828-76fe-4775-96d3-727c498a227e',
  title: 'Seventy-Six More Fixes Leave the Largest Registry Part',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/improvements/registry-part-05.ts',
    'src/domain/improvements/entries/imp-079.ts',
    'src/domain/improvements/entries/imp-155.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/entries/README.md',
    'src/domain/improvements/prose/index.ts',
    'src/domain/improvements/prose/README.md',
    'src/domain/improvements/claims/IMP-431.json',
    'src/domain/improvements/entries/imp-431.ts',
    'src/domain/improvements/prose/imp-431.ts',
    'docs/plans/handoff-file-size.yaml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/registry-part-05.ts',
      requiredSubstrings: ['export const REGISTRY_PART_05: ImprovementEntry[]'],
      forbiddenSubstrings: ["id: 'IMP-079'", "id: 'IMP-155'"],
      rationale:
        'The part file must hold only what has not moved, so both edges of this slice are forbidden while the file\'s own export keeps the check pointed at a file that exists; a half-applied slice leaves a duplicate id that `verify:entries` rejects. IMP-426 pins the same export for the same reason.',
    },
    {
      filePath: 'src/domain/improvements/entries/imp-155.ts',
      requiredSubstrings: ['export const IMP_155: ImprovementEntry', "id: 'IMP-155'"],
      rationale:
        'The last id in the slice is the one a scripted move is most likely to truncate; pinning its export and id proves the range closed cleanly.',
    },
    {
      filePath: 'docs/plans/handoff-file-size.yaml',
      requiredSubstrings: ['registry-part-05.ts', 'AGENTS.md` §5.1'],
      rationale:
        'The handoff is the only record of which work may proceed without a further request; losing the §5.1 split would let an agent start on a protected screen on its own.',
    },
  ],
};
