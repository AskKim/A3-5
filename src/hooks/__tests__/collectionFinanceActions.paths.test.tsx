// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers updates to existing processing logs and youth project books and
 * persistence failures for both saves, including their failure labels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite for `src/hooks/workspaceStore/collectionFinanceActions.ts` beside
 * `collectionActions.test.tsx`.
 */

import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LedgerEntry, ProcessingLog, YouthProjectBook } from '../../domain/models';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { CollectionActionsDeps } from '../workspaceStore/collectionActionDeps';
import { useCollectionFinanceActions } from '../workspaceStore/collectionFinanceActions';

const TS = '2026-03-01T12:00:00.000Z';

type AdapterPort = NonNullable<CollectionActionsDeps['adapterRef']['current']>;
type LedgerDraft = Omit<LedgerEntry, 'id' | 'createdAt' | 'updatedAt'>;
type ProcessingDraft = Omit<ProcessingLog, 'id' | 'createdAt' | 'updatedAt'>;
type YouthDraft = Omit<YouthProjectBook, 'id' | 'createdAt' | 'updatedAt'>;

const processingDraft = (overrides: Partial<ProcessingDraft> = {}): ProcessingDraft => ({
  species: 'Rabbit',
  title: 'Spring harvest',
  scheduledDateIso: '',
  harvestDateIso: '',
  status: 'Processed',
  animalCount: 2,
  liveWeightGrams: 4000,
  dressedWeightGrams: 2000,
  peltCount: 2,
  peltGrade: 'Prime',
  peltColorNotes: '',
  notes: '',
  ...overrides,
});

const youthDraft = (overrides: Partial<YouthDraft> = {}): YouthDraft => ({
  species: 'Rabbit',
  organization: '4-H',
  projectTitle: 'Meat Pen',
  memberName: '',
  clubOrChapter: '',
  leaderOrAdvisor: '',
  projectYear: '2026',
  startDateIso: '2026-01-01',
  endDateIso: '',
  status: 'Active',
  linkedAnimalIds: [],
  linkedBreedingIds: [],
  startingInventoryValueCents: 0,
  endingInventoryValueCents: 0,
  feedLogs: [],
  goalsAndReflection: '',
  showAndCommunityNotes: '',
  notes: '',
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
    saveProcessingLog: persist('saveProcessingLog'),
    saveYouthProjectBook: persist('saveYouthProjectBook'),
    deleteProcessingLog: vi.fn(async () => {}),
    deleteYouthProjectBook: vi.fn(async () => {}),
    saveLedgerEntry: vi.fn(async () => {}),
    deleteLedgerEntry: vi.fn(async () => {}),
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
  const { result } = renderHook(() => useCollectionFinanceActions(deps));
  return { actions: result.current, notify, reportPersistenceFailure };
}

describe('useCollectionFinanceActions path coverage', () => {
  it('refuses stale and deleted finance records without writing', async () => {
    const h = makeHarness(undefined, {
      ledgerEntries: [{ id: 'ledger-1', _rev: 2 } as LedgerEntry],
      processingLogs: [{ id: 'log-1', _rev: 2 } as ProcessingLog],
      youthProjectBooks: [{ id: 'book-1', _rev: 2 } as YouthProjectBook],
    });

    await expect(
      h.actions.saveLedgerEntry({ id: 'ledger-1', _rev: 1 } as unknown as LedgerDraft)
    ).resolves.toBe(false);
    await expect(
      h.actions.saveProcessingLog({ ...processingDraft(), id: 'log-1', _rev: 1 })
    ).resolves.toBe(false);
    await expect(
      h.actions.saveYouthProjectBook({ ...youthDraft(), id: 'book-1', _rev: 1 })
    ).resolves.toBe(false);
    await expect(
      h.actions.saveLedgerEntry({ id: 'deleted-ledger', _rev: 1 } as unknown as LedgerDraft)
    ).resolves.toBe(false);

    expect(h.notify).toHaveBeenCalledWith(
      'Not saved: this record changed in another tab. Reload and try again.'
    );
  });

  it('reads the previous row when updating existing finance records', async () => {
    const h = makeHarness();

    await expect(
      h.actions.saveProcessingLog({ ...processingDraft(), id: 'log-1' })
    ).resolves.toBe(true);
    await expect(h.actions.saveYouthProjectBook({ ...youthDraft(), id: 'book-1' })).resolves.toBe(
      true
    );
  });

  it('reports each failed finance save with its own label', async () => {
    const processing = makeHarness('saveProcessingLog');
    await expect(
      processing.actions.saveProcessingLog({ ...processingDraft(), id: 'log-1' })
    ).resolves.toBe(false);
    expect(processing.reportPersistenceFailure).toHaveBeenCalledWith(
      'save processing log Spring harvest',
      expect.any(Error)
    );

    const youth = makeHarness('saveYouthProjectBook');
    await expect(
      youth.actions.saveYouthProjectBook({ ...youthDraft(), id: 'book-1' })
    ).resolves.toBe(false);
    expect(youth.reportPersistenceFailure).toHaveBeenCalledWith(
      'save youth project book Meat Pen',
      expect.any(Error)
    );
  });
});
