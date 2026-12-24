// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: After the first screen paints, the app keeps working on the herd in the
 * background: it repairs a parent link that points at an animal that is gone, trims old resolved
 * sync conflicts, asks the browser for a permanent storage lock and reloads the herd when another
 * tab saves. None of it is visible, so none of it was tested — a silent failure here means a stale
 * screen or a repair that never reaches the disk.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useWorkspaceStore` deferred startup maintenance and the cross-tab silent reload: the 0 ms deferred
 * timer (vault status refresh, persistent-storage verdict, sync-conflict retention, health
 * auto-repair) and `reloadFromAdapterSilently` driven through the cross-tab commit subscription.
 *
 * The store runs for real against the in-memory adapter; IndexedDB comes from
 * `fake-indexeddb/auto`, so the conflict rows and the outbox are read and deleted by the shipped
 * code rather than a mock.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import {
  deleteSyncConflictsFromIdb,
  loadAllSyncConflictsFromIdb,
  saveSyncConflictInIdb,
} from '../../storage/localSyncChannels';
import { useWorkspaceStore } from '../useWorkspaceStore';
import {
  createMemoryStorageAdapter,
  type MemoryStorageAdapter,
} from './support/memoryStorageAdapter';

const channels = vi.hoisted(() => ({ handlers: [] as Array<(event: import('../../storage/localSyncChannels').CrossTabDbCommitEvent) => void> }));

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    subscribeCrossTabDbCommits: (handler: (event: import('../../storage/localSyncChannels').CrossTabDbCommitEvent) => void) => {
      channels.handlers.push(handler);
      return () => {
        const index = channels.handlers.indexOf(handler);
        if (index >= 0) channels.handlers.splice(index, 1);
      };
    },
  };
});

function mountStore(adapter: MemoryStorageAdapter) {
  window.history.replaceState({}, '', '/');
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  return view;
}

async function booted(view: ReturnType<typeof mountStore>): Promise<void> {
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
}

function makeConflict(id: string, overrides: Partial<SyncConflictEntry> = {}): SyncConflictEntry {
  return {
    conflict_id: id,
    entity_type: 'animal',
    entity_uuid: `entity-${id}`,
    entity_label: `Animal ${id}`,
    field_name: 'name',
    winning_value: 'Biscuit',
    winning_device_id: 'device-winner',
    winning_timestamp: '2026-01-02T00:00:00.000Z',
    losing_value: 'Biscotti',
    losing_device_id: 'device-loser',
    losing_timestamp: '2026-01-01T00:00:00.000Z',
    detected_at: '2026-01-01T00:00:00.000Z',
    resolved: false,
    ...overrides,
  };
}

beforeEach(async () => {
  channels.handlers.length = 0;
  const leftovers = await loadAllSyncConflictsFromIdb();
  if (leftovers.length > 0) {
    await deleteSyncConflictsFromIdb(leftovers.map((c) => c.conflict_id));
  }
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
});

describe('deferred startup maintenance', () => {
  it('repairs a parent link that points at a missing animal and persists the repair', async () => {
    const seed = makeCompactSampleSnapshot();
    const target = seed.animals[0];
    const broken = {
      ...seed,
      animals: seed.animals.map((a) =>
        a.id === target.id ? { ...a, sireId: 'ghost-sire-999' } : a
      ),
    };
    const adapter = createMemoryStorageAdapter(broken);
    const view = mountStore(adapter);

    await booted(view);

    await waitFor(
      () => {
        const repaired = adapter.read().animals.find((a) => a.id === target.id);
        expect(repaired?.sireId).toBe('');
      },
      { timeout: 10_000 }
    );
    const onScreen = view.result.current.snapshot!.animals.find((a) => a.id === target.id);
    expect(onScreen?.sireId).toBe('');
    expect(adapter.writes).toContain('replace');
  });

  it('prunes resolved sync conflicts past the window and keeps an open one', async () => {
    const dayMs = 24 * 60 * 60 * 1000;
    const oldResolved = makeConflict('conflict-old', {
      resolved: true,
      resolved_at: new Date(Date.now() - 90 * dayMs).toISOString(),
    });
    const stillOpen = makeConflict('conflict-open');
    await saveSyncConflictInIdb(oldResolved);
    await saveSyncConflictInIdb(stillOpen);

    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    const view = mountStore(adapter);
    await booted(view);

    await waitFor(
      () => {
        const ids = view.result.current.syncConflicts.map((c) => c.conflict_id);
        expect(ids).toEqual(['conflict-open']);
      },
      { timeout: 10_000 }
    );
    await waitFor(
      async () => {
        const persisted = await loadAllSyncConflictsFromIdb();
        expect(persisted.map((c) => c.conflict_id)).toEqual(['conflict-open']);
      },
      { timeout: 10_000 }
    );
  });

  it('reports the persistent-storage verdict after the first paint', async () => {
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    const view = mountStore(adapter);
    await booted(view);

    await waitFor(() => expect(view.result.current.storageStatus).not.toBeNull(), {
      timeout: 10_000,
    });
    expect(typeof view.result.current.storageStatus?.persisted).toBe('boolean');
  });
});

describe('cross-tab silent reload', () => {
  it('swaps in another tab’s herd and falls back to a species that still exists', async () => {
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    const view = mountStore(adapter);
    await booted(view);

    const next = {
      ...makeEmptySnapshot(),
      settings: { ...makeEmptySnapshot().settings, defaultSpecies: 'Sheep' },
      speciesProfiles: [makeSpeciesProfile('Sheep')],
      animals: [makeAnimal('sheep-1', { species: 'Sheep', name: 'Ewe One' })],
    };
    adapter.seed(next);

    await act(async () => {
      for (const handler of channels.handlers) handler({ epoch: 1, writerTabId: 'other-tab', committedAtIso: '2026-01-01T00:00:00.000Z' });
    });

    await waitFor(
      () => {
        const ids = view.result.current.snapshot?.animals.map((a) => a.id) ?? [];
        expect(ids).toEqual(['sheep-1']);
      },
      { timeout: 10_000 }
    );
    expect(view.result.current.activeSpeciesName).toBe('Sheep');
    expect(view.result.current.isLoading).toBe(false);
  });
});
