/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Seven of the eleven security alerts that run 5 called "no code work left"
 * are code after all — three regexes that miss the end tag the browser actually accepts, a strip
 * that could hand back markup at its cap, and two test assertions that accept a look-alike URL — and
 * this entry fixes them with the two seams the same review found: a share body parsed before its
 * caps apply, and a logo rendered outside the raster sanitiser.
 * PART 2 — FOR AI / DEVELOPERS: IMP-517, allocated from `claims/IMP-517.json` (claimToken below).
 *
 * CodeQL's `js/bad-tag-filter` was reported three times, on `suggestionsBacklog.ts`,
 * `universalPedigreeImporter.ts` and `verify-indexability.ts`, and each was right in the same way:
 * `<\/script\s*>` matches `</script >` but not `</script data-x>`, which the HTML parser reads as
 * the same end tag, because an end tag's attributes are ignored rather than part of its name. A
 * block whose end tag carried one was never matched as a block. All six regexes now accept any end
 * tag (`\b[^>]*>`), and each call site still strips every residual tag afterwards.
 *
 * `sanitizePrintStageHtml` returns `''` when the strip is still changing at its eight-pass cap,
 * instead of the last stripped value: a body can be built so each pass produces one more forbidden
 * construct, and the last value of such a body can itself still carry `<script>`. An empty stage is
 * a document that was not printed, which is the only answer that is never markup.
 *
 * Two new seams, found by reading rather than by the scanner:
 * - `intakeSharedFiles` applied its caps to the `File` list *after* `request.formData()` had buffered
 *   the whole body, so a 3 GB share still landed in memory before the first `file.size` comparison.
 *   A declared `content-length` over the total cap (plus the multipart overhead allowance) is now
 *   refused before the parse, with the same `too-large` sentence and the same 303 redirect.
 * - The settings screen rendered the stored workspace logo straight into `<img src>`; the storage
 *   layer and the state setter both sanitise it, but the sink now carries its own guarantee through
 *   `sanitizeSafeRasterImageDataUrl`, so a future writer that skips both cannot reach the DOM.
 *
 * The two `js/incomplete-url-substring-sanitization` rows were test assertions: `url.includes(
 * 'rabbit.org')` also accepts `https://evil.example/?next=rabbit.org`. They compare the parsed
 * hostname now, and the suite proves the look-alike is rejected.
 */
import type { ImprovementEntry } from '../types';

export const IMP_517: ImprovementEntry = {
  id: 'IMP-517',
  claimToken: '42aa666d-e626-4dad-86a2-75ea4c35a90b',
  title: 'Share And Sanitiser Inputs Are Refused At The Parser, Not After It',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/suggestionsBacklog.ts',
    'src/domain/importers/universalPedigreeImporter.ts',
    'scripts/verify-indexability.ts',
    'src/features/document-export/printStagePresenters.ts',
    'src/domain/shareTargetIntake.ts',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/domain/__tests__/suggestionsBacklog.test.ts',
    'src/domain/__tests__/shareTargetIntake.test.ts',
    'src/domain/__tests__/healthReference.test.ts',
    'src/components/__tests__/printPreviewHelpers.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/shareTargetIntake.ts',
      requiredSubstrings: ['isDeclaredShareBodyTooLarge', "request.headers.get('content-length')"],
    },
    {
      filePath: 'src/domain/importers/universalPedigreeImporter.ts',
      requiredSubstrings: ['HTML_SCRIPT_BLOCK_RE = /<script\\b[^>]*>[\\s\\S]*?<\\/script\\b[^>]*>/gi'],
    },
    {
      filePath: 'src/components/SettingsAndSyncScreen.tsx',
      requiredSubstrings: ['safeBreederLogoDataUrl'],
    },
    {
      filePath: 'src/domain/__tests__/healthReference.test.ts',
      requiredSubstrings: ['hostIsRabbitOrg'],
    },
  ],
};
