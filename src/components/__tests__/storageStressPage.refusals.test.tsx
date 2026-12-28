// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the StorageStressPage refusal arms behind COVERAGE-WEAK-COMPONENTS-5:
 * a missing backup store, a refused Clear, a cancelled Clear, a full localStorage run record and
 * corrupt last-run records.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';

const LAST_RUN_KEY = 'pedigree.storageStress.lastRun.v1';

const deps = vi.hoisted(() => ({
  hasBackupStore: true,
  backupError: null as Error | null,
  deleteError: null as Error | null,
  writes: [] as string[],
  released: 0,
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
    saveBreedingsBatch: async (rows: unknown[]) => {
      deps.writes.push(`breedings:${rows.length}`);
    },
    saveBreeding: async () => {
      deps.writes.push('breeding');
    },
    saveAnimalPhotosBatch: async (rows: unknown[]) => {
      deps.writes.push(`photos:${rows.length}`);
    },
    deleteAnimalsBatch: async () => {
      if (deps.deleteError) throw deps.deleteError;
    },
    deleteBreedingsBatch: async () => {},
    deleteBreeding: async () => {},
    deleteAnimalPhoto: async () => {},
    deleteAnimalPhotosBatch: async () => {},
  };
  return {
    STORAGE_STRESS_STORAGE_PORT: {
      hasLocalBackupStore: () => deps.hasBackupStore,
      saveRollingBackup: async () => {
        if (deps.backupError) throw deps.backupError;
      },
      readUsageBytes: async () => 100 * 1024 * 1024,
      readStorageEstimate: async () => null,
      resetRunBytesWritten: () => {},
      readRunBytesWritten: () => 0,
      releaseStressCopies: async () => {
        deps.released += 1;
      },
      describeDevice: () => 'Tier 3 · Phone · ~4 GB browser RAM',
    },
    getStorageStressAdapter: () => adapter,
  };
});

function snapshotWithStressRows(): WorkspaceSnapshot {
  const base = makeEmptySnapshot();
  return {
    ...base,
    animals: [
      {
        ...(base.animals[0] ?? {}),
        id: 'stress-a-1',
        species: 'Storage Stress',
        name: 'Stress row',
        notes: 'storage-stress-generated',
      } as WorkspaceSnapshot['animals'][number],
    ],
  };
}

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
  deps.hasBackupStore = true;
  deps.backupError = null;
  deps.deleteError = null;
  deps.writes.length = 0;
  deps.released = 0;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('StorageStressPage refusal arms', () => {
  it('refuses Small before writing when this browser has no local backup store', async () => {
    deps.hasBackupStore = false;
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));

    const failure = await screen.findByRole('region', { name: /Failed: The write was refused/ });
    expect(failure.textContent).toContain(
      'This browser has no local backup store, so a pre-run backup cannot be taken.'
    );
    expect(failure.textContent).toContain('0 rows written before the failure, Small run');
    expect(deps.writes).toEqual([]);
    expect((screen.getByRole('button', { name: /^Small/ }) as HTMLButtonElement).disabled).toBe(
      false
    );
    const record = JSON.parse(window.localStorage.getItem(LAST_RUN_KEY) ?? '{}');
    expect(record.endedAs).toBe('failed');
  });

  it('names a refused backup for the edge run and leaves the page usable', async () => {
    deps.backupError = new Error('Backup disk is full.');
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Find the edge/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, find the edge/ }));

    const failure = await screen.findByRole('region', { name: /Failed: The write was refused/ });
    expect(failure.textContent).toContain('Backup disk is full.');
    expect(failure.textContent).toContain('0 rows written before the failure, Find the edge run');
    expect(deps.writes).toEqual([]);
    expect((screen.getByRole('button', { name: /Detonate/ }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });

  it('reports a refused Clear and keeps the rows on the page', async () => {
    deps.deleteError = new Error('The delete was refused.');
    renderPage(snapshotWithStressRows());

    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, remove 1 rows/ }));

    const failure = await screen.findByRole('region', { name: /Failed: The write was refused/ });
    expect(failure.textContent).toContain('The delete was refused.');
    expect(deps.released).toBe(0);
    expect(screen.queryByText(/^Cleared$/)).toBeNull();
    expect(
      (screen.getByRole('button', { name: /Clear the marked rows/ }) as HTMLButtonElement).disabled
    ).toBe(false);
  });

  it('does nothing when the keeper cancels Clear', async () => {
    renderPage(snapshotWithStressRows());

    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    fireEvent.click(await screen.findByRole('button', { name: /No, keep them/ }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(deps.released).toBe(0);
    expect(
      (screen.getByRole('button', { name: /Clear the marked rows/ }) as HTMLButtonElement).disabled
    ).toBe(false);
  });

  it('refuses the run when localStorage will not take the run record', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string) => {
      if (key === LAST_RUN_KEY) throw new DOMException('full', 'QuotaExceededError');
    });
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));

    expect(await screen.findByText('No room for the run record.')).toBeTruthy();
    expect(deps.writes).toEqual([]);
    expect((screen.getByRole('button', { name: /^Small/ }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });

  it.each([
    '{not json',
    '[]',
    '{"deviceLine":1}',
    '{"deviceLine":"Phone","presetId":"nope"}',
    '{"deviceLine":"Phone","presetId":"small","startedAtIso":1}',
    '{"deviceLine":"Phone","presetId":"small","startedAtIso":"x","heartbeatAtIso":1}',
    '{"deviceLine":"Phone","presetId":"small","startedAtIso":"x","heartbeatAtIso":"y","rowsWritten":"nope"}',
  ])('ignores an untrustworthy last-run record %s', (raw) => {
    window.localStorage.setItem(LAST_RUN_KEY, raw);
    renderPage();
    expect(screen.queryByText(/Last heartbeat:/)).toBeNull();
    expect(screen.getByRole('button', { name: /^Small/ })).toBeTruthy();
    cleanup();
  });

  it('shows a trusted last-run record once the shape is valid', () => {
    window.localStorage.setItem(
      LAST_RUN_KEY,
      JSON.stringify({
        schema: 1,
        deviceLine: 'Tier 3',
        presetId: 'edge',
        startedAtIso: '2026-12-17T00:00:00.000Z',
        heartbeatAtIso: '2026-12-17T00:01:00.000Z',
        rowsWritten: 12,
        elapsedMs: 60_000,
        endedAtIso: null,
        endedAs: null,
      })
    );
    renderPage();
    const panel = screen.getByRole('region', { name: /Last run/ });
    expect(panel.textContent).toContain('Tier 3. Size: Find the edge');
    expect(panel.textContent).toContain('12 rows written in 1 min');
    expect(panel.textContent).toContain('This run was cut off.');
    expect(panel.textContent).toContain('The tab died or the device restarted');
  });
});
