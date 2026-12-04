/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Verify Sweep Runs the Suite Once, Locally and in CI.
 * PART 2 — FOR AI / DEVELOPERS: IMP-299, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-299.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_299: ImprovementEntry = {
  id: 'IMP-299',
  title: 'The Verify Sweep Runs the Suite Once, Locally and in CI',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    '.github/workflows/ci.yml',
    'package.json',
    'AGENTS.md',
    'src/domain/improvements/registry-part-01.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['npm run lint && npm run verify:improvements', 'npm run verify:coverage'],
      forbiddenSubstrings: ['npm run lint && npm test &&'],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:coverage', 'npm run verify:improvements'],
      forbiddenSubstrings: ['run: npm test'],
    },
    {
      filePath: 'docs/agent/FULL_SWEEP_RUNBOOK.md',
      requiredSubstrings: ['with the full suite running once inside `verify:coverage`'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: [
        '"chunkCount"',
        '"staticEdges"',
        '"largestChunkKiB"',
        '"precacheKiB"',
        '"maxKiB"',
        '"dataChunkKiB"',
      ],
    },
  ],
};
