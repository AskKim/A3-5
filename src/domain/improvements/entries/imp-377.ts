/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The build check that bounds the improvement registry stopped asking for a
 * hand-measured number on every entry. The ceiling now comes from the size of the registry source
 * itself, so recording a fix no longer reddens `main` until somebody re-pins a budget.
 * PART 2 — FOR AI / DEVELOPERS: IMP-377, allocated from `claims/IMP-377.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move this entry into a `registry-part-0N.ts`
 * file. One gate script, one registry pin, one docs row and one plan row — no runtime behaviour, no
 * budget numbers other than the one this change measured.
 */

import type { ImprovementEntry } from '../types';

export const IMP_377: ImprovementEntry = {
  id: 'IMP-377',
  claimToken: '60442844-1685-421a-ac0a-5da46799e90f',
  title: 'The Registry Data Ceiling Is Derived, Not Re-Pinned',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    'Recording a fix in the improvement registry kept turning `main` red. Every entry adds prose to the lazily loaded registry chunk, the chunk sat at a budget somebody had measured by hand, and the next entry pushed it over until a person raised `dataChunkKiB` again — which happened twice in one day and forced this very change. A guardrail against a runaway bundle had become a chore that fires on every honest commit.',
  summary:
    '`scripts/verify-chunk-graph.ts` derives the registry ceiling from the source that produces it instead of reading a hand-raised absolute. `registrySourceBytes()` sums every `.ts` file under `src/domain/improvements` except tests (1,391,070 bytes over 64 modules at this commit), and `dataCeilingKiB` is that size times `DATA_CHUNK_SOURCE_RATIO` (0.81), which is ceil(1,101) KiB. The shipped data chunk measured 1,111,701 bytes, a ratio of 0.799, so the constant carries the minifier factor plus a little room for the wrapper an extra entry adds beyond its own prose. A normal entry now grows source and chunk together and edits nothing; only chunk growth with no matching source growth (a code import landing in the data chunk) can break the ceiling, and the failure names the source size, the ratio and what to split. `dataChunkKiB` left the pinned-token drift list, so it can no longer be pinned numerically by a registry entry; `IMP-375` was the only numeric pin and became a shape token, while the value `--write-budget` still records in `scripts/chunk-budget.json` is a measurement kept for readers and for the older entries that pin the key, not the cap. `scripts/README.md` and the plan row record the rule. Measured on the merged tree: 114 chunks, 639 static edges, 21 allowlisted cycles, data 1,086 KiB of a 1,101 KiB derived ceiling.',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvements/entries/imp-375.ts',
    'scripts/README.md',
    'docs/plans/handoff-merge-collisions.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['DATA_CHUNK_SOURCE_RATIO', 'registrySourceBytes', 'dataCeilingKiB'],
      rationale:
        'The derivation is the whole change: without the ratio, the source walk or the derived ceiling the gate falls back to comparing against a number somebody has to remember to raise.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":', '"dataChunks": ['],
      rationale:
        'The chunk is still named and its last measurement still recorded, so a reader can see what the ceiling was derived against; the number is no longer what the gate enforces.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['derived from the registry source size'],
      rationale:
        'The script table is where an author looks before editing a budget; it has to say that a ledger entry needs no such edit.',
    },
  ],
  restorePlaybook: [
    'Remember the ceiling is derived: never re-add a numeric `dataChunkKiB` token to a registry entry, and never raise `scripts/chunk-budget.json` to make one entry pass.',
    'When the gate does fail, it means chunk growth outran registry source growth — split or lazy-load what grew. `DATA_CHUNK_SOURCE_RATIO` is the escape hatch for a deliberate bundler change, and raising it is a script edit with a measured reason in the commit.',
    'If the registry ever stops being a single lazily loaded chunk group, re-derive the ratio rather than deleting the check: the sum is over `src/domain/improvements`, so a different chunking makes 0.81 the wrong constant, not the check unnecessary.',
  ],
};
