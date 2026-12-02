/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-454, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_454: ImprovementProse = {
  summary:
    'Replaces the developer-grade first run with a Getting Started flow. A fresh install now initializes as `buildEmptyShellSnapshot()` — the preset species and no records — on every automatic path: fresh SQLite, missing bytes, empty store, ephemeral/private-browsing mode, the fallback snapshot, startup crash recovery and `loadSnapshot`’s fallback. Sample herds are seeded only when a keeper chooses them in Getting Started, when they press Load a sample herd on Home, or when an explicit reset asks for them back (`initialSeed: \'sample\'`, or the legacy `allowSeedFresh` recovery path). `src/domain/onboarding.ts` classifies the workspace (`evaluateSetupState`: pristine, sample counts, real counts, sample species, completion), on top of the existing `hasNonTestingWorkspaceData` and `isSampleTestingId`; two optional settings fields (`setupCompletedAt`, `initialWorkspaceMode`) are threaded through the row mapper, writer, backup sanitizer and sync allowlist so an export round-trips them and an older build ignores them; `workspaceNameOnboarded` still suppresses the prompt for returning and imported users. Getting Started itself is three steps — name, species, data — with the empty workspace as the recommended default, computed sample-herd counts from the same builder that seeds them, and a device-tier budget check that refuses a sample herd over the tier’s recommended record count instead of crashing the tab. `addSampleDataForSpeciesAction` and `removeAllSampleDataAction` replace the 11 per-species buttons as the primary path (the Development screen’s seed action shares the same builder); the Home and Settings strips show how many sample rows remain, remove them after a two-step confirmation that names the counts and says only sample records are touched, and Home carries a Sample chip on any species card that still holds testing rows. Importing a species now purges that species’ sample rows inside the same `replaceSnapshot` write, announced in the preview and in the receipt. The wiped-storage recovery modal’s single misleading “Start Fresh (Reset & Load Sample Starter Herds)” is split into Start Over with an Empty Workspace and Reload Sample Data, each with its own confirmation, and the Home name prompt starts empty and says Save Workspace Name.',
  userIntent:
    'The owner’s memo (recorded in `handoff-click-through-audit.yaml` under `deferred:`) said the 11-species sample workspace is a testing convenience, not the intended new-user experience: a new keeper should choose between that sample herd and their own setup, and sample records and real records must never be silently mixed. The chosen shape — three steps with the empty workspace as the default, an equally visible sample option with computed counts and a tier gate, a hard per-import purge, one global add/remove pair, and plainly named recovery resets — follows that memo. Vocabulary is `sample data` to users while internal ids stay `seed-*`, and the Development screen keeps its developer wording.',
  restorePlaybook: [
    'Keep every automatic seeding path on the empty shell. If a new recovery branch is added to `webSqliteAdapter.initializeLocked`, route it through `buildSeedSnapshot()` rather than importing `buildFullPredefinedSampleSnapshot` directly; the `initialSeed` option already takes precedence over `allowSeedFresh`.',
    'Do not pre-fill the Getting Started name field or the Home name banner with `snapshot.settings.workspaceName`: the pre-filled “Copper Creek” was read as the app naming the workspace for the keeper. `buildSetupCompletionPatch` is the only place the default `My Workspace` is applied.',
    'Keep the per-species sample purges. `purgeSpeciesTestingDataPure` and the species-hub buttons are the fine-grained control behind the global remove action and behind the import purge; deleting them would make removal all-or-nothing.',
    'Counts are computed at render time (`evaluateSetupState`, `countSpeciesTestingRecords`); 11 species, 1,988 animals and 2,192 records are today’s measured numbers, not constants, so never hard-code them in copy or tests.',
    'The boot lock covers `src/App.tsx`: a route-composition change there needs `npm run relock:boot` in the same commit.',
  ],
};
