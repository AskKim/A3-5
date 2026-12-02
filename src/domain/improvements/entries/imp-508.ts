/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A silent catch now has to say why, and the count of ones that do not can only
 * shrink — the rule that only lived in a document is a gate.
 * PART 2 — FOR AI / DEVELOPERS: IMP-508, row 4 of `handoff-error-reporting`. Allocated from
 * `claims/IMP-508.json` (claimToken below); registered through the generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_508: ImprovementEntry = {
  id: 'IMP-508',
  claimToken: 'c234da00-20a2-4e69-a522-9f1600d54eac',
  title: 'A Silent Catch Has To Write Down Its Reason',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/verify-silent-catches.ts',
    'scripts/silent-catch-baseline.json',
    'package.json',
    '.github/workflows/ci.yml',
    'AGENTS.md',
    'docs/agent/SILENT_CATCH_REASONS.md',
    'docs/agent/AGENT_READING_MAP.md',
    'scripts/README.md',
    'docs/plans/handoff-error-reporting.yaml',
    'src/domain/improvements/claims/IMP-508.json',
    'src/domain/improvements/entries/imp-508.ts',
    'src/domain/improvements/prose/imp-508.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-silent-catches.ts',
      requiredSubstrings: ['--write-baseline', 'silent catch with no written reason'],
    },
    {
      filePath: 'scripts/silent-catch-baseline.json',
      requiredSubstrings: ['platformBridge.ts'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:silent-catches'],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['verify:silent-catches'],
    },
  ],
};
