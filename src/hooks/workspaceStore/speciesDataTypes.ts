/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The input list and return shape of the species-wide data actions hook.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Dependency and return types for `useSpeciesDataActions`, split out so the composer imports one
 * type module instead of every domain type the actions describe.
 */
import type { MutableRefObject } from 'react';
import type {
  PedigreeGenerationDepth,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { SpeciesBackupReason } from '../../domain/syncAndExports';
import type {
  SpeciesMigrationOptions,
  SpeciesMigrationResult,
} from '../../domain/speciesMigration';
export type { SpeciesBackupReason };
export type { SpeciesMigrationOptions, SpeciesMigrationResult };
import type { GettingStartedSaveOutcome } from '../../domain/onboarding';
export type { GettingStartedSaveOutcome } from '../../domain/onboarding';
import type { SliceCorePorts } from './slicePorts';
import type { forgetPhoto } from './usePhotoCache';
import type { BackupExportFormat } from './useBackupReminderActions';
import type { WorkspaceRoute } from './workspaceRoutes';

export type PhotoCacheRef = Parameters<typeof forgetPhoto>[0];

/** The persistence call these actions need; the store's full `StorageAdapter` satisfies it. */
export interface SpeciesDataAdapterPort {
  replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void>;
}

export interface SpeciesDataActionsDeps extends SliceCorePorts {
  adapterRef: MutableRefObject<SpeciesDataAdapterPort | null>;
  /** Rendered snapshot, used by the export path exactly as the store did. */
  snapshot: WorkspaceSnapshot | null;
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<unknown>;
  photoCacheRef: PhotoCacheRef;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  setSelectedAnimalId: (id: string | null) => void;
  setPedigreeAnimalId: (id: string | null) => void;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  hydrateSnapshotForExport: (
    snapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  recordBackupExport: (format: BackupExportFormat, fileName?: string) => Promise<void>;
  setPedigreeGenerations: (depth: PedigreeGenerationDepth) => void;
  setActiveSpeciesName: (name: string) => void;
  setRoute: (route: WorkspaceRoute) => void;
}

/** What the Getting Started screen hands the store when it finishes. */
export interface GettingStartedChoice {
  workspaceName: string;
  speciesNames: string[];
  mode: 'sample' | 'empty' | 'import';
}

export interface SpeciesDataActions {
  exportTimestampedSpeciesBackup: (
    speciesName: string,
    reason?: SpeciesBackupReason
  ) => Promise<void>;
  migrateAnimalsSpecies: (
    animalIds: string[],
    targetSpeciesName: string,
    options?: SpeciesMigrationOptions
  ) => Promise<SpeciesMigrationResult | null>;
  seedSpeciesSampleData: (speciesName: string) => Promise<void>;
  seedAllPredefinedSpecies: () => Promise<void>;
  addSampleData: (speciesNames: string[]) => Promise<void>;
  removeAllSampleData: () => Promise<void>;
  completeGettingStarted: (choice: GettingStartedChoice) => Promise<GettingStartedSaveOutcome>;
  deleteSpeciesTestingData: (speciesName: string) => Promise<void>;
  deleteSpeciesNonTestingData: (speciesName: string) => Promise<void>;
  deleteAllSpeciesRecords: (speciesName: string) => Promise<void>;
  clearAllRecordsKeepSpecies: () => Promise<boolean>;
  restoreFactoryDefaults: () => Promise<boolean>;
}
