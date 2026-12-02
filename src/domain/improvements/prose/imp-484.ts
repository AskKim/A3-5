/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-484, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders the same words without them riding in the
 * data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_484: ImprovementProse = {
  summary:
    'Twelve open code-scanning alerts were one sanitiser family. The print-stage stripper now runs to a fixed point, every tag regex accepts `</script >`, the legacy-export entity decoder unescapes `&amp;` last so escaped markup stays text, and one shared predicate decides which URL schemes are allowed — refusing `data:` wherever it navigates and keeping raster `data:` images on `src`. Each fix carries the test that would fail without it, including a spliced `<scr<script>ipt>` payload.',
  userIntent:
    'A printed page must not become a script host because a document was assembled one character at a time, and the person printing a pedigree should not lose their logo while that is guaranteed.',
  restorePlaybook: [
    'If a print stage ever stops rendering a legitimate document, the first suspect is the fixed-point loop: reproduce with the body in `sanitizePrintStageHtml` and confirm it stabilises within eight passes before loosening anything.',
    'The `data:image/` exception is deliberate. Do not extend it to `data:image/svg+xml` or to any navigation attribute: SVG can carry script and a navigation `data:` URL becomes a document.',
    '`npm run verify:coverage` covers all three suites; `npx tsx scripts/verify-chunk-graph.ts` is unaffected because no import moved.',
  ],
};
