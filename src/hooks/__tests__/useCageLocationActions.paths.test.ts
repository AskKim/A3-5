// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Cage save/delete paths through the shared entity CRUD controller: stale-revision refusal,
 * animal label cascade, skipped cascade, save/delete failures and the happy delete path.
 */
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CageLocation } from '../../domain/models';
import { STALE_RECORD_SAVE_NOTICE } from '../../domain/syncOutbox';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { EntityAdaptersStoragePort } from '../workspaceStore/entityAdaptersDeps';
import { useCageLocationActions } from '../workspaceStore/useCageLocationActions';

const TS = '2026-02-02T12:00:00.000Z';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeCage(id: string, overrides: Partial<CageLocation> = {}): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label: 'Row A',
    section: 'Main',
    capacity: 2,
    notes: '',
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function draft(label: string, id = 'c1') {
  return { id, species: 'Rabbit', label, section: 'Main', capacity: 2, notes: '' };
}

function createHarness(overrides: { cageLabel?: string; snapshot?: ReturnType<typeof makeEmptySnapshot> } = {}) {
  const snapshot = overrides.snapshot ?? {
    ...makeEmptySnapshot(),
    cages: [makeCage('c1', { label: overrides.cageLabel ?? 'Row A' })],
    animals: [
      makeAnimal('a1', { cageLocation: ' row a ', _rev: 2 }),
      makeAnimal('a2', { cageLocation: 'Other', _rev: 1 }),
    ],
  };
  const saveCage = vi.fn(async () => {});
  const deleteCage = vi.fn(async () => {});
  const saveAnimal = vi.fn(async () => {});
  const adapter: EntityAdaptersStoragePort = {
    saveAnimal,
    saveAnimalPhotosBatch: async () => {},
    saveAnimalsBatch: async () => {},
    saveBreeding: async () => {},
    deleteAnimalsBatch: async () => {},
    replaceAnimalsWithStubsBatch: async () => {},
    saveAnimalPhoto: async () => {},
    deleteAnimalPhoto: async () => {},
    saveCage,
    deleteCage,
  };
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const recordOutboxOps = vi.fn(
    async (_ops: Array<{ entity_type?: string; entity_uuid?: string }>) => {}
  );
  const reloadFromAdapter = vi.fn(async () => {});
  let counter = 0;
  const ports: EntityCrudPorts = {
    snapshotRef: { current: snapshot },
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation: async (task) => task(),
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    deviceId: 'device-1',
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
    generateId: () => 'new-id',
  };
  const adapterRef = { current: adapter };
  const view = renderHook(() => useCageLocationActions(ports, adapterRef));
  return {
    view,
    ports,
    adapter,
    adapterRef,
    saveCage,
    deleteCage,
    saveAnimal,
    notify,
    reportPersistenceFailure,
    recordOutboxOps,
    reloadFromAdapter,
  };
}

describe('useCageLocationActions save paths', () => {
  it('refuses a stale cage save and notifies without persisting', async () => {
    const h = createHarness();

    const saved = await h.view.result.current.saveCage(draft('Row B'), 99);

    expect(saved).toBe(false);
    expect(h.notify).toHaveBeenCalledWith(STALE_RECORD_SAVE_NOTICE);
    expect(h.saveCage).not.toHaveBeenCalled();
  });

  it('renames matching assigned animals and records their outbox diff', async () => {
    const h = createHarness();

    const saved = await h.view.result.current.saveCage(draft(' Row B '), 1);

    expect(saved).toBe(true);
    expect(h.saveCage).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'c1', label: 'Row B', _rev: 2 })
    );
    expect(h.saveAnimal).toHaveBeenCalledTimes(1);
    expect(h.saveAnimal).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'a1',
        cageLocation: 'Row B',
        _rev: 3,
        updatedAt: TS,
      })
    );
    const ops = h.recordOutboxOps.mock.calls[0]?.[0] ?? [];
    expect(ops.some((op) => op.entity_type === 'animal' && op.entity_uuid === 'a1')).toBe(true);
    expect(h.notify).toHaveBeenCalledWith('Location Row B saved.');
  });

  it('skips the animal cascade when the normalized label is unchanged', async () => {
    const h = createHarness();

    const saved = await h.view.result.current.saveCage(draft(' row a '), 1);

    expect(saved).toBe(true);
    expect(h.saveCage).toHaveBeenCalledTimes(1);
    expect(h.saveAnimal).not.toHaveBeenCalled();
  });

  it('skips the animal cascade when the previous label is blank', async () => {
    const h = createHarness({ cageLabel: '' });

    const saved = await h.view.result.current.saveCage(draft('Row B'), 1);

    expect(saved).toBe(true);
    expect(h.saveAnimal).not.toHaveBeenCalled();
  });

  it('reports a failed cage write as a save-location failure', async () => {
    const h = createHarness();
    h.saveCage.mockRejectedValue(new Error('disk full'));

    const saved = await h.view.result.current.saveCage(draft('Row B'), 1);

    expect(saved).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save location Row B',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('reports a partial failure when the cascade animal write throws after the cage saved', async () => {
    const h = createHarness();
    h.saveAnimal.mockRejectedValue(new Error('cascade failed'));

    const saved = await h.view.result.current.saveCage(draft('Row B'), 1);

    expect(saved).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save location Row B',
      expect.any(Error),
      { partial: true }
    );
    expect(h.reloadFromAdapter).toHaveBeenCalled();
  });
});

describe('useCageLocationActions delete paths', () => {
  it('deletes a cage and records its tombstone', async () => {
    const h = createHarness();

    await h.view.result.current.deleteCage('c1');

    expect(h.deleteCage).toHaveBeenCalledWith('c1');
    expect(h.notify).toHaveBeenCalledWith('Cage/location removed.');
    expect(h.recordOutboxOps).toHaveBeenCalled();
  });

  it('reports a failed cage delete without notifying removal', async () => {
    const h = createHarness();
    h.deleteCage.mockRejectedValue(new Error('delete refused'));

    await h.view.result.current.deleteCage('c1');

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete cage location',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });
});
