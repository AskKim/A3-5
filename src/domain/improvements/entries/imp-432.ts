/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Another seventy-seven fixes get their own files, and the part they left behind
 * is now smaller than the screens it shares a repository with.
 * PART 2 — FOR AI / DEVELOPERS: IMP-432, allocated from `claims/IMP-432.json` (claimToken below).
 *
 * Slice 3 of `handoff-file-size` row 2. IMP-156 … IMP-232 moved verbatim out of `REGISTRY_PART_05`
 * into `entries/imp-NNN.ts`, their `prose/imp-NNN.ts` modules untouched, objects dedented by two
 * spaces and nothing else. `IMPROVEMENTS.md` renders identically apart from this entry, which is what
 * proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_432: ImprovementEntry = {
  id: 'IMP-432',
  claimToken: 'd9f0df89-4bad-4113-a74c-237103697563',
  title: 'Another Seventy-Seven Fixes Leave the Largest Registry Part',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/improvements/registry-part-05.ts',
    'src/domain/improvements/entries/imp-156.ts',
    'src/domain/improvements/entries/imp-232.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/entries/README.md',
    'src/domain/improvements/prose/index.ts',
    'src/domain/improvements/prose/README.md',
    'src/domain/improvements/claims/IMP-432.json',
    'src/domain/improvements/entries/imp-432.ts',
    'src/domain/improvements/prose/imp-432.ts',
    'docs/plans/handoff-file-size.yaml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/registry-part-05.ts',
      requiredSubstrings: ['export const REGISTRY_PART_05: ImprovementEntry[]'],
      forbiddenSubstrings: ["id: 'IMP-156'", "id: 'IMP-232'"],
      rationale:
        'The part file holds only what has not moved; both edges of this slice are forbidden so a half-applied move fails, while the export token keeps the check pointed at a file that still exists.',
    },
    {
      filePath: 'src/domain/improvements/entries/imp-232.ts',
      requiredSubstrings: ['export const IMP_232: ImprovementEntry', "id: 'IMP-232'"],
      rationale:
        'The last id of the slice is where a scripted range is most likely to stop early; pinning its export and id proves the range closed on the id it claimed to.',
    },
    {
      filePath: 'docs/plans/handoff-file-size.yaml',
      requiredSubstrings: ['registry-part-05.ts', 'AGENTS.md` §5.1'],
      rationale:
        'The handoff records which work needs a further request; losing the §5.1 split would let an agent start on a protected screen by itself.',
    },
  ],
};
