/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-441, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_441: ImprovementProse = {
  summary:
    'Taking the facades (IMP-429) removed the forty-six flat attributes at the shell, but the screen still unpacked thirty-two bound actions from `bindSpeciesDashboardActions`, and twenty-one of them were a renamed store method reached through a name its panels happened to use. The screen calls the store now: `store.saveTask`, `store.assignAnimalToCage`, `store.deleteSpeciesProfile`, `store.hydrateSnapshotForExport`, `store.copyTaskAppLink` and the rest appear at the line that uses them, with the `void` prefixes and the `await`s kept verbatim. `speciesDashboardStoreProps.ts` holds six adapters only: `onMoveHubBlock` and `onReorderHubBlocks` (the `activeSpeciesName` first argument), `onLocateConflicts` (same), `onMigrateAnimalsSpecies` (which answers `void` because `SpeciesMigrationModal` cannot take the migration result), `onExportTaskToCalendar` (the `.ICS` title built from the snapshot) and `onHideSummaryGrid` (the silent summary-grid patch). Dead fallbacks went with the bindings: the Scheduler Gantt no longer carries a stand-in reschedule, reconcile or delta handler behind a prop that is always supplied, and the optional chaining on the capacity, rating and quick-checkoff handlers is gone because the store method is always there. The seam test now pins its own surface (`Object.keys(actions).sort()`), so a renamed store method bound back into the object fails before any render suite runs.',
  userIntent:
    'The facade door was the payoff, but a screen that must still ask a seam for a renamed store method has not stopped carrying a flat action list; it moved it one file over. Calling `store.*` where the call is made keeps one name per action and leaves the seam for the four cases a plain call cannot express.',
  restorePlaybook: [
    'Do not re-grow `bindSpeciesDashboardActions` into a list of renamed store methods: a `void` prefix belongs at the call site, and only an argument that must be derived or normalised belongs in the seam.',
    'Keep `onMigrateAnimalsSpecies` in the seam while `SpeciesMigrationModal` accepts `Promise<void> | void`; `migrateAnimalsSpecies` answers `Promise<SpeciesMigrationResult | null>` and is not assignable without the wrapper.',
    'Run `npm run verify:facades` and `npm run verify:contract` after touching the seam, and the five hub suites (`speciesDashboardStoreProps`, `speciesDashboardHub`, `speciesDashboardCageAndShow`, `moduleGating`, `screensSmoke`) before landing.',
  ],
};
