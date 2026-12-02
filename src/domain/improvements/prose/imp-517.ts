/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-517, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders the same words without them riding in the
 * data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_517: ImprovementProse = {
  summary:
    'Seven of the eleven open code-scanning alerts A3-5 carried were code after all: three block regexes that only accepted a bare end tag, a print-stage strip that could return markup at its cap, and two test assertions that compared a substring of a URL. The regexes now accept any end tag the HTML parser accepts, the strip refuses a body it cannot settle, and the assertions read the parsed hostname. Two seams found by reading are closed in the same pass: a share body is refused from its declared length before `formData()` buffers it, and the workspace logo renders through the raster sanitiser at the sink.',
  userIntent:
    'Clearing a security queue should mean the hole is gone, not that the alert was argued away. The person sharing a file into the app and the person printing a pedigree should both get the protection the code claims it gives them.',
  restorePlaybook: [
    'If the print stage ever renders blank, check for a body that cannot settle inside eight passes: `sanitizePrintStageHtml` now returns `\'\'` rather than a half-stripped value, and the suite has the twelve-layer payload that proves it.',
    'The intake guard refuses a declared `content-length` over the total cap plus a 64 KiB multipart allowance. Do not remove it to make a share work: a body that large was going to fail the per-file caps after it had already been buffered.',
    'Run `npm run verify:improvements`, `npm run verify:entries` and `npm run verify:coverage` after touching any of the ten files; the sanitiser and intake suites are where the behaviour lives.',
  ],
};
