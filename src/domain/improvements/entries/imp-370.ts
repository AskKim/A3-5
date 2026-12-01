/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pages opened from Admin showed their own punctuation — `#`, `**`, pipe
 * tables — so they read as files, not pages. A small renderer now formats them, and a test holds the
 * once-fatal inline-regex shape.
 * PART 2 — FOR AI / DEVELOPERS: IMP-370. Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_370: ImprovementEntry = {
  id: 'IMP-370',
  claimToken: '457f3c0c-b614-4256-a0de-56ae2fd65732',
  title: '`MarkdownLite` Renders The Operator Pages Instead Of Their Source',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  files: [
    'src/components/MarkdownLite.tsx',
    'src/components/__tests__/markdownLite.render.test.tsx',
    'src/components/AdminScreen.tsx',
    'src/components/README.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
    'scripts/chunk-budget.json',
  ],
  invariants: [
    {
      filePath: 'src/components/MarkdownLite.tsx',
      requiredSubstrings: ['INLINE_PATTERN_SOURCE', 'new RegExp(INLINE_PATTERN_SOURCE', 'PART 1 — FOR HUMANS'],
      rationale:
        'The per-call regex is the fix for the frozen modal: a shared `/g` pattern has its lastIndex reset by the recursive call and never terminates.',
    },
    {
      filePath: 'src/components/__tests__/markdownLite.render.test.tsx',
      requiredSubstrings: ['once-freezing path', 'without hanging'],
      rationale:
        'Those two cases are the regression guard; without them the freeze is only caught by opening the modal by hand.',
    },
  ],
  rejected:
    'A Markdown library (`marked`, `markdown-it`, ~40 KiB) and `dangerouslySetInnerHTML`: the page set uses four constructs, the bundles are budgeted, and HTML injection would need a sanitiser to be safe with text an agent later edits.',
};
