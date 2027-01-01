// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HALF-WRITE-NOTICE-1 import notice after a staged CSV preview reload.
 *
 * Real `ExternalImporterPanel`, real `useWorkspaceStore` on the memory adapter and the App status
 * banner: a staged CSV merge is cut off before the write lands, the tab closes, the reopened app
 * pins the import notice against the old snapshot, and the notice clears after the import lands.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTERRUPTED_ACTION_NOTICES } from '../../domain/interruptedActionNotice';
import { makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { UniversalPedigreeImporter } from '../../domain/importers/universalPedigreeImporter';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  clearPendingKeeperAction,
} from '../../hooks/workspaceStore/pendingKeeperAction';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { ExternalImporterPanel } from '../ExternalImporterPanel';

vi.mock('../../storage/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/offThreadWorkerClient')>();
  return {
    ...actual,
    parseExternalImportOffThread: async (
      _platformId: string,
      inputs: Parameters<typeof actual.parseExternalImportOffThread>[1],
      existingSnapshot: Parameters<typeof actual.parseExternalImportOffThread>[2]
    ) =>
      UniversalPedigreeImporter.parse(inputs, existingSnapshot, {
        fallbackSpeciesName: 'Rabbit',
      }),
  };
});

const ASYNC_WAIT = { timeout: 15_000 };

const locksState = { held: new Set<string>() };

function installWebLocks() {
  const locks = {
    request: async (
      name: string,
      options: { ifAvailable?: boolean } | undefined,
      callback: (lock?: { name?: string } | null) => Promise<unknown>
    ) => {
      if (locksState.held.has(name)) {
        if (options?.ifAvailable) return callback(null);
        return new Promise(() => {});
      }
      locksState.held.add(name);
      try {
        return await callback({ name });
      } finally {
        locksState.held.delete(name);
      }
    },
  };
  Object.defineProperty(window.navigator, 'locks', {
    value: locks,
    configurable: true,
    writable: true,
  });
}

function closeTab() {
  window.sessionStorage.clear();
  locksState.held.clear();
}

function seedAdapter() {
  return createMemoryStorageAdapter(
    makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [],
    })
  );
}

function Flow({ adapter }: { adapter: ReturnType<typeof createMemoryStorageAdapter> }) {
  const store = useWorkspaceStore({ storageAdapter: adapter });
  if (store.isLoading || !store.snapshot) return <div>Loading</div>;
  return (
    <>
      {store.statusMessage && (
        <div role="status" aria-label="App notice">
          <span>{store.statusMessage}</span>
        </div>
      )}
      <ExternalImporterPanel
        snapshot={store.snapshot}
        activeSpeciesName={store.activeSpeciesName}
        onCommitImport={(preview, photos, conflicts) =>
          store.applyPlatformImportPreview(preview, photos, conflicts)
        }
      />
    </>
  );
}

async function stageCsv(container: HTMLElement) {
  const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(['Name,Species\nNotice Bramble,Rabbit\n'], 'notice.csv', {
    type: 'text/csv',
  });
  fireEvent.change(fileInput, { target: { files: [file] } });
  await screen.findByRole(
    'button',
    { name: /Merge 1 Animal Into This App/i },
    ASYNC_WAIT
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  locksState.held.clear();
  installWebLocks();
});

afterEach(async () => {
  cleanup();
  await clearPendingKeeperAction();
  window.localStorage.clear();
  window.sessionStorage.clear();
  locksState.held.clear();
  vi.restoreAllMocks();
});

describe('HALF-WRITE-NOTICE-1 import notice after a staged CSV reload', () => {
  it('pins the import notice after a reload with the preview up and clears it after the import', async () => {
    const adapter = seedAdapter();
    let firstWriteCaptured = false;
    let releaseFirstWrite = () => {};
    const write = adapter.replaceSnapshot.bind(adapter);
    vi.spyOn(adapter, 'replaceSnapshot').mockImplementation((snapshot) => {
      if (!firstWriteCaptured) {
        firstWriteCaptured = true;
        return new Promise<void>((resolve) => {
          releaseFirstWrite = resolve;
        });
      }
      return write(snapshot);
    });

    const first = render(<Flow adapter={adapter} />);
    await waitFor(() => expect(screen.queryByText('Loading')).toBeNull(), ASYNC_WAIT);
    await stageCsv(first.container);

    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal Into This App/i }));
    await waitFor(
      () =>
        expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain(
          '"action":"import"'
        ),
      ASYNC_WAIT
    );
    // Wait until the first import is actually parked at the write, not just marked pending.
    await waitFor(() => expect(adapter.replaceSnapshot).toHaveBeenCalledTimes(1), ASYNC_WAIT);
    // The merge is still in flight, so the preview is still up and no animal has landed.
    expect(screen.getByText(/Staged Export Archives/i)).toBeTruthy();
    expect(adapter.read().animals).toHaveLength(0);
    const pendingMark = window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    expect(pendingMark).toContain('"action":"import"');

    // End the parked write without touching the adapter, then wait for the old flow and its
    // in-tab mutation lock to finish before the reload continues in the same process.
    first.unmount();
    releaseFirstWrite();
    await waitFor(
      () => expect(document.documentElement.dataset.pedigreeImporting).toBeUndefined(),
      ASYNC_WAIT
    );

    // Reload: the tab session and its liveness lock are gone, the old snapshot is still on disk.
    closeTab();
    window.localStorage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, pendingMark ?? '');
    const reopened = render(<Flow adapter={adapter} />);
    await waitFor(() => expect(screen.queryByText('Loading')).toBeNull(), ASYNC_WAIT);

    const notice = await screen.findByText(INTERRUPTED_ACTION_NOTICES.import, {}, ASYNC_WAIT);
    expect(notice).toBeTruthy();
    expect(adapter.read().animals).toHaveLength(0);

    // Stage the same CSV again and finish the import: the notice clears and the animal lands.
    await stageCsv(reopened.container);
    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal Into This App/i }));
    await waitFor(() => expect(adapter.read().animals).toHaveLength(1), ASYNC_WAIT);
    await waitFor(
      () => expect(screen.queryByText(INTERRUPTED_ACTION_NOTICES.import)).toBeNull(),
      ASYNC_WAIT
    );
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  }, 45_000);
});
