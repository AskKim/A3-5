/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-247, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_247: ImprovementProse = {
  summary: 'Adds journalScreen.deep.render.test.tsx (14 renders) over three dated entries across two months. Covered: the empty journal with its first-entry call to action, the KPI row (totals, active months, pins, average rating, five-star count), full-text search with its clear control and tag-chip search, category toggles with their counts, minimum-rating, pinned-only and month filters, the no-match panel and its Reset All Filters, the month and date grouping with linked-animal drilldown, entry creation with a chosen category, star rating, pin, normalized tags and a linked animal, the empty-entry guard, a refused save that keeps the editor open, editing an existing entry with its id, the formatting toolbar and emoji palette with write/preview round-trip, quick star/pin/checklist patches from a card, delete confirm and cancel, the Markdown and CSV exports with their filenames and payloads, the printable journal book, and the hub and memo navigation. JournalScreen goes 28.1% to 89.2% statements (branches 85.7%, functions 87.8%, lines 90.1%); components rise to 63.01/54.53/54.56/64.72, so component floors move to 61/53/53/63. Totals 71.86/61.73/63.09/73.62 sit above the global floors. Not walked: the requestAnimationFrame selection restore after a toolbar format, the post-settle cooldown branch of the submit lock, the emoji insertion position beyond the palette render, and the print preview’s own modal body (covered by its own slice).',
  userIntent: 'The journal is where a breeder records kindlings, show prep and health notes, and it is the only screen that can rewrite an entry in place from the timeline. Nothing drove it, so a tag chip that searched the wrong text, a star click that patched the wrong record, a refused save that closed the editor and lost the note, or an export that wrote an empty file would all have shipped unnoticed.',
  restorePlaybook: [
    'The screen takes an ActiveSpeciesData slice; set journalEntries on it and keep herdById populated or linked-animal chips disappear.',
    'The vi.mock factories must not capture module-scope consts (hoisting), so route the download spy through a function declaration or a mockClear in beforeEach as this suite does.',
    'jsdom blocks a required-field submit, so drive the empty-entry guard with fireEvent.submit on the dialog form rather than clicking the submit button.',
    'normalizeJournalTags keeps the first spelling it sees, so a "Coat, spring, Coat" input saves as Coat and spring.',
    'Entry titles repeat as headings and in aria-labels; scope queries with within(article) via the level-3 heading.',
    'Star, pin and checklist clicks all funnel through the keyed action lock, so await waitFor on the callback count instead of asserting synchronously.',
  ],
};
