/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A merge that needed conflicts resolved by hand used to be committed with the
 * ledgers still stale; now the commit itself rebuilds them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-388. `.githooks/pre-commit` calls
 * `scripts/post-git-merge.sh --stage`, which re-renders `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and
 * `MODULES.md` and stages them with the commit being created. Registered through `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_388: ImprovementEntry = {
  id: 'IMP-388',
  claimToken: 'a03a0731-b2d5-4cdc-a1ad-204bfa6a0af6',
  title: 'A Hand-Resolved Merge Rebuilds the Renders Before It Commits',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  files: [
    '.githooks/pre-commit',
    'scripts/post-git-merge.sh',
    'scripts/install-git-hooks.mjs',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'src/domain/__tests__/postGitMergeHook.test.ts',
  ],
  invariants: [
    {
      filePath: '.githooks/pre-commit',
      requiredSubstrings: ['post-git-merge.sh --stage'],
    },
    {
      filePath: 'scripts/post-git-merge.sh',
      requiredSubstrings: [
        '--stage',
        'git add -- IMPROVEMENTS.md PROMPT_CHANGES.md MODULES.md',
        'STALE RENDERS',
        'exit 1',
      ],
      forbiddenSubstrings: ['node_modules missing — run', '|| true'],
    },
    {
      filePath: 'src/domain/__tests__/postGitMergeHook.test.ts',
      requiredSubstrings: ['STALE RENDERS', 'node_modules is missing'],
    },
  ],
  rejected:
    'Waiting for `npm run verify` to catch it: verify runs after the commit exists, so the red lands on main instead of the commit — which is exactly how two merges reddened main in one session.',
};
