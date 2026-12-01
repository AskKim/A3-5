/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-370, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_370: ImprovementProse = {
  summary: 'Adds `src/components/MarkdownLite.tsx`, a dependency-free renderer that returns React elements rather than HTML strings, so there is no `dangerouslySetInnerHTML` and no sanitiser to get wrong. It covers headings 1–4, paragraphs, bullets, numbered lists, pipe tables, fenced code, blockquotes, rules and inline code/bold/italic/links — the constructs these pages use. A Markdown package was rejected because it would cost tens of KiB against a pinned chunk budget for four constructs. The first version shared one module-level `/g` regex across recursive inline calls; the inner call reset `lastIndex`, the outer loop re-matched, and the Admin modal froze the tab. Each call now builds its own pattern and a guard skips any match behind the cursor. Behaviour is covered by `markdownLite.render.test.tsx`: every construct, the bold-holding-a-link recursion, and the unsupported same-marker nesting degrading instead of hanging. Reintroducing the shared regex makes that suite time out, so the freeze cannot reach a browser again.',
  userIntent: 'Opening either documentation page from Admin showed `# Pre-Release Browser & Device Verification`, literal `**bold**`, flattened pipe tables and backticks, which is a source file rather than a page the owner can read.',
  restorePlaybook: [
    'Keep the per-call regex and its comment: the freeze came from a shared global regex whose lastIndex the recursive call reset.',
    'Do not add a Markdown package to fill a gap — extend this file, which is what keeps the chunk budget flat; unsupported nesting degrades to text on purpose.',
    'Run `npx vitest run src/components/__tests__/markdownLite.render.test.tsx`; a reintroduced shared regex shows up as a timeout, not a failed assertion.',
  ],
};
