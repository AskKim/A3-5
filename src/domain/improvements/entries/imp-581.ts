/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two tools that decide whether a claim is published and what a new claim
 * is measured against used to read `origin/main` first, and this clone leaves that ref frozen. Both
 * now read the newer of the tracking ref and the fetched commit, and say so when they disagree.
 * PART 2 — FOR AI / DEVELOPERS: IMP-581, the stale-ref follow-up to `handoff-merge-friction-2`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_581: ImprovementEntry = {
  id: 'IMP-581',
  claimToken: 'ac3aecab-2671-4918-bcfe-cb07dbe85de4',
  title: 'The Claim Gates Read The Newest Fetched Ref, Not A Frozen origin/main',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/registry-entries.ts',
    'scripts/improvement-id.ts',
    'scripts/plan-claim.ts',
    'scripts/README.md',
    'src/domain/improvements/claims/IMP-581.json',
    'src/domain/improvements/entries/imp-581.ts',
    'src/domain/improvements/prose/imp-581.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['function resolveRemoteTip', 'the newer of the refs that resolve'],
    },
    {
      filePath: 'scripts/improvement-id.ts',
      requiredSubstrings: ["'merge-base', '--is-ancestor'", 'the newer of the fetched main'],
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ['function claimRef(): string | null', 'never substituted'],
    },
  ],
};
