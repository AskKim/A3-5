/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-313 (S2 of handoff-repo-ergonomics). Registered through
 * `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_313: ImprovementEntry = {
  id: 'IMP-313',
  title: 'Sweep/CI Parity Gate, verify:build Aggregate, and the Two Gates CI Never Ran',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  summary:
    'Adds `scripts/verify-sweep-parity.ts`: it parses the `verify` chain from `package.json` and every `run:` body in `.github/workflows/ci.yml` as command lists, then fails on a gate CI never runs, a gate that runs only in CI, a repeated gate, or a bare `npm test` beside `verify:coverage`; `build`, `verify:chunks` and `verify:site-identity` are declared build-only with the reason each needs `dist/`. The gate immediately found two real holes — `verify:versions` and `verify:facades` were in the local chain and in no CI step — which now run in the module-catalog CI step. Also adds `npm run verify:build` (build then the chunk graph) so the two post-build commands stop being remembered separately.',
  userIntent:
    'Make the sweep and CI prove the same thing, without pinning another string that a rename or a comment can satisfy.',
  files: [
    'scripts/verify-sweep-parity.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'docs/plans/handoff-repo-ergonomics.yaml',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify:sweep-parity"', '"verify:build"', 'npm run verify:sweep-parity'],
      rationale:
        'The parity gate has to be in the chain it polices, and `verify:build` is the aggregate the post-build checks are reached through.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:sweep-parity', 'npm run verify:versions', 'npm run verify:facades'],
      rationale:
        'CI runs the parity gate itself, and the two gates it silently skipped now run there; deleting either line puts the hole back.',
    },
    {
      filePath: 'scripts/verify-sweep-parity.ts',
      requiredSubstrings: ['BUILD_ONLY', 'npm test', 'workflowCommands'],
      rationale:
        'The build-only allowlist is the only sanctioned exception, the bare-suite rule is the duplicate this plan was cut to prevent, and the YAML reader is what makes it a command-list comparison rather than a substring pin.',
    },
  ],
  restorePlaybook: [
    'A new gate belongs in the `verify` chain and in `ci.yml` in the same change — parity fails otherwise. A gate that needs `dist/` goes in `BUILD_ONLY` with its reason and stays out of the chain.',
    'Run `npm run verify:sweep-parity` after editing either list; it names the gate and the direction of the drift.',
    '`npm run verify:build` is the post-build pair (build, then the chunk graph); the Pages subpath build and site-identity stay in CI because they need `--base`.',
  ],
  decidedOn: '2026-11-30',
};
