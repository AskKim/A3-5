// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opening a pedigree has to load exactly the ancestors the breeder asked to
 * see — no more, no fewer — and it must reach into an offloaded herd archive when a parent lives
 * there instead of drawing an empty box.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `loadPedigreeNeighborhood` in `useWorkspaceStore` (this file).
 *
 * The store offers two routes to the ancestors of a root animal: an adapter that can query the
 * neighbourhood itself, and the in-memory fallback that walks `sireId` / `damId` up to a bounded
 * depth. Offloaded ancestors then come from the pedigree LRU cache or from an OPFS herd archive,
 * each archive loaded once per session. A wrong depth shows a breeder the wrong generation, and a
 * missing hydration leaves a blank parent on a real pedigree, so each path is asserted directly.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { Animal } from '../../domain/models';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import type { loadOpfsHerdArchive } from '../../storage/opfsStorage';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

/** Controllable stand-in for the OPFS archive layer; only what this suite needs is replaced. */
const opfs = vi.hoisted(() => ({
  supported: false,
  bundle: null as unknown,
  loads: [] as string[],
  fail: false,
}));

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    isOpfsSupported: () => opfs.supported,
    loadOpfsHerdArchive: vi.fn(async (archiveKey: string) => {
      opfs.loads.push(archiveKey);
      if (opfs.fail) throw new Error('archive unreadable');
      return opfs.bundle;
    }),
  };
});

type ArchiveLoad = Awaited<ReturnType<typeof loadOpfsHerdArchive>>;

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  setOpfsRootResolverForTest(null);
  opfs.supported = false;
  opfs.bundle = null;
  opfs.loads = [];
  opfs.fail = false;
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

/** A → (B, C), B → D: depth 1 must reach the parents, depth 2 the grandparent. */
function lineage(): Animal[] {
  return [
    makeAnimal('A', { name: 'Root', sireId: 'B', damId: 'C' }),
    makeAnimal('B', { name: 'Sire', sireId: 'D', damId: '' }),
    makeAnimal('C', { name: 'Dam', sireId: '', damId: '' }),
    makeAnimal('D', { name: 'Grandsire', sireId: '', damId: '' }),
  ];
}

async function bootStore(animals: Animal[], adapterOverride?: Partial<ReturnType<typeof createMemoryStorageAdapter>>) {
  const base = createMemoryStorageAdapter(makeEmptySnapshot({ animals }));
  const adapter = adapterOverride ? { ...base, ...adapterOverride } : base;
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return view;
}

function sortedIds(animals: Animal[]): string[] {
  return animals.map((animal) => animal.id).sort();
}

describe('loadPedigreeNeighborhood', () => {
  it('loads only the root at depth zero', async () => {
    const view = await bootStore(lineage());

    const loaded = await view.result.current.loadPedigreeNeighborhood(['A'], 0);
    expect(sortedIds(loaded)).toEqual(['A']);
  });

  it('loads parents at depth one and the grandparent only at depth two', async () => {
    const view = await bootStore(lineage());

    const parents = await view.result.current.loadPedigreeNeighborhood(['A'], 1);
    expect(sortedIds(parents)).toEqual(['A', 'B', 'C']);

    const grandparents = await view.result.current.loadPedigreeNeighborhood(['A'], 2);
    expect(sortedIds(grandparents)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('ignores blank and repeated roots', async () => {
    const view = await bootStore(lineage());

    expect(await view.result.current.loadPedigreeNeighborhood([], 3)).toEqual([]);
    expect(await view.result.current.loadPedigreeNeighborhood(['  ', ''], 3)).toEqual([]);

    const deduped = await view.result.current.loadPedigreeNeighborhood(['A', 'A', 'B'], 0);
    expect(sortedIds(deduped)).toEqual(['A', 'B']);
  });

  it('clamps the requested depth to eight generations', async () => {
    // A1 → A2 → … → A10, so an unclamped depth would reach all ten.
    const chain = Array.from({ length: 10 }, (unused, index) =>
      makeAnimal(`A${index + 1}`, {
        name: `Line ${index + 1}`,
        sireId: index < 9 ? `A${index + 2}` : '',
        damId: '',
      })
    );
    const view = await bootStore(chain);

    const loaded = await view.result.current.loadPedigreeNeighborhood(['A1'], 99);
    expect(loaded).toHaveLength(9);
    expect(sortedIds(loaded)).not.toContain('A10');

    const clampedLow = await view.result.current.loadPedigreeNeighborhood(['A1'], -5);
    expect(sortedIds(clampedLow)).toEqual(['A1']);
  });

  it('asks the adapter for the neighbourhood when the adapter can answer', async () => {
    const fromAdapter = [makeAnimal('ADAPTER-1', { name: 'From adapter' })];
    const queryPedigreeNeighborhood = vi.fn(async () => fromAdapter);
    const view = await bootStore(lineage(), { queryPedigreeNeighborhood });

    const loaded = await view.result.current.loadPedigreeNeighborhood(['A'], 2);
    expect(queryPedigreeNeighborhood).toHaveBeenCalledWith(['A'], 2);
    expect(sortedIds(loaded)).toEqual(['ADAPTER-1']);
  });

  it('loads an offloaded herd archive once and remembers it', async () => {
    const archived = makeAnimal('F', {
      name: 'Archived sire',
      offloadedArchiveKey: 'herd-a',
      notes: '[Offloaded to OPFS /archives (herd-a)]',
    });
    const bundle: ArchiveLoad = {
      indexEntry: null,
      unpacked: { animals: [archived] },
      zipBytes: new Uint8Array(),
    } as unknown as ArchiveLoad;
    opfs.supported = true;
    opfs.bundle = bundle;

    const view = await bootStore([
      makeAnimal('E', { name: 'Stub foal', sireId: 'F', damId: '', offloadedArchiveKey: 'herd-a' }),
      archived,
    ]);

    const first = await view.result.current.loadPedigreeNeighborhood(['E'], 1);
    expect(sortedIds(first)).toEqual(['E', 'F']);
    expect(opfs.loads).toEqual(['herd-a']);

    // The archive stays loaded for the session: a second walk must not read it again.
    const second = await view.result.current.loadPedigreeNeighborhood(['E'], 1);
    expect(sortedIds(second)).toEqual(['E', 'F']);
    expect(opfs.loads).toEqual(['herd-a']);
  });

  it('keeps the offloaded stub usable when its archive cannot be read', async () => {
    opfs.supported = true;
    opfs.fail = true;

    const view = await bootStore([
      makeAnimal('E', { name: 'Stub foal', sireId: 'F', damId: '', offloadedArchiveKey: 'herd-b' }),
      makeAnimal('F', { name: 'Archived sire', offloadedArchiveKey: 'herd-b' }),
    ]);

    const loaded = await view.result.current.loadPedigreeNeighborhood(['E'], 1);
    expect(sortedIds(loaded)).toEqual(['E', 'F']);
    expect(opfs.loads).toEqual(['herd-b']);
  });
});
