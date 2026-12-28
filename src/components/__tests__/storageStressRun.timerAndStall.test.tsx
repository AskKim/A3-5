// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Storage Stress run timer: a live heartbeat every 900 ms while a run is held, and the
 * five-minute stall guard that stops a silent device, writes the run record as failed and names
 * the failure on screen.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';

const LAST_RUN_KEY = 'pedigree.storageStress.lastRun.v1';

const deps = vi.hoisted(() => ({
  gate: null as Promise<void> | null,
  gateStarted: false,
  releases: [] as Array<() => void>,
}));

vi.mock('../../app/ports/storageStress', () => {
  const adapter = {
    saveSpeciesProfile: async () => {},
    deleteSpeciesProfile: async () => {},
    saveAnimalsBatch: async () => {},
    saveBreedingsBatch: async () => {},
    saveBreeding: async () => {},
    saveAnimalPhotosBatch: async () => {},
    deleteAnimalsBatch: async () => {},
    deleteBreedingsBatch: async () => {},
    deleteBreeding: async () => {},
    deleteAnimalPhoto: async () => {},
    deleteAnimalPhotosBatch: async () => {},
  };
  return {
    STORAGE_STRESS_STORAGE_PORT: {
      hasLocalBackupStore: () => true,
      saveRollingBackup: async () => {
        if (deps.gate) {
          deps.gateStarted = true;
          await deps.gate;
        }
      },
      readUsageBytes: async () => 12 * 1024 * 1024,
      readStorageEstimate: async () => null,
      resetRunBytesWritten: () => {},
      readRunBytesWritten: () => 0,
      releaseStressCopies: async () => {},
      describeDevice: () => 'Tier 3 · Phone · ~4 GB browser RAM',
    },
    getStorageStressAdapter: () => adapter,
  };
});

function renderPage(snapshot: WorkspaceSnapshot = makeEmptySnapshot()) {
  const store = { snapshot } as unknown as StorageStressStorePort;
  return render(
    <StorageStressPage
      onBackToAdmin={() => undefined}
      store={store}
      services={buildAdminStorageStressServices()}
    />
  );
}

beforeEach(() => {
  window.localStorage.clear();
  deps.gate = null;
  deps.gateStarted = false;
  deps.releases = [];
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('Storage Stress run timer', () => {
  it('writes a heartbeat while a run is held and stops a stalled run after five minutes', async () => {
    let now = 1_000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    let release!: () => void;
    deps.gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));
    await waitFor(() => expect(deps.gateStarted).toBe(true));
    const initialWrites = setItem.mock.calls.filter(([key]) => key === LAST_RUN_KEY).length;
    expect(initialWrites).toBeGreaterThanOrEqual(1);

    // One heartbeat interval later the run record is refreshed with the live elapsed time.
    now += 1_000;
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    const afterHeartbeat = setItem.mock.calls.filter(([key]) => key === LAST_RUN_KEY).length;
    expect(afterHeartbeat).toBeGreaterThan(initialWrites);
    const record = JSON.parse(window.localStorage.getItem(LAST_RUN_KEY) ?? '{}') as {
      elapsedMs?: number;
      endedAs?: string | null;
    };
    expect(record.elapsedMs).toBe(1_000);
    expect(record.endedAs).toBeNull();

    // Five minutes without progress stops the run: the failure is named and the record is closed.
    now += 5 * 60_000;
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(await screen.findByText(/The device stopped responding for 5 minutes/)).toBeTruthy();
    const closed = JSON.parse(window.localStorage.getItem(LAST_RUN_KEY) ?? '{}') as {
      endedAs?: string | null;
      endedAtIso?: string | null;
    };
    expect(closed.endedAs).toBe('failed');
    expect(closed.endedAtIso).not.toBeNull();

    // Advance far past the stall to prove the interval cleared and the failure is not rewritten.
    now += 60_000;
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(
      setItem.mock.calls.filter(([key]) => key === LAST_RUN_KEY).length
    ).toBe(afterHeartbeat + 2);

    await act(async () => {
      release();
      await Promise.resolve();
    });
  });
});
