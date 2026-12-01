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
      rationale:
        'The async loader, the optional map on the renderer and the playbook read are the three halves of the seam; without the last one the legacy branch silently keeps reading the entry field.',
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ['renders a byte-identical ledger from the lazily resolved prose map'],
      rationale:
        'This is the proof that lets S2–S4 move prose: a render through the map must equal the inline render, character for character.',
    },
    {
      filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
      requiredSubstrings: ['loadImprovementsProse()', 'formatImprovementsMarkdown(undefined, rationales, prose)'],
      rationale:
        'The panel is the only in-app consumer; if it stops awaiting the loader its download silently falls back to the entry fields and the split would ship a stale copy.',
    },
  ],
  decidedOn: '2026-11-30',
  claimToken: '0ea8d854-7075-4d46-b9a7-b1b2cb4f21f6',
};
