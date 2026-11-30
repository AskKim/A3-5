/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pages opened from Admin showed their own punctuation — `#`, `**`, pipe
 * tables — so they read as files, not pages. A small renderer now formats them, and a test holds the
 * once-fatal inline-regex shape.
 * PART 2 — FOR AI / DEVELOPERS: IMP-346. Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_346: ImprovementEntry = {
  id: 'IMP-346',
  claimToken: '1d8b3442-b8d0-4cde-828c-c2046abe6c98',
  title: '`MarkdownLite` Renders The Operator Pages Instead Of Their Source',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  userIntent:
    'Opening either documentation page from Admin showed `# Pre-Release Browser & Device Verification`, literal `**bold**`, flattened pipe tables and backticks, which is a source file rather than a page the owner can read.',
  summary:
    'Adds `src/components/MarkdownLite.tsx`, a dependency-free renderer that returns React elements rather than HTML strings, so there is no `dangerouslySetInnerHTML` and no sanitiser to get wrong. It covers headings 1–4, paragraphs, bullets, numbered lists, pipe tables, fenced code, blockquotes, rules and inline code/bold/italic/links — the constructs these pages use. A Markdown package was rejected because it would cost tens of KiB against a pinned chunk budget for four constructs. The first version shared one module-level `/g` regex across recursive inline calls; the inner call reset `lastIndex`, the outer loop re-matched, and the Admin modal froze the tab. Each call now builds its own pattern and a guard skips any match behind the cursor. Behaviour is covered by `markdownLite.render.test.tsx`: every construct, the bold-holding-a-link recursion, and the unsupported same-marker nesting degrading instead of hanging. Reintroducing the shared regex makes that suite time out, so the freeze cannot reach a browser again.',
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
  restorePlaybook: [
    'Keep the per-call regex and its comment: the freeze came from a shared global regex whose lastIndex the recursive call reset.',
    'Do not add a Markdown package to fill a gap — extend this file, which is what keeps the chunk budget flat; unsupported nesting degrades to text on purpose.',
    'Run `npx vitest run src/components/__tests__/markdownLite.render.test.tsx`; a reintroduced shared regex shows up as a timeout, not a failed assertion.',
  ],
  rejected:
    'A Markdown library (`marked`, `markdown-it`, ~40 KiB) and `dangerouslySetInnerHTML`: the page set uses four constructs, the bundles are budgeted, and HTML injection would need a sanitiser to be safe with text an agent later edits.',
};
