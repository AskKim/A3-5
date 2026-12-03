/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-603, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_603: ImprovementProse = {
  summary:
    "Probed on 2026-12-03 at `afbaf6e6` by calling `withSpeciesCalendarCode`, `speciesCodeFor` and `normalizeCalendarImportSettings` directly. The reader is deliberately case-insensitive on the species name — `speciesCodeFor` documents that imported v1 backups carry `rabbit` where newer workspaces store `Rabbit` — but the writer keyed only on the exact spelling the editor passes. In a workspace whose species map came from such a backup, `CalendarSection` saves on blur with `withSpeciesCalendarCode(calendarImport, sp.name, draft)`, so clearing `Rabbit`'s field deleted a key that was not there, the stored `rabbit: 'RAB'` survived, and `speciesCodeFor` kept answering `RAB`: the keeper clears the code and the code stays. Setting a new code under the other spelling created a second key, which normalization then settles by sort order rather than by the edit. The writer now drops every spelling of the species the reader would match and writes the caller's spelling, so a clear reaches the stored key and a save replaces it; the measured before/after is `{ rabbit: 'RAB' }` surviving a clear against `{}` after it.",
  userIntent:
    'A keeper who restores an old backup cannot clear or change a species calendar code: the field looks empty or changed, the save reports success, and the importer keeps matching the code the keeper just removed.',
  restorePlaybook: [
    "Reproduce it at the domain level: `normalizeCalendarImportSettings({ speciesCodes: { rabbit: 'RAB' } })` then `withSpeciesCalendarCode(that, 'Rabbit', '')` — before the fix the map still held `{ rabbit: 'RAB' }`; after it the map is empty.",
    'Keep the read and write halves symmetrical: any new lookup of `speciesCodes` must normalize the name the same way (`normalizeSpeciesCodeKey(name).toLowerCase()`), or the same divergence returns through a different door.',
    "Do not change which spelling is written: the caller's name is what the settings page shows, and normalization keeps one entry per species either way.",
    'Re-prove with `npx vitest run src/domain/__tests__/calendarImportSettings.test.ts` (10 tests).',
  ],
};
