/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-454, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_454: ImprovementProse = {
  summary:
    "A first run used to land in a fully populated sample barn: eleven species, 1,988 sample animals, 2,192 records and the sample herd's own name sitting in the workspace field, with nothing on screen saying any of it was test data. The first slice of the onboarding handoff replaces that guess with a state. `src/domain/onboarding.ts` exposes `evaluateSetupState(snapshot)`, which reports whether the workspace is pristine (`!hasNonTestingWorkspaceData`), how many sample records and species remain (`countSpeciesTestingRecords`, the same predicate the per-species badges use), how many real records exist (non-`seed-` rows plus real photos, custom species and species memos), and whether Getting Started should be shown at all — true only for a workspace with no records, no `setupCompletedAt` and no onboarded name. `WorkspaceSettings` gains two optional fields, `setupCompletedAt` and `initialWorkspaceMode`, threaded through the SQLite row mapper and writer, the backup reader and the input allowlist, so a backup round-trips them and an older build simply ignores them. Every automatic seed path now writes `buildEmptyShellSnapshot()` instead: the private-browsing ephemeral session, a fresh install, an empty SQLite store, the fallback store, the no-database read path and the emergency startup recovery. The sample herd is no longer written by anything except an explicit action — the per-species seed and the factory reset still call the sample builder directly. `allowSeedFresh` keeps its meaning as the owner's fresh start after corruption and now lands on an empty workspace, which the recovery copy will be split into on the next row. The three storage suites that pinned the old seeded boot were updated to the new contract rather than loosened, and `onboarding.test.ts` covers brand-new, grandfathered sample-only, mixed, imported, completed, purged and custom-species states.",
  userIntent:
    'The owner decided on 2026-12-01 that the eleven-species sample workspace is a testing convenience, not the intended new-user experience: a new user should choose between that sample herd and their own setup. The plan ships the state and seed change first, before the screen, so the visible work has a real decision to read instead of a guess.',
  restorePlaybook: [
    'To put sample data back in front of a new user, do it in the Getting Started screen or the Home strip — never by restoring a `buildFullPredefinedSampleSnapshot()` call to a boot or recovery path. `verify:improvements` pins the forbidden markers in `webSqliteAdapter.ts` and `useStartupHydration.ts`.',
    'The classifier is the single definition of "brand new": a new screen or badge calls `evaluateSetupState(snapshot)` instead of comparing seed ids itself, or the prompt and the label will disagree.',
    '`setupCompletedAt` and `initialWorkspaceMode` are optional on purpose. Making them required breaks older backups, and making `initialWorkspaceMode` a persisted column renames storage for no gain — the row writer already carries both in `extra_settings_json`.',
    'If a recovery flow needs to reload the sample herd, that is the explicit `Reload Sample Data` action on the next row; `allowSeedFresh` is the "start over empty" half and must stay empty.',
    'A grandfathered sample-only install deliberately does not get the setup screen: it has sample rows, so `needsGettingStarted` is false and the one-time Home sample notice is the correct surface for it.',
  ],
};
