/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A reserved number now only counts once the reservation is on `main`, so an
 * agent that forgets to push the claim is told so instead of meeting a renumber later.
 * PART 2 — FOR AI / DEVELOPERS: IMP-381. `verify:entries` reads the claim against `origin/main` (or
 * the `FETCH_HEAD` a `cloud_git fetch` writes) and fails when it is missing; `improvements:id --
 * claim` says NOT RESERVED YET. Registered through `./index.ts`; never move it into
 * `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_381: ImprovementEntry = {
  id: 'IMP-381',
  claimToken: '7030f2d5-77c2-4708-9378-a4b3148fb11b',
  title: 'An Unpushed Claim Fails the Entry Gate Instead of Costing a Renumber',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  files: ['scripts/registry-entries.ts', 'scripts/improvement-id.ts'],
  invariants: [
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['claimIsPublished', 'origin/main', 'FETCH_HEAD'],
      rationale:
        'The check is only real while it reads a fetched remote ref; dropping either ref turns an unpublished claim back into a silent one.',
    },
    {
      filePath: 'scripts/improvement-id.ts',
      requiredSubstrings: ['NOT RESERVED YET'],
      rationale:
        'The claim command has to say the file protects nothing locally; the quiet "push before writing" line was the wording this session read past twice.',
    },
  ],
  rejected:
    'Pushing the claim automatically inside `improvements:id -- claim`: the agent shell has no repository credentials (pushes go through a separate authenticated channel), and a command that publishes on its own would put commits on main that no run reviewed.',
};
