/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: You can now ask a simple question before merging: is `main` already broken?
 * `npm run pre-merge:check` runs the gates against the fetched commit itself, and `handoff:sync` runs
 * it for you whenever a merge is pending, so a failure that came from another chat is named before
 * the merge instead of looking like yours.
 * PART 2 — FOR AI / DEVELOPERS: IMP-403. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-403.ts`, which `loadImprovementsProse()` reads lazily.
 */

import type { ImprovementEntry } from '../types';

export const IMP_403: ImprovementEntry = {
  id: 'IMP-403',
  claimToken: 'c71f90a6-1803-451e-8aef-f88a5af37ece',
  title: 'A Merge Checks Main Before It Lands',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/pre-merge-check.ts',
    'scripts/handoff-sync.ts',
    'scripts/README.md',
    'package.json',
    'EXTRACTION_INVENTORY.md',
    'src/domain/README.md',
  ],
  invariants: [
    {
      filePath: 'scripts/pre-merge-check.ts',
      requiredSubstrings: [
        'worktree',
        '--detach',
        'verify:gates',
        'FETCH_HEAD',
        'process.exitCode',
        'core.excludesFile',
        'Cannot find (?:module|package)',
        'stale local install',
      ],
      rationale:
        'The gates must run on a checkout of the fetched commit, in a worktree that is detached and removed again; running them in the working tree is exactly the post-merge reading this tool exists to replace, and reading the gate list from `verify:gates` is what stops the check from drifting from the real chain. `core.excludesFile` keeps the symlinked `node_modules` from being read as uncommitted work, which would make the fetched tree look red for a reason it does not have. The `Cannot find (?:module|package)` branch is what separates a stale local install from a red commit: a declared-but-uninstalled dependency must read as unevaluated (exit 2, `npm ci`), never as main failing a gate.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['pre-merge:check', 'scripts/pre-merge-check.ts'],
      rationale:
        'The command is the interface: a script that only exists as a file is the one nobody runs before merging.',
    },
    {
      filePath: 'scripts/handoff-sync.ts',
      requiredSubstrings: ['pre-merge:check', '--no-fetch', 'process.exit(2)', 'FETCH_HEAD'],
      rationale:
        'The check runs itself when `origin/main` is ahead, so a merge is never started blind: `--no-fetch` reuses the sync fetch that already happened (and `FETCH_HEAD` is what that fetch wrote, so a stale tracking ref cannot hide the pending merge), and a check that could not be evaluated has to fail the sync (`process.exit(2)`) rather than let a PASS line stand — an unevaluated gate run reported as green is the failure this tool exists to remove.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['pre-merge:check'],
      rationale:
        'Every gate in this repo is listed with what it fails on, and a check that never appears in that table is invisible to the next agent that reads the repo instead of the chat.',
    },
  ],
};
