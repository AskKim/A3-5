/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The preflight now asks the question no other step asked: does the app still
 * give the right answers, and does somebody upgrading from the last release keep their data? One new
 * reusable step reads the diff for tests that were bent to match new code, records one independent
 * expected value per domain family, and refuses to call a schema bump finished without its migration.
 * PART 2 — FOR AI / DEVELOPERS: IMP-409. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-409.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_409: ImprovementEntry = {
  id: 'IMP-409',
  claimToken: '0ffcea42-8d09-4106-9427-c44adfac452b',
  title: 'The Sweep Asks Whether The Answers Changed, Not Just Whether The Code Is Tidy',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'prompts/preflight/uni/manifest/preflight.manifest.json',
    'prompts/preflight/uni/run/regression-check.md',
    'prompts/preflight/uni/run/read/regression-check-readme.md',
    'prompts/preflight/uni/pf-launcher-uni.md',
    'prompts/preflight/uni/pf-launcher-uni-wiring.md',
    'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
    'src/domain/__tests__/promptsCatalog.test.ts',
    'src/domain/promptsCatalog.ts',
    'src/domain/improvements/claims/IMP-409.json',
    'src/domain/improvements/entries/imp-409.ts',
    'src/domain/improvements/prose/imp-409.ts',
    'scripts/chunk-budget.json',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/promptsCatalog.ts',
      requiredSubstrings: ["'readme.md'"],
    },
    {
      filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
      requiredSubstrings: ['"id": "regression-check"', '"phase": "A"'],
    },
    {
      filePath: 'prompts/preflight/uni/run/regression-check.md',
      requiredSubstrings: [
        'Track A — Expectation Integrity',
        'UNVERIFIED: derived',
        'deferred_gates',
        'UPGRADE: schema',
      ],
    },
    {
      filePath: 'prompts/preflight/uni/run/read/regression-check-readme.md',
      requiredSubstrings: ['## Part 1: Plain-English Guide', 'expectation-diff'],
    },
    {
      filePath: 'src/domain/__tests__/promptsCatalog.test.ts',
      requiredSubstrings: [
        "'prompts/preflight/uni/run/regression-check.md'",
        'toHaveLength(41)',
        'toHaveLength(31)',
        'toHaveLength(38)',
      ],
    },
  ],
};
