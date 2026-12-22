// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: After a rolling-snapshot restore fails its read-back check, the keeper must
 * see both the failure banner and the check result line. The check result must stay on screen until
 * the keeper dismisses it, not disappear in the same tick it was set.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Boots the real workspace store on the in-memory adapter, renders the same status and error
 * banners as `src/App.tsx`, restores a rolling snapshot whose committed rows do not match, and
 * asserts the verification sentence paints before and after the failure banner appears. It then
 * dismisses the line through the status banner's own button.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSaveFailureNotice } from '../../app/saveFailureNoticeStore';
import { makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const restoredSnapshot = (animalCount: number): WorkspaceSnapshot =>
  makeEmptySnapshot({
    settings: makeSettings({ workspaceNameOnboarded: true }),
    animals: Array.from({ length: animalCount }, (_, i) => ({
      id: `restored-${i}`,
      name: `Restored ${i}`,
      species: 'Rabbit',
      sex: 'Doe',
      status: 'Active',
      _rev: 1,
    })) as unknown as WorkspaceSnapshot['animals'],
  });

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    loadRollingSnapshotBackup: vi.fn(async () => restoredSnapshot(5)),
  };
});

afterEach(() => {
  act(() => clearSaveFailureNotice());
  cleanup();
});

function Probe({
  adapter,
  storeRef,
}: {
  adapter: ReturnType<typeof createMemoryStorageAdapter>;
  storeRef: { current: ReturnType<typeof useWorkspaceStore> | null };
}) {
  const store = useWorkspaceStore({ storageAdapter: adapter });
  storeRef.current = store;
  return (
    <>
      {store.errorMessage && (
        <div role="alert">
          <span>{store.errorMessage}</span>
          <button type="button" onClick={store.clearErrorMessage}>
            Dismiss
          </button>
        </div>
      )}
      {store.statusMessage && (
        <div role="status">
          <span>{store.statusMessage}</span>
          <button
            type="button"
            onClick={store.clearStatusMessage}
            aria-label="Dismiss save notice"
          >
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}

describe('a failed restore verification line', () => {
  it('paints with the failure sentence and clears on dismissal', async () => {
    const initial = makeEmptySnapshot({
      settings: makeSettings({ workspaceNameOnboarded: true }),
      animals: Array.from({ length: 2 }, (_, i) => ({
        id: `local-${i}`,
        name: `Local ${i}`,
        species: 'Rabbit',
        sex: 'Doe',
        status: 'Active',
        _rev: 1,
      })) as unknown as WorkspaceSnapshot['animals'],
    });
    const adapter = createMemoryStorageAdapter(initial);
    let mismatch = false;
    const realLoad = adapter.loadSnapshot.bind(adapter);
    adapter.loadSnapshot = async (options) => {
      const snapshot = await realLoad(options);
      if (mismatch) snapshot.animals = snapshot.animals.slice(0, 1);
      return snapshot;
    };

    const storeRef: { current: ReturnType<typeof useWorkspaceStore> | null } = {
      current: null,
    };
    render(<Probe adapter={adapter} storeRef={storeRef} />);
    await waitFor(() => expect(storeRef.current?.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(storeRef.current?.snapshot).not.toBeNull(), { timeout: 10_000 });

    mismatch = true;
    await act(async () => {
      await storeRef.current!.restoreRollingBackupByKey('rolling-1').catch(() => undefined);
    });

    // The failure sentence is kept as it was.
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not restore rolling snapshot. Nothing was saved; try again.'
      )
    );
    // The verification line must also be on screen, not cleared in the same tick it was set.
    const status = screen.getByRole('status');
    expect(status.textContent).toMatch(
      /^Restore verification failed \(expected 5 animals \/ 0 photos, found .+\)\. Your previous workspace was put back\. Try again\./
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss save notice' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Restore verification failed/)).toBeNull();
    // The failure sentence stays readable after the check line is dismissed.
    expect(screen.getByRole('alert').textContent).toContain(
      'Could not restore rolling snapshot. Nothing was saved; try again.'
    );
  });
});
