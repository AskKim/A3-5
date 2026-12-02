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
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:sweep-parity', 'npm run verify:versions', 'npm run verify:facades'],
    },
    {
      filePath: 'scripts/verify-sweep-parity.ts',
      requiredSubstrings: ['BUILD_ONLY', 'npm test', 'workflowCommands'],
    },
  ],
  decidedOn: '2026-11-30',
};
