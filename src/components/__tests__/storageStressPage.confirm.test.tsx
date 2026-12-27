// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Detonate and Clear now stand apart, and each one asks before it acts.
 * Detonate writes the largest set and can fill a phone; Clear deletes every stress row and cannot be
 * undone. Pressing either one shows one question and two buttons, and nothing happens until the
 * keeper answers. The small sets still run on one press.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `StorageStressPage` against a fake adapter and a fake storage port. Three promises: Detonate asks
 * first and writes nothing until confirmed, Clear asks first and deletes nothing until confirmed, and
 * a safe size does not ask. The confirmation lives on the page (no `window.confirm`), so it can be
 * read, cancelled and answered with the keyboard.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';

const deps = vi.hoisted(() => ({
  writes: [] as string[],
  released: 0,
  usageBefore: 100 * 1024 * 1024,
  usageAfter: 40 * 1024 * 1024,
  usageCalls: 0,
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
    deleteAnimalsBatch: async () => {},
    deleteBreedingsBatch: async () => {},
    deleteBreeding: async () => {},
    deleteAnimalPhoto: async () => {},
    deleteAnimalPhotosBatch: async () => {},
  };
  return {
    STORAGE_STRESS_STORAGE_PORT: {
      hasLocalBackupStore: () => true,
      saveRollingBackup: async () => {},
      readUsageBytes: async () => (deps.usageCalls++ === 0 ? deps.usageBefore : deps.usageAfter),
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
  deps.writes.length = 0;
  deps.released = 0;
  deps.usageBefore = 100 * 1024 * 1024;
  deps.usageAfter = 40 * 1024 * 1024;
  deps.usageCalls = 0;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('Detonate asks before it writes', () => {
  it('Detonate writes nothing until the keeper confirms, and does nothing when they cancel', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Detonate/ }));

    const question = await screen.findByRole('alertdialog');
    expect(question.textContent).toContain('Write the Detonate set?');
    expect(question.textContent).toContain('This cannot be undone until you clear it.');
    expect(deps.writes).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: /No, keep it clean/ }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(deps.writes).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: /Detonate/ }));
    await screen.findByRole('alertdialog');
    fireEvent.click(screen.getByRole('button', { name: /Yes, write Detonate/ }));

    await waitFor(() => expect(deps.writes[0]).toBe('species'), { timeout: 120_000 });
    expect(screen.queryByRole('alertdialog')).toBeNull();
  }, 180_000);
});

describe('Clear asks before it deletes', () => {
  it('keeps every row until the keeper confirms', async () => {
    renderPage(snapshotWithStressRows());

    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));

    const question = await screen.findByRole('alertdialog');
    expect(question.textContent).toContain('Remove 1 marked rows?');
    expect(deps.released).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /Yes, remove 1 rows/ }));

    await waitFor(() => expect(screen.getByText(/^Cleared$/)).toBeTruthy());
    expect(deps.released).toBe(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('asks nothing when there is nothing to remove', () => {
    renderPage();
    expect((screen.getByRole('button', { name: /Clear the marked rows/ }) as HTMLButtonElement)
      .disabled).toBe(true);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

describe('a safe size runs on one press', () => {
  it('Small asks no question', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await waitFor(() => expect(screen.getByText(/^Finished: Small$/)).toBeTruthy(), {
      timeout: 20_000,
    });
  });
});

describe('the two controls stand apart', () => {
  it('puts Clear in its own section, below the write buttons', () => {
    renderPage(snapshotWithStressRows());
    const writeSection = screen.getByRole('region', { name: 'Write a set' });
    const removeSection = screen.getByRole('region', { name: 'Remove the set' });
    expect(writeSection.contains(screen.getByRole('button', { name: /Detonate/ }))).toBe(true);
    expect(writeSection.contains(screen.getByRole('button', { name: /Clear the marked rows/ }))).toBe(
      false
    );
    expect(removeSection.contains(screen.getByRole('button', { name: /Clear the marked rows/ }))).toBe(
      true
    );
  });
});
