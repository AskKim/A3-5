/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Development Rename Reaches Files, Symbols and the Route Key.
 * PART 2 — FOR AI / DEVELOPERS: IMP-120, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-120.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_120: ImprovementEntry = {
  id: 'IMP-120',
  title: 'Development Rename Reaches Files, Symbols and the Route Key',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/components/DevelopmentScreen.tsx',
    'src/components/DevelopmentErrorBoundary.tsx',
    'src/domain/developmentGuardrails.ts',
    'src/domain/__tests__/developmentGuardrails.test.ts',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'vitest.config.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/DevelopmentScreen.tsx',
      requiredSubstrings: ['DevelopmentScreen'],
      rationale:
        'The screen file anchors the rename; if it disappears the rest of the renames are dangling.',
    },
    {
      filePath: 'src/domain/developmentGuardrails.ts',
      requiredSubstrings: ['evaluateStorageQuotaForOperation'],
      rationale:
        'The guardrails module carries the page policy; it must stay findable under the new name.',
    },
    {
      filePath: 'src/components/routes/development.tsx',
      requiredSubstrings: ['DevelopmentScreen'],
      forbiddenSubstrings: ['techyStuff'],
      rationale:
        'The route key was the last place the old section title survived in code.',
    },
  ],
};
