/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-292, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_292: ImprovementProse = {
  summary: 'Q7 follow-through. `src/components/speciesDashboardStoreProps.ts` is the first real consumer of `src/hooks/workspaceStore/storeFacades.ts`: `buildSpeciesDashboardScreenProps` takes the facade `Pick` intersection (shell minus the two keys the shell already narrows, plus animal, photo, backup, sync, species, calendar and husbandry) and returns `ComponentProps<typeof SpeciesDashboardScreen>`, so the prop type of the screen stays the single source of truth and a prop added there fails to compile in the builder. It lives in `src/components/` because `verify:layers` rejects app -> hooks and app -> components and a builder needs both. The wiring moved out of `src/App.tsx` verbatim: the same `void` prefixes, the same `activeSpeciesName` first argument, the same async wrapper, so the screen and its three render suites (screensSmoke, speciesDashboardHub, moduleGating) are untouched. `src/App.tsx` 2,496 -> 2,430 lines, with its SHA-256 regenerated in `BOOT_ENTRY_LOCK_CHECKSUMS` in this commit. The cloned `downloadOfflineIcsForTasksAction` in `useTaskCalendarActions.ts` is deleted: the one in `useBreedingAndTasks.ts` (pinned by IMP-280) is imported by the calendar slice, so the offline copy, the share-sheet fallback and the alarm note have one owner and cannot drift apart. `useTaskCalendarActions.ts` 555 -> 485 lines. Measured: 113 chunks / 646 static edges / 25 cycles, largest chunk 372 KiB, precache 143 entries / 6,448 KiB, boot 32 chunks / 1,214 KiB of the 1,215 KiB ceiling, so every code budget held. The only raise is prose: `dataChunkKiB` 841 -> 845 KiB, which is this entry being rendered into the registry data chunk, and the older numeric pin for that budget is now a shape token so the next entry does not break it.',
  userIntent: 'The nine store facades covered the whole store surface and were imported by nothing, so App.tsx still wired the species dashboard field by field and the only record of which store key feeds which callback lived in that boot-locked file. The .ICS download was simultaneously maintained as two near-identical functions in two slices.',
  restorePlaybook: [
    'A screen props builder lives in `src/components/` and takes the facade Picks plus the shell callbacks; `src/app/` cannot host it because app may not import hooks or components.',
    '`downloadOfflineIcsForTasksAction` lives in `useBreedingAndTasks.ts`; the calendar slice and the task lists both import it, so a message change happens once.',
    'Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever the dashboard block changes, then re-run `npm run build` and `npm run verify:chunks`.',
  ],
};
