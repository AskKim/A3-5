/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-562.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_562: ImprovementProse = {
  summary:
    'The show-class helper documented "calendar months at show date" but divided the day count by 30.4375, the average Gregorian month. Because an average month is longer than most real month spans, an animal that was exactly six (or eight, or three) months old on the show date was classified one bracket too young: 2025-02-10 at 2025-08-10 printed Junior instead of Intermediate, and 2025-10-10 printed Intermediate instead of Senior. The same function fell back to the UTC date when no show date was supplied, so a breeder west of UTC saw the animal aged from 18:30 local onward. It now counts whole calendar months with month-end clamping through `calendarMonthsBetweenIso` and falls back to `todayDateIso()`.',
  userIntent:
    'The age class printed on the entry form and on the remark cards is what a judge reads off the cage card, so a bracket that is one class young is a wrong entry, not a cosmetic label.',
  restorePlaybook: [
    'Pin the three exact anniversaries and the day before each one: the failure only shows up on the boundary, which is why a mid-month fixture never caught it.',
    'Keep the month-end clamp: Jan 31 → Feb 28 has to count as one month, or a February show reads a January-born animal as not yet a month old.',
    'The UTC fallback is fixed in `showDocuments.ts` only. Nine document generators still stamp an issue date with `nowIsoUtc().slice(0, 10)` — `alternativeCertificates.ts:190` and `:403`, `shareablePedigreeCard.ts:316`, `syncAndExports.ts:1185`, `batchPrint.ts:587`, `:871`, `:1050`, `pdfExporter.ts:374` and `breederShowcase.ts:128` — and each needs its own check that the stamp is a local issue date before it moves to `todayDateIso()`; they were left for a follow-up rather than half-changed here.',
  ],
};
