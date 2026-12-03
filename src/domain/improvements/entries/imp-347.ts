/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-347 (S1 of handoff-registry-prose-split, the render seam).
 * Registered through `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_347: ImprovementEntry = {
  id: 'IMP-347',
  title: 'The Ledger Render Takes Prose From a Resolved Map, Byte-Identical',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  files: [
    'src/domain/improvements/types.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'docs/plans/handoff-registry-prose-split.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: [
        'loadImprovementsProse',
        'prose?: ImprovementProseMap',
        'proseText.restorePlaybook',
      ],
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ['renders a byte-identical ledger from the lazily resolved prose map'],
    },
    {
      filePath: 'src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx',
      requiredSubstrings: ['loadImprovementsProse()', 'formatImprovementsMarkdown(undefined, rationales, prose)'],
    },
  ],
  decidedOn: '2026-11-30',
  claimToken: '0ea8d854-7075-4d46-b9a7-b1b2cb4f21f6',
};
