/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A release with modules hidden may report a chunk cycle in a shorter form than
 * the all-active build does, and the ratchet now says so instead of calling it new. Hiding a screen
 * can no longer invent a cycle: if a reported cycle names a chunk the allowlist has never seen
 * together, it fails in every build.
 * PART 2 — FOR AI / DEVELOPERS: IMP-377. Registered through `./index.ts`, which is generated; do not
 * move it into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_377: ImprovementEntry = {
  id: 'IMP-377',
  claimToken: 'b4e7a1d9-58c3-4f26-9a0d-3c71e5b8f042',
  title: 'A Hidden Build May Shorten A Cycle, Never Invent One',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    'The owner asked for the Module Hider to be stress-tested against real builds. Three flips (an admin cascade, all fifteen content modules, and a route-less framework module) showed `verify:chunks` failing on hidden builds for reasons the all-active gate never sees: allowlist entries that stop occurring, and cycles that collapse into shorter ones. The owner then asked for those residuals fixed rather than explained.',
  summary:
    '`scripts/verify-chunk-graph.ts` now treats a hidden build as a projection of the all-active graph instead of a different one, which is what it is: dropping a screen removes the chunks only that screen imported, so a frozen cycle can stop being reported and a longer frozen cycle can collapse into a shorter report of the same violation. Two rules follow. A newly reported cycle is allowed only when every one of its members already sits together inside a single allowlisted entry — `shrunkIntoFrozen` compares member sets, so a cycle that brings a chunk the allowlist has never seen still fails in every build — and an allowlisted entry that no longer occurs warns instead of failing. With nothing hidden both rules are the old exact ratchet. The second residual was not about hiding at all: `dataChunkKiB` was pinned at 1083 while every build, all-active included, measured 1086, because IMP-373 and IMP-376 landed registry prose after that pin; the ceiling is re-recorded from a measured all-active build and the `IMP-375` pinned token moves with it. Grouping `judgeNotebook` and `mileageTaxLog` into the `domain-foundations` group was tried first, since that is what the gate prints, and reverted on the evidence: it removed both hidden-build cycles but produced a new all-active cycle (`domain-foundations` -> `index` -> `offThreadWorkerClient` -> `storage-sqlite` -> `pedigreeAppWiring` -> `journal` -> `domain-foundations`) plus two stale entries, because the reported simple-cycle set follows chunk membership. That is precisely why a hidden build may shorten a cycle but may not invent one. Measured after the change: all-active 114 chunks / 639 static edges / 21 cycles PASS; the admin cascade (`journal judge genetics admin`, 6 screens omitted) 113 / 596 / 18 PASS with 3 stale warnings; all fifteen content modules (12 screens omitted) 88 / 328 / 12 PASS with 11 stale and 2 shortened warnings (`domain-foundations <-> judgeNotebook`, `domain-foundations <-> mileageTaxLog`); `ocr-parser`, which is route-less, leaves the graph identical to all-active and PASSes. `verify:hidden-omission` stayed PASS in all four builds.',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvements/entries/imp-375.ts',
    'src/domain/improvements/entries/imp-377.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: [
        'shrunkIntoFrozen',
        'a frozen cycle shortened by a hidden build',
        'stale allowlist entry, allowed because',
      ],
      rationale:
        'The subset rule and the stale-entry warning are one mechanism: deleting either leaves the gate reporting a hidden-build failure it says it allows, and dropping the subset test turns "may shorten a cycle" into "may invent one".',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB": 1090'],
      rationale:
        'The data ceiling is measured registry prose; a pin below the measurement reddens `verify:chunks` on every build including all-active, which is how a 3 KiB gap hid two unrelated failures behind one budget message.',
    },
  ],
  restorePlaybook: [
    'Re-record with `npm run verify:chunks -- --write-budget` from an all-active build, then run the flips again; a hidden build must never be the tree a ceiling is measured on.',
    'If a hidden build reports a cycle naming a chunk no allowlisted entry contains, that is a real graph change: group the members (see `domain-foundations` in vite.config.ts) and re-check all-active, because grouping moves which simple cycle gets reported.',
    '`--write-allowlist` writes the all-active cycle set only; run it with every module active, never from a subtree that is hiding screens.',
  ],
};
