/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An id is reserved by a claim file and then described by an entry, and both
 * carry the same token. A merge can keep one side of each, which used to end in a renumber by hand;
 * now the claim is rewritten from the landed entry after every merge, and the gate names that fix.
 * PART 2 — FOR AI / DEVELOPERS: IMP-405. `@domain/improvementClaims` holds the pure rule
 * (`claimTokenRepair`, `claimReconcilePlan`), `scripts/improvement-id.ts reconcile` reads and writes
 * the files, `scripts/post-git-merge.sh` runs it beside `plans:claim reconcile`, and
 * `verify:entries` names it when a pair still disagrees. Registered through `./index.ts`; never move
 * it into `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_405: ImprovementEntry = {
  id: 'IMP-405',
  claimToken: 'a4156e8a-44d3-4031-8d32-0f4cdc62d42e',
  title: 'An Improvement Claim and Its Entry Repair Themselves After A Merge',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  files: [
    'src/domain/improvementClaims.ts',
    'src/domain/__tests__/improvementClaims.test.ts',
    'scripts/improvement-id.ts',
    'scripts/post-git-merge.sh',
    'scripts/registry-entries.ts',
    'src/domain/README.md',
    'AGENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementClaims.ts',
      requiredSubstrings: ['claimTokenRepair', 'claimReconcilePlan'],
      rationale:
        'These two functions are the whole rule: one pair decides what to write, and the whole tree decides which pairs to write. Losing either turns the reconciler into a script with no tested answer.',
    },
    {
      filePath: 'scripts/post-git-merge.sh',
      requiredSubstrings: ['improvement-id.ts reconcile'],
      rationale:
        'The claim is only rewritten after a merge if this line runs; without it the pair drifts exactly as it did before, and the gate goes red on a tree nobody edited by hand.',
    },
  ],
  rejected:
    'Making `verify:entries` rewrite the claim itself: a check that writes turns a green gate into a mutation, and CI would repair a tree instead of reporting it. Making the claim token win instead of the entry: the entry is the artifact the ledger and the prose describe, so a claim that wins would describe an id whose explanation no longer matches it.',
};
