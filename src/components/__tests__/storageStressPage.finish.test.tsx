// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * What the Storage Stress page shows when a run ends. The keeper compares one figure across phones —
 * rows in seconds — so the finished panel leads with it, the live counter and its time stay on screen
 * until she dismisses them, and every number says what it is and is not: the disk figure is the
 * browser's estimate for the whole site, not a measurement of the set the run wrote.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

const deps = vi.hoisted(() => ({
  writes: [] as string[],
}));

vi.mock('../../app/ports/storageStress', () => {
  const adapter = {
    saveSpeciesProfile: async () => {
      deps.writes.push('species');
    },
    deleteSpeciesProfile: async () => {},
    saveAnimalsBatch: async (rows: unknown[]) => {
      deps.writes.push(`animals:${rows.length}`);
    },
    saveBreeding: async () => {
      deps.writes.push('breeding');
    },
    saveAnimalPhotosBatch: async (rows: unknown[]) => {
      deps.writes.push(`photos:${rows.length}`);
    },
    deleteAnimalsBatch: async () => {},
    deleteBreeding: async () => {},
    deleteAnimalPhoto: async () => {},
  };
  return {
    STORAGE_STRESS_STORAGE_PORT: {
      hasLocalBackupStore: () => true,
      saveRollingBackup: async () => {},
      readUsageBytes: async () => 11 * 1024 * 1024,
      readStorageEstimate: async () => null,
      resetRunBytesWritten: () => {},
      readRunBytesWritten: () => 0,
      releaseStressCopies: async () => {},
      describeDevice: () => 'Tier 3 · Phone · ~4 GB browser RAM',
    },
    getStorageStressAdapter: () => adapter,
  };
});

const store = { snapshot: makeEmptySnapshot() } as unknown as StorageStressStorePort;

function renderPage() {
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
  deps.writes.length = 0;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('storage stress page when a run ends', () => {
  it('leads with rows in seconds, adds rows per second, and labels the disk figure as an estimate', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));

    await waitFor(() => expect(screen.getByText(/^Finished: Small$/)).toBeTruthy(), {
      timeout: 20_000,
    });

    // The one figure the keeper compares: rows in seconds, first line of the panel.
    expect(screen.getByText(/^361 rows in \d+\.\d+ seconds$/)).toBeTruthy();
    expect(screen.getByText(/rows per second\./)).toBeTruthy();
    // The site figure is named as the whole site's footprint, and the run's own cost has its own line.
    expect(screen.getByText(/Space this site uses in this browser:/)).toBeTruthy();
    expect(screen.getByText(/whole site's footprint, not this set's/)).toBeTruthy();
    expect(screen.getByText(/Bytes written by this run \(includes rewrites\):/)).toBeTruthy();
    expect(
      screen.getByText(/That covers the 1\.4 MiB of decoded photo bytes this set writes \(about 1\.9 MiB as base64 text in the database\)/)
    ).toBeTruthy();
    // And what the row figure counts.
    expect(screen.getByText(/its weigh-ins travel inside it/)).toBeTruthy();
  });

  it('keeps the last counter and time until the keeper dismisses them', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));

    await waitFor(() => expect(screen.getByText(/^Finished: Small$/)).toBeTruthy(), {
      timeout: 20_000,
    });

    expect(screen.getByText(/^Last numbers: Small$/)).toBeTruthy();
    expect(screen.getByText(/361 of 361 rows this run/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Dismiss$/ }));

    expect(screen.queryByText(/^Last numbers: Small$/)).toBeNull();
    expect(screen.queryByText(/361 of 361 rows this run/)).toBeNull();
  });
});
