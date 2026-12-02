/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print-preview sanitiser now keeps stripping until nothing is left to
 * strip, and it reads a URL's scheme the same way the browser does — so `data:` cannot ride into a
 * printed page through a link, and a raster logo still renders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-484, allocated from `claims/IMP-484.json` (claimToken below).
 *
 * CodeQL's `js/incomplete-multi-character-sanitization`, `js/bad-tag-filter`,
 * `js/double-escaping` and `js/incomplete-url-scheme-check` rules were 12 of the 21 open A3-5
 * code-scanning alerts. All four are one shape: a textual sanitiser that reasons about one pass.
 *
 * Three changes, each proved by a test that fails before it:
 * - `sanitizePrintStageHtml` strips to a fixed point (bounded at 8 passes) instead of once, because
 *   deleting a nested block can splice a new tag out of its two halves;
 * - every tag regex accepts `</script >`, which the HTML parser treats as the same end tag;
 * - `decodeHtmlEntities` decodes `&amp;` last, so `&amp;lt;script&amp;gt;` stays the text
 *   `<script>` instead of becoming a tag in one pass.
 *
 * `isUnsafePrintStageUrlAttribute` is now the single predicate for both halves of the print stage —
 * the string pass and the parsed-DOM scrub in `PrintPreviewModal` — and it refuses `data:` on every
 * navigation attribute while keeping `data:image/*` on `src`/`srcset`. Control characters inside a
 * scheme are removed first, because `java\tscript:` is the same URL to the parser as `javascript:`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_484: ImprovementEntry = {
  id: 'IMP-484',
  claimToken: 'bc9445a3-ee8c-4377-8b92-8e60cd0951a1',
  title: 'The Print-Stage Sanitiser Reaches A Fixed Point And Reads Schemes Like The Parser',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/features/document-export/printStagePresenters.ts',
    'src/components/PrintPreviewModal.tsx',
    'src/domain/importers/universalPedigreeImporter.ts',
    'src/domain/suggestionsBacklog.ts',
    'scripts/verify-indexability.ts',
    'src/components/__tests__/printPreviewHelpers.test.ts',
    'src/domain/__tests__/suggestionsBacklog.test.ts',
    'src/domain/__tests__/resilienceAndUniversalImport.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/features/document-export/printStagePresenters.ts',
      requiredSubstrings: [
        'isUnsafePrintStageUrlAttribute',
        'PRINT_STAGE_MAX_SANITIZE_PASSES',
        "!value.startsWith('data:image/')",
      ],
      rationale:
        'The loop is what makes one pass insufficient, and the `data:image/` exception is what keeps a logo or a photo renderable while every navigation attribute refuses `data:` outright.',
    },
    {
      filePath: 'src/domain/importers/universalPedigreeImporter.ts',
      requiredSubstrings: ['stripScriptAndStyleBlocks', ".replace(/&amp;/gi, '&')"],
      rationale:
        'The block stripper replaces the two single-pass regexes at the table and fragment reads, and decoding `&amp;` last is the whole double-unescape fix — moving it back to the top re-opens it.',
    },
    {
      filePath: 'src/components/PrintPreviewModal.tsx',
      requiredSubstrings: ['isUnsafePrintStageUrlAttribute'],
      rationale:
        'The parsed-DOM scrub is the only half that sees entity-decoded schemes, so it must call the shared predicate rather than keep its own list of three prefixes.',
    },
    {
      filePath: 'src/domain/suggestionsBacklog.ts',
      requiredSubstrings: ['<script\\b[^>]*>[\\s\\S]*?<\\/script\\s*>'],
      rationale:
        'Captured ideas are stripped before they are stored; the whitespace-tolerant end tag is what stops `</script >` from leaving a block body in the saved text.',
    },
    {
      filePath: 'scripts/verify-indexability.ts',
      requiredSubstrings: ['<\\/script\\s*>'],
      rationale:
        'The crawl gate measures a page\'s no-JS text with the same tag rule as the app; a looser regex there would count script source as visible copy.',
    },
  ],
};
