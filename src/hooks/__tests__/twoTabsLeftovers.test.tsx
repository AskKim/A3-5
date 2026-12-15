// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two tabs open on one animal. Tab A changes a field the care-log, Bench,
 * archive and cage actions do not touch. Tab B writes one of those actions from its older copy.
 * Tab A's field must survive, or the write must not go through.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression checks for the `Two-tab leftovers` row in TAG_READINESS_2026-12-14.md. Each test boots
 * one store with an in-memory adapter, writes a newer animal row straight to that adapter the way
 * the other tab would, then marks the adapter stale so the next mutation must sync before it reads
 * the snapshot. Before the queue pre-sync the action reads its old snapshot and reverts the name;
 * after it, the action reads the fresh row and keeps the other tab's field.
 */
import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const TS = '2026-12-14T10:00:00.000Z';

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore() {
  const adapter = createMemoryStorageAdapter(
    makeEmptySnapshot({
      animals: [makeAnimal('animal-1', { name: 'Shared Doe', weightGrams: 3000, _rev: 1, createdAt: TS, updatedAt: TS })],
    })
  );
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

async function otherTabRenames(adapter: ReturnType<typeof createMemoryStorageAdapter>) {
  await adapter.saveAnimal(
    makeAnimal('animal-1', {
      name: 'Edited In A',
      weightGrams: 3000,
      _rev: 2,
      createdAt: TS,
      updatedAt: '2026-12-14T10:00:01.000Z',
    })
  );
  adapter.syncFromPersistedStorageIfStale = async () => true;
}

describe('two-tab leftovers keep the other tab field', () => {
  it('keeps the other tab name when a stale care-log weight is saved', async () => {
    const { view, adapter } = await bootStore();
    await otherTabRenames(adapter);

    let ok = false;
    await act(async () => {
      ok = await view.result.current.addCareLog({
        species: 'Rabbit',
        animalId: 'animal-1',
        dateIso: '2026-12-14',
        type: 'Weight Check',
        title: 'Weight Check',
        weightGrams: 3200,
        showLegEarned: false,
        notes: '',
      });
    });

    expect(ok).toBe(true);
    const stored = adapter.read().animals.find((a) => a.id === 'animal-1');
    expect(stored?.weightGrams).toBe(3200);
    expect(stored?.name).toBe('Edited In A');
  });

  it('keeps the other tab name when a stale Bench weight is saved', async () => {
    const { view, adapter } = await bootStore();
    await otherTabRenames(adapter);

    let result: { ok: boolean } = { ok: false };
    await act(async () => {
      result = await view.result.current.commitBenchEntry({
        animalId: 'animal-1',
        weightGrams: 3300,
        notes: '',
      });
    });

    expect(result.ok).toBe(true);
    const stored = adapter.read().animals.find((a) => a.id === 'animal-1');
    expect(stored?.weightGrams).toBe(3300);
    expect(stored?.name).toBe('Edited In A');
  });

  it('keeps the other tab name when a stale archive write saves', async () => {
    const { view, adapter } = await bootStore();
    await otherTabRenames(adapter);

    await act(async () => {
      await view.result.current.archiveAnimals(['animal-1'], true);
    });

    const stored = adapter.read().animals.find((a) => a.id === 'animal-1');
    expect(stored?.archived).toBe(true);
    expect(stored?.name).toBe('Edited In A');
  });

  it('keeps the other tab name when a stale cage write saves', async () => {
    const { view, adapter } = await bootStore();
    await otherTabRenames(adapter);

    let ok = false;
    await act(async () => {
      ok = await view.result.current.assignAnimalToCage('animal-1', 'Barn B');
    });

    expect(ok).toBe(true);
    const stored = adapter.read().animals.find((a) => a.id === 'animal-1');
    expect(stored?.cageLocation).toBe('Barn B');
    expect(stored?.name).toBe('Edited In A');
  });
});
