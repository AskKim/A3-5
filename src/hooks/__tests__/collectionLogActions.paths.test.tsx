// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers updates to existing wool, mileage and journal records and persistence
 * failures for each save, including the failure labels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite for `src/hooks/workspaceStore/collectionLogActions.ts` beside
 * `collectionActions.test.tsx`.
 */

import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { JournalEntry, MileageLog, WoolHarvest } from '../../domain/models';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { CollectionActionsDeps } from '../workspaceStore/collectionActionDeps';
import { useCollectionLogActions } from '../workspaceStore/collectionLogActions';

const TS = '2026-03-01T12:00:00.000Z';

type AdapterPort = NonNullable<CollectionActionsDeps['adapterRef']['current']>;
type WoolDraft = Omit<WoolHarvest, 'id' | 'createdAt' | 'updatedAt'>;
type MileageDraft = Omit<MileageLog, 'id' | 'createdAt' | 'updatedAt'>;
type JournalDraft = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>;

const woolDraft = (overrides: Partial<WoolDraft> = {}): WoolDraft => ({
  species: 'Rabbit',
  animalId: 'animal-1',
  harvestDateIso: '2026-02-01',
  primeWeightGrams: 100,
  gradeWeightGrams: 20,
  harvestMethod: 'Shear',
  notes: '',
  ...overrides,
});

const mileageDraft = (overrides: Partial<MileageDraft> = {}): MileageDraft => ({
  species: 'Rabbit',
  dateIso: '2026-02-01',
  purpose: 'Show Travel',
  origin: 'Home',
  destination: 'Fairgrounds',
  roundTrip: true,
  miles: 40,
  rateCentsPerMile: 70,
  taxDeductible: true,
  notes: '',
  ...overrides,
});

const journalDraft = (overrides: Partial<JournalDraft> = {}): JournalDraft => ({
  species: 'Rabbit',
  entryDateIso: '2026-02-01',
  title: 'Note',
  body: '',
  colorCategory: 'sage',
  starRating: 0,
  tags: [],
  pinned: false,
  ...overrides,
});

function makeHarness(
  fail?: keyof AdapterPort,
  overrides: Partial<ReturnType<typeof makeEmptySnapshot>> = {}
) {
  const snapshot = makeEmptySnapshot(overrides);
  const snapshotRef = { current: snapshot };
  const persist = (method: keyof AdapterPort) =>
    vi.fn(async () => {
      if (method === fail) throw new Error(`${String(method)} failed`);
    });
  const adapter = {
    saveWoolHarvest: persist('saveWoolHarvest'),
    saveMileageLog: persist('saveMileageLog'),
    saveJournalEntry: persist('saveJournalEntry'),
    deleteWoolHarvest: vi.fn(async () => {}),
    deleteMileageLog: vi.fn(async () => {}),
    deleteJournalEntry: vi.fn(async () => {}),
  } as unknown as AdapterPort;
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const enqueueStoreMutation = async <T,>(task: () => Promise<T>) => task();
  const recordOutboxOps = async (_operations: Parameters<EntityCrudPorts['recordOutboxOps']>[0]) => {};
  const entityCrudPorts: EntityCrudPorts = {
    snapshotRef,
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation,
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    recordOutboxOps,
    reloadFromAdapter: async () => {},
    notify,
    reportPersistenceFailure,
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    generateId: () => 'new-id',
  };
  const deps: CollectionActionsDeps = {
    entityCrudPorts,
    adapterRef: { current: adapter },
    snapshot,
    snapshotRef,
    photoCacheRef: { current: new BoundedPhotoDataCache(8, 8192) },
    saveSafetyRollingBackup: async () => null,
    activeSpeciesNameRef: { current: 'Rabbit' },
    clearLocalSyncAndBackupReminderState: async () => {},
    setWipedRecoveryContext: () => {},
    setImportConflictAlert: () => {},
    enqueueStoreMutation,
    deviceId: 'device-test',
    nextEntityRev: entityCrudPorts.nextEntityRev,
    allocateNextLogicalCounter: entityCrudPorts.allocateNextLogicalCounter,
    nowIsoUtc: entityCrudPorts.nowIsoUtc,
    recordOutboxOps,
    reloadFromAdapter: entityCrudPorts.reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };
  const { result } = renderHook(() => useCollectionLogActions(deps));
  return { actions: result.current, notify, reportPersistenceFailure };
}

describe('useCollectionLogActions path coverage', () => {
  it('refuses stale and deleted log records without writing', async () => {
    const h = makeHarness(undefined, {
      woolHarvests: [{ id: 'wool-1', _rev: 2 } as WoolHarvest],
      mileageLogs: [{ id: 'trip-1', _rev: 2 } as MileageLog],
      journalEntries: [{ id: 'journal-1', _rev: 2 } as JournalEntry],
    });

    await expect(
      h.actions.saveWoolHarvest({ ...woolDraft(), id: 'wool-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveMileageLog({ ...mileageDraft(), id: 'trip-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveJournalEntry({ ...journalDraft(), id: 'journal-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveJournalEntry({ ...journalDraft(), id: 'deleted-journal', _rev: 1 })
    ).resolves.toBeNull();

    expect(h.notify).toHaveBeenCalledWith(
      'Not saved: this record changed in another tab. Reload and try again.'
    );
  });

  it('reads the previous row when updating existing log records', async () => {
    const h = makeHarness();

    await expect(h.actions.saveWoolHarvest({ ...woolDraft(), id: 'wool-1' })).resolves.toBe(
      'wool-1'
    );
    await expect(h.actions.saveMileageLog({ ...mileageDraft(), id: 'trip-1' })).resolves.toBe(
      'trip-1'
    );
    await expect(h.actions.saveJournalEntry({ ...journalDraft(), id: 'journal-1' })).resolves.toBe(
      'journal-1'
    );
  });

  it('reports each failed log save with its own label', async () => {
    const wool = makeHarness('saveWoolHarvest');
    await expect(wool.actions.saveWoolHarvest({ ...woolDraft(), id: 'wool-1' })).resolves.toBeNull();
    expect(wool.reportPersistenceFailure).toHaveBeenCalledWith(
      'save wool harvest',
      expect.any(Error)
    );

    const mileage = makeHarness('saveMileageLog');
    await expect(
      mileage.actions.saveMileageLog({ ...mileageDraft(), id: 'trip-1' })
    ).resolves.toBeNull();
    expect(mileage.reportPersistenceFailure).toHaveBeenCalledWith(
      'save mileage trip',
      expect.any(Error)
    );

    const journal = makeHarness('saveJournalEntry');
    await expect(
      journal.actions.saveJournalEntry({ ...journalDraft(), id: 'journal-1' })
    ).resolves.toBeNull();
    expect(journal.reportPersistenceFailure).toHaveBeenCalledWith(
      'save journal entry',
      expect.any(Error)
    );
  });
});
