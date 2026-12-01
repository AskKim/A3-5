/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-311, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_311: ImprovementProse = {
  summary: '`src/domain/reportGenerators.ts`: the 28 cases of `buildReportBody` became 28 module-level builders (`birthCalendarMarksReport`, `rosterReport`, `weightGainReport` and so on) that each take `(ctx, helpers)` and return a `ReportBody`, with the shared `spShows`, `matchesFilter` and `matchesBreedingFilter` closures carried in a typed `ReportBodyHelpers`. `buildReportBody` is now a 144-line dispatcher of 28 one-line routing cases plus the default block and the three shared helpers; the largest builder body left is `breedWithReport` at 128 lines. The case bodies moved verbatim, which was checked rather than assumed: a script extracted every old case body, dedented it by four spaces and required an exact substring match in the new file, 28/28 identical, and the 28 case comments stayed as the switch labels. No imports were added or removed, so on its own the change keeps the chunk graph at 113 chunks / 644 static edges / 24 cycles and leaves the boot allowlist untouched. Its measured cost is the per-builder signature and destructuring: `precacheKiB` 6,472 -> 6,477 (+5 KiB) against an unchanged `largestChunkKiB` 374, and `dataChunkKiB` 861 -> 863 is this entry prose. The trunk it merged onto had meanwhile deleted two cycles and moved both budgets for its own slices, so the numbers the final tree carries are the ones measured on the merged tree, once with `--write-budget` rather than taken from either side. Gates on the change: `npm run lint` 0, the three report suites 30/30, `npm run build` 0.',
  userIntent: 'The audit backlog flagged `buildReportBody` as a single 2,475-line function, and it was one: a 28-case switch whose cases ran 48 to 128 lines each, so every reader and every diff had to page through all 28 report templates to see one.',
  restorePlaybook: [
    'Report templates live beside the dispatcher in `src/domain/reportGenerators.ts`; a new template is one `case` key plus one builder, never an inline body.',
    'Shared filtering goes through `ReportBodyHelpers`; a builder that needs a new shared closure adds it to the interface and to the single construction site in `buildReportBody`.',
    'Verify a mechanical move by comparing bodies against `git show HEAD:<path>` rather than by eye, then re-run `npm run lint`, the report suites and `npm run build && npm run verify:chunks`.',
  ],
};
