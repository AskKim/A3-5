// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A full `HerdScreenStore` stub: every key the herd registry may reach, backed by a no-op spy, so a
 * render suite overrides only what it actually asserts. The type is the screen's own narrow door, so a
 * store key the herd gains or loses fails to compile here instead of drifting.
 */
import { vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../../domain/models';
import type { HerdScreenStore } from '../../herdScreenStoreProps';

export function buildHerdStoreStub(
  snapshot: WorkspaceSnapshot,
  overrides: Partial<HerdScreenStore> = {}
): HerdScreenStore {
  return {
    addCareLog: vi.fn(async () => true),
    updateCareLog: vi.fn(async () => true),
    addOptimizedAnimalPhotos: vi.fn(async () => 0),
    archiveAnimals: vi.fn(async () => undefined),
    coldStoreBundles: [],
    opfsSupported: false,
    deleteAnimal: vi.fn(async () => true),
    deleteAnimalPhoto: vi.fn(async () => undefined),
    deleteAnimalsBatch: vi.fn(async () => true),
    deleteColdStoreBundle: vi.fn(async () => undefined),
    deleteCareLog: vi.fn(async () => undefined),
    deleteSpeciesTestingData: vi.fn(async () => undefined),
    deleteWoolHarvest: vi.fn(async () => undefined),
    downloadColdStoreBundle: vi.fn(async () => undefined),
    forgetPhoto: vi.fn(),
    ignoreAnimalConflicts: vi.fn(),
    loadAnimalPhotoDataUrl: vi.fn(async () => null),
    loadAnimalPhotoDataUrlsBatch: vi.fn(async () => ({})),
    migrateAnimalsSpecies: vi.fn(async () => ({}) as never),
    offloadAnimalsToColdStore: vi.fn(async () => null),
    openGrowthCompareForAnimals: vi.fn(),
    requestedHerdConflictNonce: 0,
    resetDatabaseConnection: vi.fn(async () => undefined),
    restoreAnimalConflictAlert: vi.fn(),
    restoreAnimalsForUndo: vi.fn(async () => ({ ok: true })),
    restoreColdStoreBundle: vi.fn(async () => undefined),
    saveAnimal: vi.fn(async () => null),
    saveSpeciesProfile: vi.fn(async () => true),
    saveWoolHarvest: vi.fn(async () => null),
    selectedAnimalId: snapshot.animals[0]?.id ?? null,
    setPrimaryAnimalPhoto: vi.fn(async () => undefined),
    setSelectedAnimalId: vi.fn(),
    updateAnimalPhotoCaption: vi.fn(async () => undefined),
    updateSettings: vi.fn(async () => true),
    ...overrides,
  };
}
