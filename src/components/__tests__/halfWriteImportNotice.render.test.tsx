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
  await screen.findByRole('button', { name: /Merge 1 Animal Into This App/i });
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
    let blockWrite = true;
    const write = adapter.replaceSnapshot.bind(adapter);
    vi.spyOn(adapter, 'replaceSnapshot').mockImplementation(async (snapshot) => {
      if (blockWrite) return new Promise<void>(() => {});
      return write(snapshot);
    });

    const first = render(<Flow adapter={adapter} />);
    await waitFor(() => expect(screen.queryByText('Loading')).toBeNull());
    await stageCsv(first.container);

    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal Into This App/i }));
    await waitFor(() =>
      expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain(
        '"action":"import"'
      )
    );
    // The merge is still in flight, so the preview is still up and no animal has landed.
    expect(screen.getByText(/Staged Export Archives/i)).toBeTruthy();
    expect(adapter.read().animals).toHaveLength(0);

    // Reload: the tab session and its liveness lock are gone, the old snapshot is still on disk.
    closeTab();
    first.unmount();
    blockWrite = false;
    const reopened = render(<Flow adapter={adapter} />);
    await waitFor(() => expect(screen.queryByText('Loading')).toBeNull());

    const notice = await screen.findByText(INTERRUPTED_ACTION_NOTICES.import);
    expect(notice).toBeTruthy();
    expect(adapter.read().animals).toHaveLength(0);

    // Stage the same CSV again and finish the import: the notice clears and the animal lands.
    await stageCsv(reopened.container);
    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal Into This App/i }));
    await waitFor(() => expect(adapter.read().animals).toHaveLength(1), { timeout: 10000 });
    await waitFor(() => expect(screen.queryByText(INTERRUPTED_ACTION_NOTICES.import)).toBeNull());
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  }, 30_000);
});
