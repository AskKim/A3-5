/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rule that a silent catch must say why now covers the repository's own
 * tooling, not just the app.
 * PART 2 — FOR AI / DEVELOPERS: IMP-522, row 3 of `handoff-error-reporting-2`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_522: ImprovementEntry = {
  id: 'IMP-522',
  claimToken: 'ff8e0c7b-d495-4a46-bf81-c854051a4e25',
  title: 'The Silent-Catch Rule Covers The Tooling Too',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/verify-silent-catches.ts',
    'scripts/silent-catch-baseline.json',
    'docs/agent/SILENT_CATCH_REASONS.md',
    'src/domain/improvements/claims/IMP-522.json',
    'src/domain/improvements/entries/imp-522.ts',
    'src/domain/improvements/prose/imp-522.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-silent-catches.ts',
      requiredSubstrings: ["const SOURCE_PREFIXES = ['src/', 'scripts/'] as const;"],
    },
    {
      filePath: 'scripts/silent-catch-baseline.json',
      requiredSubstrings: ['scripts/verify-versions.ts'],
    },
    {
      filePath: 'docs/agent/SILENT_CATCH_REASONS.md',
      requiredSubstrings: ['under `src/` and `scripts/`'],
    },
  ],
};
