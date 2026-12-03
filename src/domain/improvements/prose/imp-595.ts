/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-595, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders the same words without them riding in the
 * data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_595: ImprovementProse = {
  summary:
    'The calendar export shipped first; the import was the half a keeper actually needs when their breeding dates already live in Google Calendar or a phone calendar. Every species now takes a two-or-three character code (`RAB`), stored in workspace settings, compared case-insensitively and never shared between two species — saving `rab` on a second species keeps the first owner and reports it instead of silently moving the prefix. Entries read like `RAB - bred Buck x Dam`, and the matcher deliberately accepts what people and voice-to-text actually write: `bread`, `breed`, `x`, `×`, `cross`, a code in either case, either animal order when the recorded sexes settle it, and a single animal name that is part of a longer one (`Buck` for `Copper Creek Buck`) as long as only one animal fits. `features/ics-calendar/icsReader.ts` brings titles back out of an `.ics` file, unfolding and unescaping them first, so the same review works with no Google account at all. The review dialog shows what matched, hides the rest behind one "Show every calendar entry" checkbox for the keeper hunting a typo, and gives every unmatched row a picker of that species’ animals preselected with the closest name or tattoo (within two edits) — but a suggestion is not a match until the keeper confirms it, and the dialog writes nothing, so no wrong pairing can become a record while the apply step is still being built. 27 unit tests cover the code rules, the reader and the matcher; a 4-test render suite drives the whole dialog from a fake `.ics`, including the near-miss suggestion and the reveal.',
  userIntent:
    'The owner cannot fetch a Google key until the evening, so asked for the rest to be built now: assign a two-to-three letter code per species from the species page, read the calendar in, match what can be matched, and "maybe a modal is the right answer" showing everything that matched — with the whole calendar available behind a checkbox when something is missing — and to test that with a fake `.ics` rather than waiting for Google. Codes must be case-insensitive and unique per species; entries carry the code even when the animals cannot be reconciled, so unmatched rows must be kept and offered for manual matching, including the common voice-to-text slips like `bread` for `bred`.',
  restorePlaybook: [
    'The walk-through sample is generated from the keeper\u2019s herd (`buildCalendarImportSample`), never a checked-in fixture: a fixed file would stop matching the moment the herd changed, and the four cases — match, near miss, unknown code, non-pairing — are the whole point of the test button.',
    'Codes are keyed by species name, not id, because every animal, breeding and task already stores the name — renaming a species reassigns its code, and a code whose species was deleted simply stops matching (the row is reported, not dropped).',
    '`normalizeCalendarImportSettings` is the only writer: it upper-cases, rejects anything outside 2–3 alphanumerics, sorts keys before de-duplicating so the survivor never depends on insertion order, and falls back to `name`/`either` for unknown values.',
    'A suggestion must stay visually preselected but excluded from the matched count (`rowConfirmedDam` / `rowConfirmedSire`): counting it as a match is how an unconfirmed guess becomes a breeding record.',
    'The matcher never crosses a species boundary for either matching or suggestions, and skips archived animals, so a same-named animal in another species cannot be offered.',
    'When the apply step lands, create through `logBreedingWithCascade` with the event date as the bred date and the species profile’s gestation for the due date; do not write from the modal directly.',
  ],
};
