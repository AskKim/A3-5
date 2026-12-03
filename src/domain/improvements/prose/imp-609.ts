/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-609, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_609: ImprovementProse = {
  summary:
    "Measured on 2026-12-03 at `33814e69` and still live at the next tip `52ab67b7` (the file is byte-identical between them). With `{ Rabbit: 'RAB', Goat: 'GOA' }`, `withSpeciesCalendarCode(settings, 'Rabbit', 'GOA')` returned `{ Goat: 'GOA' }`: the helper removed Rabbit's entry because the caller was editing Rabbit, then `normalizeCalendarImportSettings` dropped the duplicate `GOA` because Goat already held it — so the save both failed and erased the code Rabbit had. `CalendarSection` saves on blur through that helper while showing *Used by Goat* beside the field, which means the keeper sees the warning, types anyway or tabs away, and loses a code they never asked to clear. The writer now asks `speciesClaimingCode` first: a code another species owns leaves the settings unchanged, and the field falls back to the code the species still has. Measured after the fix: `{ Rabbit: 'RAB', Goat: 'GOA' }`, including when the typed code is lowercase. Moving a code between species stays possible — clear the holder first — which is what the live hint already suggests.",
  userIntent:
    'A keeper tries a code on a second species, the page says it is taken, and their species loses the code it had — a silent setting loss with no error and no undo beyond re-typing the old code from memory.',
  restorePlaybook: [
    "Reproduce it: `withSpeciesCalendarCode(normalizeCalendarImportSettings({ speciesCodes: { Rabbit: 'RAB', Goat: 'GOA' } }), 'Rabbit', 'GOA')` — before the change the map came back as `{ Goat: 'GOA' }`; after it, `{ Rabbit: 'RAB', Goat: 'GOA' }`.",
    'Do not "fix" this by letting the newcomer win: that steals a code from a species the keeper did not touch, which is the same data loss the other way round.',
    'Keep the refusal inside the domain writer, not only in the component: the review/importer and any future screen call the same helper, and a UI-only guard is the shape of hole this repo keeps paying for.',
    'Re-prove with `npx vitest run src/domain/__tests__/calendarImportSettings.test.ts` (11 tests).',
  ],
};
