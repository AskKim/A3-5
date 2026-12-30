/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One builder for the per-species view every component suite hands a screen,
 * derived from a workspace snapshot instead of copied into each test file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `activeDataFrom(snapshot, speciesName?, overrides?)` returns the `ActiveSpeciesData` the screens
 * receive: the species profile resolved by name (first profile when the name is omitted), the
 * animals of that species split into active and archived, their herd map and empty photo/conflict/COI
 * maps, and every snapshot collection the type carries. Species-scoped collections (cages, breedings,
 * tasks, care logs, shows) are filtered to the profile, exactly as the ten copies this replaced did.
 * `overrides` merges last, so a suite can patch one field without rebuilding the rest.
 *
 * It also exports the shared prop builders used by the binding suites for backup, importer,
 * settings and pedigree hooks, each with overrides for the caller's difference.
 */
import { renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import { GENERIC_TIER_STORAGE_POLICIES } from '@engine/primitives/deviceCapabilityTiers';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { useHubBackupActionsParams } from '../hub/useHubBackupActions';
import { useSettingsSyncBindings } from '../settings-sync/useSettingsSyncBindings';
import type { SettingsAndSyncScreenProps } from '../settings-sync/settingsSyncTypes';
import type { ExternalImporterPanelProps } from '../external-importer/externalImporterTypes';
import type { PedigreeScreenProps } from '../pedigree/pedigreeTypes';

export function activeDataFrom(
  snapshot: WorkspaceSnapshot,
  speciesName?: string,
  overrides: Partial<ActiveSpeciesData> = {}
): ActiveSpeciesData {
  const speciesProfile =
    snapshot.speciesProfiles.find((profile) => profile.name === speciesName) ??
    snapshot.speciesProfiles[0];
  const animals = snapshot.animals.filter((animal) => animal.species === speciesProfile.name);
  return {
    speciesProfile,
    animals,
    activeAnimals: animals.filter((animal) => animal.status !== 'Archived'),
    archivedAnimals: animals.filter((animal) => animal.status === 'Archived'),
    animalPhotos: snapshot.animalPhotos,
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: snapshot.cages.filter((cage) => cage.species === speciesProfile.name),
    breedings: snapshot.breedings.filter((breeding) => breeding.species === speciesProfile.name),
    tasks: snapshot.tasks.filter((task) => task.species === speciesProfile.name),
    careLogs: snapshot.careLogs.filter((log) => log.species === speciesProfile.name),
    shows: snapshot.shows.filter((show) => show.species === speciesProfile.name),
    feedBatches: snapshot.feedBatches,
    feedAllocations: snapshot.feedAllocations,
    ledgerEntries: snapshot.ledgerEntries ?? [],
    processingLogs: snapshot.processingLogs ?? [],
    youthProjectBooks: snapshot.youthProjectBooks ?? [],
    clientContacts: snapshot.clientContacts ?? [],
    waitlistEntries: snapshot.waitlistEntries ?? [],
    animalReservations: snapshot.animalReservations ?? [],
    woolHarvests: snapshot.woolHarvests ?? [],
    mileageLogs: snapshot.mileageLogs ?? [],
    journalEntries: snapshot.journalEntries ?? [],
    judgeClubs: snapshot.judgeClubs ?? [],
    judgeAssignments: snapshot.judgeAssignments ?? [],
    judgeExpenses: snapshot.judgeExpenses ?? [],
    testingRecordCount: 0,
    nonTestingRecordCount: animals.length,
    totalRecordCount: animals.length,
    ...overrides,
  };
}

const makeLock = () => ({
  isSubmitting: false,
  isLockedNow: () => false,
  runLocked: async <T,>(fn: () => Promise<T> | T): Promise<{ skipped: boolean; value?: T }> => ({
    skipped: false,
    value: await fn(),
  }),
});

const heavyGate = (requiresConfirmation: boolean) => ({
  requiresConfirmation,
  title: 'Large archive',
  body: 'This device is low on memory.',
  advice: 'Use the JSON backup instead.',
});

export function makeBackupParams(
  over: Partial<useHubBackupActionsParams> = {}
): useHubBackupActionsParams {
  return {
    activeDeviceTier: 3,
    activeTierPolicy: GENERIC_TIER_STORAGE_POLICIES[3],
    allPhotos: [],
    archiveExportLock: makeLock(),
    backupExportPassphrase: 'long-enough',
    encryptBackupExport: false,
    heavyZipGate: heavyGate(false),
    includeBinders: false,
    pendingRestoreInspection: null,
    pendingRestorePassphrasePrompt: null,
    restoreCommitLock: makeLock(),
    setBackupError: vi.fn(),
    setBackupFeedback: vi.fn(),
    setImportError: vi.fn(),
    setImportFeedback: vi.fn(),
    setPendingHeavyZipExport: vi.fn(),
    setPendingLargeRestore: vi.fn(),
    setPendingRestoreInspection: vi.fn(),
    setPendingRestorePassphrasePrompt: vi.fn(),
    setRestoreInspectBusy: vi.fn(),
    setZipExportBusy: vi.fn(),
    sqliteExportLock: makeLock(),
    onHydrateSnapshotForExport: async (target) => target ?? makeCompactSampleSnapshot(),
    onInspectSqliteRestoreBytes: undefined,
    onImportBackupArchive: vi.fn(async () => undefined),
    snapshot: makeCompactSampleSnapshot(),
    onImportSqliteBytes: vi.fn(async () => undefined),
    onImportJson: vi.fn(async () => undefined),
    onExportSqliteBytes: vi.fn(async () => new Uint8Array([1, 2, 3])),
    recordBackupExport: vi.fn(),
    ...over,
  };
}

export function makeImporterProps(
  over: Partial<ExternalImporterPanelProps> = {}
): ExternalImporterPanelProps {
  return {
    snapshot: makeEmptySnapshot(),
    activeSpeciesName: 'Rabbit',
    onCommitImport: vi.fn(async () => undefined),
    ...over,
  };
}

export function makeSettingsProps(
  over: Partial<SettingsAndSyncScreenProps> = {}
): SettingsAndSyncScreenProps {
  return {
    snapshot: makeEmptySnapshot(),
    activeSpeciesName: 'Rabbit',
    storageStatus: null,
    backupStatus: null,
    openAddSpeciesOnMount: false,
    onConsumedOpenAddSpecies: vi.fn(),
    onUpdateSettings: vi.fn(),
    onSaveSpecies: vi.fn(),
    onDeleteSpecies: vi.fn(),
    onDownloadTimestampedSpeciesBackup: vi.fn(),
    ...over,
  };
}

/** Build once outside `renderHook` so the hook keeps one stable props object and snapshot. */
export function mountSettings(over: Partial<SettingsAndSyncScreenProps> = {}) {
  const props = makeSettingsProps(over);
  return { props, ...renderHook(() => useSettingsSyncBindings(props)) };
}

export function makePedigreeProps(over: Partial<PedigreeScreenProps> = {}): PedigreeScreenProps {
  const snapshot = makeEmptySnapshot();
  return {
    activeData: activeDataFrom(snapshot, 'Rabbit'),
    allAnimals: [],
    speciesProfiles: snapshot.speciesProfiles,
    settings: snapshot.settings,
    selectedSubjectId: null,
    generations: 3,
    onSelectSubject: vi.fn(),
    onChangeGenerations: vi.fn(),
    onOpenAnimalInHerd: vi.fn(),
    onToggleIncludePhotoOnPedigree: vi.fn(),
    onSaveAnimal: vi.fn(),
    onIgnoreConflicts: vi.fn(),
    onRestoreConflictAlert: vi.fn(),
    onLoadFullPhoto: vi.fn(async () => null),
    onLoadFullPhotosBatch: vi.fn(async () => ({})),
    onLoadPedigreeNeighborhood: vi.fn(async () => []),
    onCheckPedigreeBranchesHaveAncestors: vi.fn(async () => ({})),
    onUpdateBreederLogo: vi.fn(),
    ...over,
  };
}
