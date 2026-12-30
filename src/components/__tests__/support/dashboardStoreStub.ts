// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A full `SpeciesDashboardStore` stub: every key the hub may reach, backed by a no-op spy, so a
 * render suite overrides only what it actually asserts. The type is the screen's own narrow door, so
 * a store key the hub gains or loses fails to compile here instead of drifting.
 */
import { vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../../domain/models';
import type { SpeciesDashboardStore } from '../../speciesDashboardStoreProps';

export function buildDashboardStoreStub(
  snapshot: WorkspaceSnapshot,
  overrides: Partial<SpeciesDashboardStore> = {}
): SpeciesDashboardStore {
  return {
    activeSpeciesName: 'Rabbit',
    addOptimizedAnimalPhotos: vi.fn(async () => 1),
    applySmartTaskEscalations: vi.fn(),
    assignAnimalToCage: vi.fn(async () => true),
    backupSyncStatus: null,
    buildLocalDeltaJsonPayload: vi.fn(() => ({ filename: 'delta.json', content: '{}' })),
    completeBreedingTaskWithOutcome: vi.fn(),
    copyTaskAppLink: vi.fn(),
    deleteAllSpeciesRecords: vi.fn(),
    deleteCage: vi.fn(),
    deleteShow: vi.fn(),
    deleteSpeciesNonTestingData: vi.fn(),
    deleteSpeciesProfile: vi.fn(),
    deleteSpeciesTestingData: vi.fn(),
    deleteTask: vi.fn(),
    deviceId: 'test-device',
    exportTasksToCalendar: vi.fn(),
    exportTimestampedSpeciesBackup: vi.fn(),
    highlightedCageId: null,
    highlightedTaskId: null,
    hydrateSnapshotForExport: vi.fn(async () => snapshot),
    locateConflictsInHerd: vi.fn(),
    migrateAnimalsSpecies: vi.fn(),
    moveSpeciesHubBlock: vi.fn(),
    recalculateBreedingPostBirthTasks: vi.fn(),
    reconcileP2pOutboxOps: vi.fn(),
    recordBackupExport: vi.fn(async () => {}),
    reorderSpeciesHubBlocks: vi.fn(),
    rescheduleTask: vi.fn(),
    saveAnimal: vi.fn(async () => null),
    saveCage: vi.fn(async () => true),
    saveShow: vi.fn(async () => true),
    saveSpeciesProfile: vi.fn(),
    saveTask: vi.fn(),
    seedSpeciesSampleData: vi.fn(),
    selectedAnimalId: null,
    setHighlightedCageId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    syncOperations: [],
    togglePinSpeciesLanding: vi.fn(),
    toggleTaskCompleted: vi.fn(),
    updateSettings: vi.fn(),
    ...overrides,
  };
}
