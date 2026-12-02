/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The biggest file in the repository was one list of 240 finished fixes, so every
 * change to that list meant editing the same file as every other chat. This moves the first ten of
 * those fixes into their own small files, one per fix, and proves the published log did not change by
 * a single character.
 * PART 2 — FOR AI / DEVELOPERS: IMP-426, allocated from `claims/IMP-426.json` (claimToken below).
 *
 * Batch 1 of `handoff-file-size`, row 1. `registry-part-05.ts` held 240 entries in 9,302 lines; the
 * last ten have been retired verbatim into `entries/imp-069.ts` … `imp-078.ts`, each exporting
 * `IMP_NNN: ImprovementEntry` with the object unchanged, and their existing `prose/imp-NNN.ts`
 * modules untouched. Nothing was renumbered, rewritten or reordered.
 *
 * The proof that a move was a move: `npm run regen:ledgers` reports the generated region of
 * `IMPROVEMENTS.md` unchanged (`git diff --stat IMPROVEMENTS.md` is empty), and `verify:improvements`,
 * `verify:entries`, `verify:modules`, `verify:inventory`, `verify:readmes`, `audit:docs` and
 * `verify:dual-audience` all pass. `entries/index.ts` and `entries/README.md` are regenerated, the ten
 * inventory bullets are added, and the part file's header no longer claims a fixed id range.
 *
 * One gate needed the same care the move is supposed to have: `verify:layers` read IMP-075's pinned
 * `import path from 'node:path';` string as this module's own built-in import and failed a green
 * tree. `audit-layers.ts` already exempts registry data from that check for the frozen parts and the
 * prose modules; `entries/imp-NNN.ts` is the same kind of data, so the exemption now names it too.
 * Import-direction rules still apply to every entry.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_426: ImprovementEntry = {
  id: 'IMP-426',
  claimToken: '5af0a283-c878-436c-a823-c70172454598',
  title: 'The Largest Registry Part Starts Giving Its Entries Their Own Files',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'docs/plans/handoff-file-size.yaml',
    'scripts/audit-layers.ts',
    'src/domain/improvements/registry-part-05.ts',
    'src/domain/improvements/entries/imp-069.ts',
    'src/domain/improvements/entries/imp-078.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/entries/README.md',
    'src/domain/improvements/claims/IMP-426.json',
    'src/domain/improvements/entries/imp-426.ts',
    'src/domain/improvements/prose/imp-426.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/registry-part-05.ts',
      requiredSubstrings: ['export const REGISTRY_PART_05: ImprovementEntry[]'],
      forbiddenSubstrings: ["id: 'IMP-069'", "id: 'IMP-078'"],
      rationale:
        'A retired entry that lingers in the part file is a duplicate id, and `verify:entries` would reject it. This deliberately does NOT pin the first remaining id: pinning it turned the next slice into a false failure the moment IMP-079 moved, so the guard names the part file\'s own export (durable until the file is deleted) plus the ids this batch owns (permanently true).',
    },
    {
      filePath: 'src/domain/improvements/entries/imp-069.ts',
      requiredSubstrings: ['export const IMP_069: ImprovementEntry', "id: 'IMP-069'"],
      rationale:
        'The migrated module is what the registry now imports for that entry — if its export name or id drifts, the registry either fails to compile or silently shows the wrong record under the right title.',
    },
    {
      filePath: 'docs/plans/handoff-file-size.yaml',
      requiredSubstrings: ['registry-part-05.ts', 'AGENTS.md` §5.1'],
      rationale:
        'The plan is the only place that says which batches may proceed without further permission and which files still need the owner to name them; a rewritten plan that loses that split is how an agent starts refactoring a protected screen on its own.',
    },
  ],
};
