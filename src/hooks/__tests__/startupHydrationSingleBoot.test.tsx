// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * One boot pass, one recovery decision.
 *
 * The phone report: after a Detonate run the keeper left the tab, Chrome reloaded it, the app went
 * through its opening sequence more than once, showed a recovery message, and then never asked her to
 * recover. Two things in the boot effect allow that: it is free to run again whenever one of its
 * dependencies changes identity while the first load is still in flight, and every re-run calls
 * `adapter.initialize` again — which starts by clearing the adapter's wiped-storage decision, so the
 * second pass reports "nothing was wiped" and the prompt is swallowed.
 *
 * The fix this test pins: the boot starts once per mount, and the recovery decision is applied once.
 */

import 'fake-indexeddb/auto';
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { WipedStorageRecoveryContext } from '../../storage/opfsStorage';
import { useStartupHydration } from '../workspaceStore/useStartupHydration';

const detectedContext = {
  detected: true,
  reason: 'rolling_backups',
  sentinel: {
    workspaceName: 'My Workspace',
    animalCount: 23501,
    nonTestingCount: 23501,
    lastSeenIso: '2026-12-13T19:00:00.000Z',
  },
  latestOpfsBackup: null,
  opfsBackupsCount: 0,
  opfsColdCount: 0,
  rollingBackupsCount: 1,
} as WipedStorageRecoveryContext;

afterEach(() => {
  vi.restoreAllMocks();
});

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** The adapter as the real one behaves: a fresh initialize re-reads, and finds nothing wiped. */
function makeAdapter(loadGate: Promise<void> = Promise.resolve()) {
  let calls = 0;
  const adapter = {
    engineName: 'sqlite-wasm',
    initialize: vi.fn(async () => {
      calls += 1;
      // Hold the first load open so a dependency change lands while the boot is in flight.
      await loadGate;
      return makeEmptySnapshot();
    }),
    getWipedRecoveryContext: vi.fn(() =>
      calls === 1 ? detectedContext : null
    ),
  } as unknown as StorageAdapter;
  return adapter;
}

interface Spies {
  setIsLoading: ReturnType<typeof vi.fn>;
  setWipedRecoveryContext: ReturnType<typeof vi.fn>;
  setStatusMessage: ReturnType<typeof vi.fn>;
}

function makeDeps(spies: Spies, adapter: StorageAdapter, refreshVaultAndColdStore: () => Promise<void>) {
  return {
    adapterRef: { current: adapter },
    snapshotRef: { current: null },
    setSnapshot: vi.fn(),
    setIsLoading: spies.setIsLoading,
    setWipedRecoveryContext: spies.setWipedRecoveryContext,
    setErrorMessage: vi.fn(),
    setStartupSchemaNotice: vi.fn(),
    setStatusMessage: spies.setStatusMessage,
    setPedigreeGenerations: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setHighlightedCageId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    setRoute: vi.fn(),
    setStorageStatus: vi.fn(),
    setSyncConflicts: vi.fn(),
    syncConflictsRef: { current: [] },
    refreshVaultAndColdStore,
    ensureMaxRevIndexInitialized: vi.fn(async () => {}),
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => task()),
  } as unknown as Parameters<typeof useStartupHydration>[0];
}

describe('startup hydration makes one boot pass and one recovery decision', () => {
  it('does not boot again when a dependency changes identity mid-load, and keeps the decision', async () => {
    const loadGate = deferred();
    const adapter = makeAdapter(loadGate.promise);
    // Both dependency objects share one set of spies, so every pass records into the same log.
    const spies: Spies = {
      setIsLoading: vi.fn(),
      setWipedRecoveryContext: vi.fn(),
      setStatusMessage: vi.fn(),
    };
    const firstDeps = makeDeps(spies, adapter, async () => {});

    const view = renderHook(
      (deps: Parameters<typeof useStartupHydration>[0]) => useStartupHydration(deps),
      { initialProps: firstDeps }
    );

    // A caller hands over a new callback object while the first load is still running. Today this
    // tears the effect down and starts a second adapter.initialize(), whose re-read finds no wiped
    // evidence and clears the prompt.
    view.rerender(makeDeps(spies, adapter, async () => {}));
    loadGate.resolve();

    await waitFor(() => expect(spies.setIsLoading).toHaveBeenCalled(), { timeout: 5000 });

    expect(adapter.initialize).toHaveBeenCalledTimes(1);
    const contextWrites = spies.setWipedRecoveryContext.mock.calls.map((call) => call[0]);
    expect(contextWrites.filter((value) => value !== null)).toHaveLength(1);
    expect(contextWrites[contextWrites.length - 1]).toEqual(detectedContext);
  });
});
