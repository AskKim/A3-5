// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Residual arms of the store facade itself: the failure messages an adapter error turns into, the
 * browser-history guards, the deep-link boot, the pedigree-depth persistence rule and the small
 * notice and conflict controls. The action suites cover the successful writes; this one covers what
 * the facade does when a write fails or a history event arrives out of order.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BackgroundPausedError } from '../../engine/storage/lifecycleCoordinator';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { selectShellFacade } from '../workspaceStore/storeFacades';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

afterEach(() => {
  cleanup();
  setOpfsRootResolverForTest(null);
  // The quota case persists the known-full marker by design; keep that state out of the next case.
  window.localStorage.clear();
  window.sessionStorage.clear();
});

async function bootStore() {
  const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter, snapshot: view.result.current.snapshot! };
}

const quotaError = () => new DOMException('nope', 'QuotaExceededError');

describe('adapter failures become keeper-readable notices', () => {
  it('names a full device when the write hits the quota', async () => {
    const { view, adapter, snapshot } = await bootStore();
    expect(selectShellFacade(view.result.current)).toBe(view.result.current);
    adapter.saveCage = async () => {
      throw quotaError();
    };

    await act(async () => {
      await view.result.current.saveCage({ ...snapshot.cages[0], label: 'Full Pen' });
    });

    await waitFor(() => expect(view.result.current.errorMessage).toBeTruthy());
    expect(view.result.current.errorMessage).toContain(
      "This app's storage in this browser is full."
    );
  });

  it('names low memory when the write fails without memory to spare', async () => {
    const { view, adapter, snapshot } = await bootStore();
    adapter.saveCage = async () => {
      throw new Error('out of memory while encoding');
    };

    await act(async () => {
      await view.result.current.saveCage({ ...snapshot.cages[0], label: 'Low Mem Pen' });
    });

    await waitFor(() => expect(view.result.current.errorMessage).toBeTruthy());
    expect(view.result.current.errorMessage).toContain('Low memory while trying to save location Low Mem Pen.');
  });

  it('shows a plain sentence for any other write failure', async () => {
    const { view, adapter, snapshot } = await bootStore();
    adapter.saveCage = async () => {
      throw new Error('disk detached');
    };

    await act(async () => {
      await view.result.current.saveCage({ ...snapshot.cages[0], label: 'Detached Pen' });
    });

    await waitFor(() => expect(view.result.current.errorMessage).toBeTruthy());
    expect(view.result.current.errorMessage).toBe(
      'Could not save location Detached Pen. Nothing was saved; try again.'
    );
    expect(view.result.current.errorMessage).not.toContain('disk detached');
  });

  it('shows no error banner for a paused background task, with or without a severity', async () => {
    const { view, adapter, snapshot } = await bootStore();
    adapter.saveCage = async () => {
      throw new BackgroundPausedError('Directory sync');
    };

    await act(async () => {
      await view.result.current.saveCage({ ...snapshot.cages[0], label: 'Paused Pen' });
    });

    expect(view.result.current.errorMessage).toBeNull();

    adapter.saveCage = async () => {
      throw new BackgroundPausedError('Directory sync', { severityIssue: 'Folder permission lost' });
    };
    await act(async () => {
      await view.result.current.saveCage({ ...snapshot.cages[0], label: 'Severity Pen' });
    });

    expect(view.result.current.errorMessage).toBeNull();
  });
});

describe('browser history guards', () => {
  it('honours an animal deep link on boot', async () => {
    window.history.replaceState({}, '', '/?animalId=seed-rabbit-pgs');

    const { view } = await bootStore();

    await waitFor(() => expect(view.result.current.selectedAnimalId).toBe('seed-rabbit-pgs'));
  });

  it('ignores a modal entry and a repeat of the current route', async () => {
    const { view } = await bootStore();
    await act(async () => {
      view.result.current.setRoute('herd');
    });
    await waitFor(() => expect(view.result.current.route).toBe('herd'));

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeModal: true } }));
    });
    expect(view.result.current.route).toBe('herd');

    await act(async () => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { pedigreeRoute: 'herd' } })
      );
    });
    expect(view.result.current.route).toBe('herd');
  });
});

describe('pedigree depth persistence', () => {
  it('PEDIGREE-PREVIEW-1 opens at four, remembers the chosen preview depth, and leaves the document default alone', async () => {
    const base = makeCompactSampleSnapshot();
    const adapter = createMemoryStorageAdapter({
      ...base,
      settings: { ...base.settings, defaultGenerations: 6 },
    });
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });

    expect(view.result.current.pedigreeGenerations).toBe(4);

    await act(async () => {
      view.result.current.setPedigreeGenerations(7);
    });
    await waitFor(() =>
      expect(view.result.current.snapshot!.settings.pedigreePreviewGenerations).toBe(7)
    );
    expect(view.result.current.snapshot!.settings.defaultGenerations).toBe(6);

    await act(async () => {
      view.result.current.setPedigreeGenerations(4);
    });
    await waitFor(() =>
      expect(view.result.current.snapshot!.settings.pedigreePreviewGenerations).toBe(4)
    );
  });

  it('opens at the keeper\'s last chosen preview depth when the workspace remembers one', async () => {
    const base = makeCompactSampleSnapshot();
    const adapter = createMemoryStorageAdapter({
      ...base,
      settings: { ...base.settings, pedigreePreviewGenerations: 7 },
    });
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });

    expect(view.result.current.pedigreeGenerations).toBe(7);
  });
});

describe('notice and conflict controls', () => {
  it('clears a status message the keeper has read', async () => {
    const { view, snapshot } = await bootStore();
    const cage = snapshot.cages[0];

    await act(async () => {
      await view.result.current.saveCage({ ...cage, label: 'Cleared Notice Pen' });
    });
    await waitFor(() => expect(view.result.current.statusMessage).toBeTruthy());

    await act(async () => {
      view.result.current.clearStatusMessage();
    });
    expect(view.result.current.statusMessage).toBeNull();
  });

  it('switches to the herd and asks it to open the conflicts view', async () => {
    const { view } = await bootStore();

    await act(async () => {
      view.result.current.locateConflictsInHerd();
    });

    expect(view.result.current.route).toBe('herd');
    expect(view.result.current.requestedHerdConflictNonce).toBe(1);
    expect(view.result.current.selectedAnimalId).toBeNull();
  });

  it('dismisses the import conflict alert', async () => {
    const { view } = await bootStore();

    await act(async () => {
      view.result.current.dismissImportConflictAlert();
    });

    expect(view.result.current.importConflictAlert).toBeNull();
  });
});
