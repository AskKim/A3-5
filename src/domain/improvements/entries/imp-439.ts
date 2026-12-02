/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The coverage gate had never actually been run on the landed tree. When it was,
 * it found two things the green half could not see: a boot-lock checksum left behind by two shell
 * fixes, and fourteen invariants with no recorded explanation. Both are fixed here, and coverage now
 * has a measured verdict.
 * PART 2 — FOR AI / DEVELOPERS: IMP-439, allocated from `claims/IMP-439.json` (claimToken below).
 *
 * `verify:coverage` (whole suite under the coverage floors) fits this runner: 138-235s wall across
 * runs, so the five-minute shells never needed a shard. It fails without these
 * two repairs, and both failures predate the coverage run — they were invisible because only the
 * gates half had been run since the last shell edits.
 *
 * 1. `src/App.tsx` changed in two landed shell fixes (`5ba961ed`, `650ebd36`) and
 *    `BOOT_ENTRY_LOCK_CHECKSUMS` still named the old hash, so `modularLayerArchitecture.test.ts`
 *    failed by design. The lock is a checksum of the shell, not a veto on editing it: the documented
 *    procedure is to recompute it after a shell change, which is what this does.
 * 2. `improvementRegistry.test.ts` requires every invariant to resolve to an explanation from
 *    `INVARIANT_RATIONALES`. The four extraction entries and two retargeted legacy invariants carried
 *    none, so fourteen explanations were added to the map — the gate half only reads the ledger, and
 *    the ledger renders the *entry* rationale, so a map-only gap survives every other check.
 */
import type { ImprovementEntry } from '../types';

export const IMP_439: ImprovementEntry = {
  id: 'IMP-439',
  claimToken: '9b14d3cd-1fe9-48b6-b975-3164f1de5d72',
  title: 'The Coverage Gate Gets Its First Measured Verdict',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/rationales.ts',
    'src/domain/improvements/claims/IMP-439.json',
    'src/domain/improvements/entries/imp-439.ts',
    'src/domain/improvements/prose/imp-439.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ["'src/App.tsx': '"],
      rationale:
        'The boot lock must name the App.tsx that is actually on disk; a stale hash turns every later test run red for a change that already landed. The literal hash cannot be pinned here — any later shell edit (IMP-446 re-pinned this one) makes it stale by design — so this invariant holds the lock entry rather than one SHA, and `modularLayerArchitecture.test.ts` recomputes the digest that actually catches an unrecorded edit.',
    },
    {
      filePath: 'src/domain/improvements/rationales.ts',
      requiredSubstrings: [
        "'IMP-438#src/domain/models.ts#1'",
        "'IMP-436#src/components/herd/HerdCareJournal.tsx#1'",
      ],
      rationale:
        'Every invariant needs an explanation the registry test can resolve; these two keys stand for the fourteen that the extraction entries and their retargeted legacy invariants were missing.',
    },
  ],
};
