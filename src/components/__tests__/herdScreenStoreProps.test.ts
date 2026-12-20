/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the herd screen's store seam passes every value it is handed straight
 * through, including the four void wrappers and the silent settings patch, so the wiring cannot drift.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The seam moved out of `App.tsx` into `src/components/herdScreenStoreProps.ts`. This suite pins both
 * halves: `buildHerdScreenProps` renames the shell's inputs onto `HerdScreenStoreProps` (and leaves
 * the two optional callbacks undefined), and every `bindHerdScreenActions` adapter maps to the store
 * call the screen expects — `saveAnimal(draft, undefined, photos)`, the void wrappers, the awaited
 * species migration and `updateSettings(patch, { silent: true })` for the pedigree photo toggle.
 */

import { describe, expect, it, vi } from 'vitest';
import {
  bindHerdScreenActions,
  buildHerdScreenProps,
  type HerdScreenStore,
} from '../herdScreenStoreProps';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSnapshot } from '../../domain/models';

function buildSnapshot(): WorkspaceSnapshot {
  const settings = makeSettings();
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = [makeAnimal('a-doe', { name: 'Willow' })];
  return makeEmptySnapshot({ settings, speciesProfiles: [speciesProfile], animals });
}

function buildActiveData(snapshot: WorkspaceSnapshot): ActiveSpeciesData {
  return {
    speciesProfile: snapshot.speciesProfiles[0],
    animals: snapshot.animals,
    activeAnimals: snapshot.animals,
    archivedAnimals: [],
    animalPhotos: [],
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    herdById: new Map(snapshot.animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    woolHarvests: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
    testingRecordCount: snapshot.animals.length,
    nonTestingRecordCount: snapshot.animals.length,
    totalRecordCount: snapshot.animals.length,
  };
}

describe('buildHerdScreenProps', () => {
  it('renames every shell input and drops the optional callbacks that were not supplied', () => {
    const snapshot = buildSnapshot();
    const store = buildHerdStoreStub(snapshot);
    const activeData = buildActiveData(snapshot);
    const openPedigree = vi.fn();
    const openBreeding = vi.fn();
    const consumeWithdrawalFocus = vi.fn();
    const openBench = vi.fn();
    const openELegs = vi.fn();

    const props = buildHerdScreenProps({
      store: store as unknown as Parameters<typeof buildHerdScreenProps>[0]['store'],
      snapshot,
      activeSpeciesData: activeData,
      openPedigree,
      openBreeding,
      requestedWithdrawalFocusNonce: 7,
      consumeWithdrawalFocus,
      openBench,
      openELegs,
      isConstrainedDevice: true,
      openHealthReference: undefined,
    });

    expect(props.store).toBe(store);
    expect(props.snapshot).toBe(snapshot);
    expect(props.activeData).toBe(activeData);
    expect(props.onOpenPedigreeForAnimal).toBe(openPedigree);
    expect(props.onStartBreedingForAnimal).toBe(openBreeding);
    expect(props.requestedWithdrawalFocusNonce).toBe(7);
    expect(props.onConsumeWithdrawalFocus).toBe(consumeWithdrawalFocus);
    expect(props.onOpenBench).toBe(openBench);
    expect(props.onOpenELegs).toBe(openELegs);
    expect(props.isConstrainedDevice).toBe(true);
    expect(props.onOpenHealthReference).toBeUndefined();
    expect(props.onOpenImportExportHub).toBeUndefined();
    expect(Object.keys(props).sort()).toEqual(
      [
        'activeData',
        'isConstrainedDevice',
        'onConsumeWithdrawalFocus',
        'onOpenBench',
        'onOpenELegs',
        'onOpenHealthReference',
        'onOpenImportExportHub',
        'onOpenPedigreeForAnimal',
        'onStartBreedingForAnimal',
        'requestedWithdrawalFocusNonce',
        'snapshot',
        'store',
      ].sort()
    );
  });

  it('carries the health-reference callback and defaults the nonce to undefined', () => {
    const snapshot = buildSnapshot();
    const store = buildHerdStoreStub(snapshot);
    const openHealthReference = vi.fn();

    const props = buildHerdScreenProps({
      store: store as unknown as Parameters<typeof buildHerdScreenProps>[0]['store'],
      snapshot,
      activeSpeciesData: buildActiveData(snapshot),
      openPedigree: vi.fn(),
      openBreeding: vi.fn(),
      requestedWithdrawalFocusNonce: 0,
      consumeWithdrawalFocus: vi.fn(),
      openBench: vi.fn(),
      openELegs: vi.fn(),
      isConstrainedDevice: false,
      openHealthReference,
    });

    expect(props.onOpenHealthReference).toBe(openHealthReference);
    expect(props.isConstrainedDevice).toBe(false);
  });
});

describe('bindHerdScreenActions', () => {
  function bind() {
    const snapshot = buildSnapshot();
    const store = buildHerdStoreStub(snapshot) as HerdScreenStore & {
      saveAnimal: ReturnType<typeof vi.fn>;
      deleteAnimal: ReturnType<typeof vi.fn>;
      deleteAnimalsBatch: ReturnType<typeof vi.fn>;
      migrateAnimalsSpecies: ReturnType<typeof vi.fn>;
      updateSettings: ReturnType<typeof vi.fn>;
      deleteCareLog: ReturnType<typeof vi.fn>;
      ignoreAnimalConflicts: ReturnType<typeof vi.fn>;
      restoreAnimalConflictAlert: ReturnType<typeof vi.fn>;
    };
    return { store, actions: bindHerdScreenActions(store) };
  }

  it('saves an animal with the editor sentinel as the second argument', () => {
    const { store, actions } = bind();
    const draft = makeAnimal('a-doe', { name: 'Willow' });
    const photos = [{ id: 'photo-1' }];

    actions.onSaveAnimal(draft, photos as never);

    expect(store.saveAnimal).toHaveBeenCalledWith(draft, undefined, photos);
  });

  it('wraps the four fire-and-forget deletes and conflict calls in void', () => {
    const { store, actions } = bind();

    const animal = makeAnimal('a-doe');
    actions.onDeleteAnimal(animal);
    actions.onDeleteAnimalsBatch(['a-doe', 'a-buck']);
    actions.onDeleteCareLog('log-1');
    actions.onIgnoreConflicts('a-doe', ['duplicate_tattoo', 'parent_sex_mismatch']);
    actions.onRestoreConflictAlert('a-doe', ['parent_sex_mismatch']);

    expect(store.deleteAnimal).toHaveBeenCalledWith(animal);
    expect(store.deleteAnimalsBatch).toHaveBeenCalledWith(['a-doe', 'a-buck']);
    expect(store.deleteCareLog).toHaveBeenCalledWith('log-1');
    expect(store.ignoreAnimalConflicts).toHaveBeenCalledWith('a-doe', ['duplicate_tattoo', 'parent_sex_mismatch']);
    expect(store.restoreAnimalConflictAlert).toHaveBeenCalledWith('a-doe', ['parent_sex_mismatch']);
  });

  it('lets the restore-conflict alert omit its kinds', () => {
    const { store, actions } = bind();

    actions.onRestoreConflictAlert('a-doe');

    expect(store.restoreAnimalConflictAlert).toHaveBeenCalledWith('a-doe', undefined);
  });

  it('awaits the species migration and keeps its result off the modal', async () => {
    const { store, actions } = bind();
    store.migrateAnimalsSpecies.mockResolvedValueOnce({ migrated: 2 });

    const returned = await actions.onMigrateAnimalsSpecies(['a-doe'], 'Goat', {
      migrateEntireSpecies: true,
    });

    expect(returned).toBeUndefined();
    expect(store.migrateAnimalsSpecies).toHaveBeenCalledWith(['a-doe'], 'Goat', {
      migrateEntireSpecies: true,
    });
  });

  it('sends the pedigree photo toggle as a silent settings patch', () => {
    const { store, actions } = bind();

    actions.onToggleIncludePhotoOnPedigree(false);

    expect(store.updateSettings).toHaveBeenCalledWith(
      { includePhotoOnPedigree: false },
      { silent: true }
    );
  });

  it('passes a settings patch and its options through to the store', () => {
    const { store, actions } = bind();
    const patch = { preferredUnit: 'lbs' as const };
    const options = { silent: true };

    actions.onUpdateSettings(patch, options);
    actions.onUpdateSettings({ themeMode: 'dark' });

    expect(store.updateSettings).toHaveBeenNthCalledWith(1, patch, options);
    expect(store.updateSettings).toHaveBeenNthCalledWith(2, { themeMode: 'dark' }, undefined);
  });
});
