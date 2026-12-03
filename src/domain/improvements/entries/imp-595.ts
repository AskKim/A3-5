/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A keeper's calendar can now be read into the app: each species gets a short code,
 * entries like "RAB - bred Buck x Dam" are matched against the herd, and everything that does not match
 * is kept and shown instead of being silently skipped.
 * PART 2 — FOR AI / DEVELOPERS: IMP-595, allocated from `claims/IMP-595.json` (claimToken below).
 *
 * Import is the inverse of the calendar export that already existed, and it is deliberately a review
 * rather than a write:
 *
 * - `calendarImportSettings.ts` owns the three pieces of vocabulary an entry needs: a species code
 *   (2–3 alphanumerics, upper-cased, one species per code, keyed by species name so every existing
 *   record already carries the key), which animal string the title uses (`name`, `tattoo` or `full`),
 *   and which side of the pairing is the sire (`sire-first`, `dam-first` or `either`). It is stored in
 *   the settings `extra_settings_json` block and read back through the same normaliser on backup
 *   restore, so no schema migration and no per-species column.
 * - `features/ics-calendar/icsReader.ts` reads titles back out of an `.ics` file: unfolded lines,
 *   unescaped text, DATE and DATE-TIME starts, skipped untitled events and non-event components.
 * - `calendarImportMatching.ts` reads the grammar tolerantly — `bred`/`breed`/`bread`, `x`/`×`/`cross`,
 *   the code in any case — resolves the species from its code, resolves each animal by the chosen
 *   identifier (with a unique partial-word match, so `Buck` finds `Copper Creek Buck`), swaps the pair
 *   when only the recorded sexes fit that way, and offers the closest name or tattoo within two edits
 *   as a suggestion. Every event yields one row: unknown code, unmatched animal and unreadable title
 *   are statuses, never drops.
 * - `CalendarImportModal` shows matched rows by default and every entry behind one checkbox, with a
 *   species-animal picker on each unmatched row. A suggestion is preselected but never counted as a
 *   match until the keeper confirms it, and nothing is written while the review is read-only.
 *
 * `SettingsAndSyncScreen` assigns the codes and opens the review from the calendar section. Measured:
 * 27 unit tests across settings, reader and matcher, plus a 4-test render suite that drives the dialog
 * with a fake `.ics`.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_595: ImprovementEntry = {
  id: 'IMP-595',
  claimToken: '57492526-f755-46d5-955e-3052b7b98811',
  title: 'A Calendar Can Be Read Back In, Matched By Species Code, And Reviewed Before Anything Is Written',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/calendarImportSettings.ts',
    'src/domain/calendarImportMatching.ts',
    'src/domain/calendarImportSample.ts',
    'src/features/ics-calendar/icsReader.ts',
    'src/components/CalendarImportModal.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/domain/models.ts',
    'src/domain/workspaceBackupParsing.ts',
    'src/storage/sqliteRowWriters.ts',
    'src/storage/sqliteRowMappers.ts',
    'src/domain/__tests__/calendarImportSettings.test.ts',
    'src/domain/__tests__/calendarImportMatching.test.ts',
    'src/features/ics-calendar/__tests__/icsReader.test.ts',
    'src/components/__tests__/calendarImportModal.render.test.tsx',
    'docs/plans/handoff-calendar-import.yaml',
    'src/domain/improvements/claims/IMP-595.json',
    'src/domain/improvements/entries/imp-595.ts',
    'src/domain/improvements/prose/imp-595.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/calendarImportSettings.ts',
      requiredSubstrings: [
        'SPECIES_CALENDAR_CODE_PATTERN',
        'normalizeSpeciesCalendarCode',
        'speciesClaimingCode',
        'withSpeciesCalendarCode',
      ],
    },
    {
      filePath: 'src/domain/calendarImportMatching.ts',
      requiredSubstrings: ['parseCalendarEventTitle', 'matchCalendarEvents', 'findSuggestion'],
    },
    {
      filePath: 'src/domain/calendarImportSample.ts',
      requiredSubstrings: ['buildCalendarImportSample', 'misspellOnce', 'usesHerdNames'],
    },
    {
      filePath: 'src/components/CalendarImportModal.tsx',
      requiredSubstrings: ['Show every calendar entry', 'rowConfirmedDam'],
    },
    {
      filePath: 'src/components/settings-sync/CalendarSection.tsx',
      requiredSubstrings: ['Calendar import codes', 'withSpeciesCalendarCode'],
    },
  ],
};
