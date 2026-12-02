/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out whether this workspace is brand new, holds only the built-in
 * sample herds, or holds the keeper's own records — and therefore whether Getting Started opens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure setup-state classifier for the Getting Started flow. No DOM, no storage, no React: it reads
 * one `WorkspaceSnapshot` and returns counts plus the one boolean the shell gates on.
 *
 * "Sample" here means exactly what the per-species purge actions delete: rows whose id carries the
 * `seed-` prefix (`isSampleTestingId`), plus the rows that hang off a `seed-` animal, breeding or
 * feed batch (photos, chores, care logs, allocations). Records with no `seed-` id are the
 * keeper's own, imported or hand-entered data.
 *
 * `hasNonTestingWorkspaceData` (`backupStatus.ts`) stays the authority on "worth backing up": it
 * also counts photos, custom species and species memos. A workspace with none of those and no
 * sample rows is pristine, so Getting Started may still run.
 */

import { hasNonTestingWorkspaceData } from './backupStatus';
import {
  countSpeciesTestingRecords,
  isSameSpecies,
  isSampleTestingId,
  PREDEFINED_SPECIES_PRESETS,
  type InitialWorkspaceMode,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
} from './models';

/** Everything the shell and the screens need to decide what a new keeper sees. */
export interface SetupState {
  /** The explicit setup screen should open: nothing completed, nothing but presets present. */
  needsGettingStarted: boolean;
  /** No real records, no photos, no custom species, and no sample rows. */
  isPristineWorkspace: boolean;
  /** True once `setupCompletedAt` was stamped or the legacy name prompt was answered. */
  hasCompletedSetup: boolean;
  /** Sample animals (`seed-` ids) still in the workspace. */
  sampleAnimalCount: number;
  /** Every sample row, counting photos, chores and care logs that hang off sample animals. */
  sampleRecordCount: number;
  /** Species names that still hold sample rows, in profile order. */
  sampleSpeciesNames: string[];
  /** Rows that are not sample data — the keeper's own, imported or hand-entered records. */
  realRecordCount: number;
  /** How the workspace was started when the keeper chose it (absent on grandfathered installs). */
  initialWorkspaceMode?: InitialWorkspaceMode;
}

/** Default name written when the keeper leaves the field blank. */
export const DEFAULT_WORKSPACE_NAME = 'My Workspace';

/** Rows whose `seed-` prefix alone marks them as sample data. */
function countPlainSampleRows(snapshot: WorkspaceSnapshot): number {
  const collections = [
    snapshot.ledgerEntries ?? [],
    snapshot.processingLogs ?? [],
    snapshot.youthProjectBooks ?? [],
    snapshot.clientContacts ?? [],
    snapshot.waitlistEntries ?? [],
    snapshot.animalReservations ?? [],
    snapshot.woolHarvests ?? [],
    snapshot.mileageLogs ?? [],
    snapshot.journalEntries ?? [],
    snapshot.judgeClubs ?? [],
    snapshot.judgeAssignments ?? [],
    snapshot.judgeExpenses ?? [],
  ];
  let count = 0;
  for (const rows of collections) {
    for (const row of rows) {
      if (isSampleTestingId(row.id)) count += 1;
    }
  }
  return count;
}

/**
 * Counts every sample row in one pass. Mirrors `countSpeciesTestingRecords` but without needing a
 * species, so a sample breed, cage or ledger row under a removed species is still counted.
 */
export function countSampleRecords(snapshot: WorkspaceSnapshot): number {
  const seedAnimalIds = new Set(
    snapshot.animals.filter((a) => isSampleTestingId(a.id)).map((a) => a.id)
  );
  const seedBreedingIds = new Set(
    snapshot.breedings.filter((b) => isSampleTestingId(b.id)).map((b) => b.id)
  );
  const seedFeedBatchIds = new Set(
    (snapshot.feedBatches ?? []).filter((f) => isSampleTestingId(f.id)).map((f) => f.id)
  );

  let count = 0;
  for (const a of snapshot.animals) if (isSampleTestingId(a.id)) count += 1;
  for (const p of snapshot.animalPhotos ?? []) {
    if (isSampleTestingId(p.id) || seedAnimalIds.has(p.animalId)) count += 1;
  }
  for (const c of snapshot.cages) if (isSampleTestingId(c.id)) count += 1;
  for (const b of snapshot.breedings) if (isSampleTestingId(b.id)) count += 1;
  for (const t of snapshot.tasks) {
    if (
      isSampleTestingId(t.id) ||
      (t.linkedAnimalId ? seedAnimalIds.has(t.linkedAnimalId) : false) ||
      (t.linkedBreedingId ? seedBreedingIds.has(t.linkedBreedingId) : false)
    ) {
      count += 1;
    }
  }
  for (const l of snapshot.careLogs) {
    if (isSampleTestingId(l.id) || seedAnimalIds.has(l.animalId)) count += 1;
  }
  for (const s of snapshot.shows) if (isSampleTestingId(s.id)) count += 1;
  for (const f of snapshot.feedBatches ?? []) if (isSampleTestingId(f.id)) count += 1;
  for (const fa of snapshot.feedAllocations ?? []) {
    if (isSampleTestingId(fa.id) || seedFeedBatchIds.has(fa.feedBatchId)) count += 1;
  }
  return count + countPlainSampleRows(snapshot);
}

/** Total stored rows across every collection, sample and real together. */
export function countWorkspaceRecords(snapshot: WorkspaceSnapshot): number {
  return (
    snapshot.animals.length +
    (snapshot.animalPhotos ?? []).length +
    snapshot.cages.length +
    snapshot.breedings.length +
    snapshot.tasks.length +
    snapshot.careLogs.length +
    snapshot.shows.length +
    (snapshot.feedBatches ?? []).length +
    (snapshot.feedAllocations ?? []).length +
    (snapshot.ledgerEntries ?? []).length +
    (snapshot.processingLogs ?? []).length +
    (snapshot.youthProjectBooks ?? []).length +
    (snapshot.clientContacts ?? []).length +
    (snapshot.waitlistEntries ?? []).length +
    (snapshot.animalReservations ?? []).length +
    (snapshot.woolHarvests ?? []).length +
    (snapshot.mileageLogs ?? []).length +
    (snapshot.journalEntries ?? []).length +
    (snapshot.judgeClubs ?? []).length +
    (snapshot.judgeAssignments ?? []).length +
    (snapshot.judgeExpenses ?? []).length
  );
}

/**
 * Names of species that still hold sample rows, in profile order, followed by any sample species
 * that is no longer configured. Used by the Home strip and the global remove action.
 */
export function collectSampleSpeciesNames(snapshot: WorkspaceSnapshot): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const push = (name: string) => {
    const key = name.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    names.push(name.trim());
  };

  for (const sp of snapshot.speciesProfiles) {
    if (countSpeciesTestingRecords(snapshot, sp.name) > 0) push(sp.name);
  }
  for (const a of snapshot.animals) {
    if (isSampleTestingId(a.id)) push(a.species);
  }
  for (const b of snapshot.breedings) {
    if (isSampleTestingId(b.id)) push(b.species);
  }
  return names;
}

/** True when setup was completed, or when a returning/imported workspace was already onboarded. */
export function hasCompletedSetup(settings: WorkspaceSettings): boolean {
  return Boolean(settings.setupCompletedAt?.trim()) || settings.workspaceNameOnboarded === true;
}

/** Classifies the workspace for the Getting Started gate. */
export function evaluateSetupState(snapshot: WorkspaceSnapshot): SetupState {
  const sampleRecordCount = countSampleRecords(snapshot);
  const sampleAnimalCount = snapshot.animals.filter((a) => isSampleTestingId(a.id)).length;
  const totalRecords = countWorkspaceRecords(snapshot);
  const realRecordCount = Math.max(0, totalRecords - sampleRecordCount);
  const completed = hasCompletedSetup(snapshot.settings);
  const isPristineWorkspace =
    !hasNonTestingWorkspaceData(snapshot) && sampleRecordCount === 0 && sampleAnimalCount === 0;

  return {
    needsGettingStarted: !completed && isPristineWorkspace,
    isPristineWorkspace,
    hasCompletedSetup: completed,
    sampleAnimalCount,
    sampleRecordCount,
    sampleSpeciesNames: collectSampleSpeciesNames(snapshot),
    realRecordCount,
    initialWorkspaceMode: snapshot.settings.initialWorkspaceMode,
  };
}

/** Whether a sample herd fits the device's recommended record budget. */
export interface SampleSizeBudget {
  overBudget: boolean;
  /** Records the sample herd adds beyond the budget; 0 when it fits or no budget exists. */
  excessRecords: number;
  /** One plain sentence when over budget, otherwise undefined. */
  message?: string;
}

/**
 * Compares the sample herd about to be seeded with the device tier's `maxRecommendedRecords`
 * (1,000 / 3,000 / 10,000 / 25,000 / none for Tiers 1–5). The 11-species sample is over Tier 1 and
 * most of Tier 2, so a phone that would crash must be told before it loads. `null` or `undefined`
 * means the tier sets no limit.
 */
export function evaluateSampleSizeBudget(
  sampleRecords: number,
  maxRecommendedRecords: number | null | undefined
): SampleSizeBudget {
  if (!maxRecommendedRecords || maxRecommendedRecords <= 0) {
    return { overBudget: false, excessRecords: 0 };
  }
  const excessRecords = Math.max(0, sampleRecords - maxRecommendedRecords);
  if (excessRecords === 0) return { overBudget: false, excessRecords: 0 };
  return {
    overBudget: true,
    excessRecords,
    message: `This sample herd is about ${sampleRecords.toLocaleString()} records, which is over this device's recommended limit of ${maxRecommendedRecords.toLocaleString()} records.`,
  };
}

/** The settings patch that records a finished Getting Started run. */
export function buildSetupCompletionPatch(
  choice: {
    workspaceName?: string;
    mode: InitialWorkspaceMode;
    completedAtIso: string;
  }
): Pick<
  WorkspaceSettings,
  'workspaceName' | 'workspaceNameOnboarded' | 'setupCompletedAt' | 'initialWorkspaceMode'
> {
  const name = (choice.workspaceName || '').replace(/\s+/g, ' ').trim();
  return {
    workspaceName: name || DEFAULT_WORKSPACE_NAME,
    workspaceNameOnboarded: true,
    setupCompletedAt: choice.completedAtIso,
    initialWorkspaceMode: choice.mode,
  };
}

/**
 * Narrows the preset species list to the keeper's selection, keeping the original order. Custom
 * species (anything not a preset) are always kept, and an empty selection keeps every preset so a
 * caller can never strand the workspace without a species to open.
 */
export function selectPresetSpeciesProfiles(
  snapshot: WorkspaceSnapshot,
  selectedNames: readonly string[]
): WorkspaceSnapshot['speciesProfiles'] {
  const wanted = selectedNames.map((n) => n.trim()).filter(Boolean);
  if (wanted.length === 0) return snapshot.speciesProfiles;
  const presetKeys = new Set(
    PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name.trim().toLowerCase())
  );
  return snapshot.speciesProfiles.filter((sp) => {
    if (!presetKeys.has(sp.name.trim().toLowerCase())) return true;
    return wanted.some((name) => isSameSpecies(sp.name, name));
  });
}
