/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-469, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_469: ImprovementProse = {
  summary:
    'Builds the Getting Started experience and the sample-data lifecycle on top of IMP-454’s classifier. `GettingStartedScreen` is three steps — workspace name, species, data — mounted by the shell (lazily, so the boot chunk keeps its budget) before any route while `evaluateSetupState(snapshot).needsGettingStarted`, with the Import / Export hub still reachable so the import choice can hand off. The name field starts empty; the species step lists the presets with their computed sample-herd size and always keeps one species selected; the data step offers an empty workspace as the recommended default, a sample herd with the same computed counts, and an import. The sample option is gated on the device tier’s `maxRecommendedRecords` through `evaluateSampleSizeBudget`, which names both numbers instead of letting a Tier 1 phone load 2,192 records. `addSampleDataForSpeciesAction` loads the chosen species’ sample herds in one write and is shared with the Home strip and the Development seed action; `removeAllSampleDataAction` folds `purgeSpeciesTestingDataPure` over `collectSampleSpeciesNames` in one write and reports the counts. `SampleDataNotice` renders on Home and Settings: the sample count with Explore more and Remove all, a two-step confirmation that names the computed counts and says only sample data is touched, and a “Trying things out? Load a sample herd” affordance when the workspace is empty. Home species cards, the species hub header and the herd registry carry a Sample chip while they hold sample rows, the registry adds a Sample filter and asks once before the first own animal joins a species that still holds sample rows, a sample-only workspace opens on the Active herd instead of the archived ancestors, the empty hub leads with Register your first animal, and the Development screen factory reset is labelled as a sample reload while its seed action calls the same global `addSampleData`. `applyPlatformImportPreview` purges the sample rows of every species in `preview.speciesDetected` inside the same `replaceSnapshot` write, the importer preview says so before the commit, and the receipt reports what was removed. The wiped-storage modal’s single “Start Fresh (Reset & Load Sample Starter Herds)” is split into Start Over with an Empty Workspace (`initialSeed: \'empty\'`) and Reload Sample Data (`initialSeed: \'sample\'`), each with its own confirmation copy, and `webSqliteAdapter` now takes `initialSeed` so only that explicit action seeds samples while every other path starts empty.',
  userIntent:
    'The owner’s memo said the sample workspace is a testing convenience, not the new-user experience: a new keeper chooses, and sample and real records never mix silently. Rows 3–7 are that choice made visible and reversible: three steps with the empty workspace as the default, a sample option with real counts and a tier gate, one global add/remove pair, a hard per-import purge stated before and after, and recovery actions whose names match what they do.',
  restorePlaybook: [
    'Keep `App.tsx` composition-only for this feature. The screen is a lazy named route import; making it eager would move the sample-data builder’s weight into the boot chunk and break the chunk budget.',
    'Do not pre-fill the Getting Started name field or the Home name banner with `snapshot.settings.workspaceName`: the pre-filled “Copper Creek” read as the app naming the workspace for the keeper. `buildSetupCompletionPatch` applies the default `My Workspace`.',
    'Keep the per-species sample purges. `purgeSpeciesTestingDataPure` and the species-hub buttons are the fine-grained control behind the global remove action and behind the import purge.',
    'Counts are computed at render time (`evaluateSetupState`, `countSpeciesTestingRecords`); 11 species, 1,988 animals and 2,192 records are today’s measured numbers, not constants.',
    'The sample reload is `initialSeed: \'sample\'`; `allowSeedFresh` only skips the wiped-storage pause and must stay empty, or the recovery modal’s two buttons mean the same thing again.',
    '`src/App.tsx` is boot-locked: route-composition changes there need `npm run relock:boot -- --write` in the same commit.',
  ],
};
