/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Registry Maintainability: Five Part Modules & On-Demand Rationale Prose.
 * PART 2 — FOR AI / DEVELOPERS: IMP-086, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-086.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_086: ImprovementEntry = {
  id: 'IMP-086',
  title: 'Registry Maintainability: Five Part Modules & On-Demand Rationale Prose',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/types.ts',
    'src/domain/improvements/rationales.ts',
    'scripts/audit-layers.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: [
        'export const IMPROVEMENTS_REGISTRY',
        'resolveEntryRationales',
        'formatImprovementsMarkdown',
        'buildImprovementsRecoveryJson',
      ],
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['improvement-registry', 'registry-part-'],
    },
    {
      filePath: 'src/domain/improvements/types.ts',
      requiredSubstrings: ['ImprovementRationaleMap', 'rationale?: string'],
    },
  ],
};
