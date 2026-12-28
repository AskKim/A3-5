// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Settings storage summary must show the app's known full state after a refusal and must phrase
 * a low browser estimate as an estimate, never as proof of free space.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import {
  clearStorageFullKnown,
  readStorageFullKnown,
  STORAGE_FULL_BANNER_MESSAGE,
  STORAGE_FULL_MARKER_KEY,
  writeStorageFullKnown,
} from '../../storage/storageProtection';
import type { StorageProtectionStatus } from '../../storage/storageProtection';
import type { Animal } from '../../domain/models';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';

const snapshot = makeCompactSampleSnapshot();

const lowEstimate: StorageProtectionStatus = {
  supported: true,
  persisted: true,
  usageBytes: 12_000_000,
  quotaBytes: 12_000_000_000,
  percentUsed: 0.1,
  checkedAtIso: '2026-12-21T12:00:00.000Z',
  isNativeWrapper: false,
  nativeContainerInfo: null,
};

function renderSettings(storageStatus: StorageProtectionStatus = lowEstimate) {
  render(
    <SettingsAndSyncScreen
      snapshot={snapshot}
      activeSpeciesName={snapshot.speciesProfiles[0]?.name ?? 'Rabbit'}
      storageStatus={storageStatus}
      backupStatus={null}
      openAddSpeciesOnMount={false}
      onConsumedOpenAddSpecies={vi.fn()}
      onUpdateSettings={vi.fn()}
      onSaveSpecies={vi.fn()}
      onDeleteSpecies={vi.fn()}
      onDownloadTimestampedSpeciesBackup={vi.fn()}
    />
  );
}

beforeEach(() => {
  window.localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('storage estimate truth on Settings', () => {
  it('shows the known full sentence instead of a low browser estimate after a refusal', () => {
    window.localStorage.setItem(STORAGE_FULL_MARKER_KEY, '1');
    renderSettings();

    expect(screen.getByText(/Storage is full\. Export a backup or free some space\./)).toBeTruthy();
    expect(screen.queryByText(/browser space/)).toBeNull();
    expect(
      screen.getByText(
        "The browser's reported space can be higher than what it lets this app write."
      )
    ).toBeTruthy();
  });

  it('pins the estimate wording with an estimate value', () => {
    renderSettings(lowEstimate);

    expect(screen.getByText(/about 0\.1% of the space this browser reports/)).toBeTruthy();
    expect(screen.queryByText(/of browser space/)).toBeNull();
  });

  it('says the storage figure is the browser estimate for the whole site', () => {
    renderSettings(lowEstimate);
    const heading = screen.getByRole('heading', { name: 'Device Storage, Photos & Memory' });
    const toggle = heading.closest('button');
    if (!toggle) throw new Error('storage section toggle not found');
    fireEvent.click(toggle);

    expect(
      screen.getByText(
        "This is the browser's estimate for this whole site; it includes your herd data, the app's files, caches and local Backup Copies, and the browser can move it on its own. A restore first saves a local Backup Copy of the herd and leaves it in this browser, so this figure can rise after a restore even when no records are lost."
      )
    ).toBeTruthy();
  });
});

describe('storage full marker', () => {
  it('is written on a quota refusal, survives a reload, and clears on the next successful save', async () => {
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    const originalSaveAnimal = adapter.saveAnimal.bind(adapter);
    const first = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(first.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(first.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    await act(async () => {
      first.result.current.setRoute('herd');
    });
    adapter.saveAnimal = async () => {
      throw Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' });
    };
    const draft = {
      ...first.result.current.snapshot!.animals[0],
      id: 'marker-lifecycle-animal',
      name: 'Marker Lifecycle Ewe',
    } as Animal;

    await act(async () => {
      await first.result.current.saveAnimal(draft);
    });

    expect(readStorageFullKnown()).toBe(true);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBe('1');
    expect(first.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    first.unmount();

    // A fresh store boots from the persisted marker, so Settings and the banner agree after reload.
    const second = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(second.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(second.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    expect(readStorageFullKnown()).toBe(true);
    expect(second.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);

    adapter.saveAnimal = originalSaveAnimal;
    await act(async () => {
      await second.result.current.saveAnimal(draft);
    });

    expect(readStorageFullKnown()).toBe(false);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBeNull();
    expect(second.result.current.errorMessage).toBeNull();
    second.unmount();

    // A relaunch after the good save shows no stale banner or marker.
    const third = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(third.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(third.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    expect(readStorageFullKnown()).toBe(false);
    expect(third.result.current.errorMessage).toBeNull();

    // A fresh quota failure still shows the full-storage marker and sentence.
    adapter.saveAnimal = async () => {
      throw Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' });
    };
    await act(async () => {
      await third.result.current.saveAnimal(draft);
    });
    expect(readStorageFullKnown()).toBe(true);
    expect(third.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    third.unmount();
  });

  it('clears the marker and banner on a later successful backup, and stays clear on relaunch', async () => {
    window.localStorage.setItem(STORAGE_FULL_MARKER_KEY, '1');
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    const first = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(first.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(first.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    expect(first.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);

    await act(async () => {
      await first.result.current.saveManualOpfsVaultBackup('after space freed');
    });

    expect(readStorageFullKnown()).toBe(false);
    expect(first.result.current.errorMessage).toBeNull();
    first.unmount();

    const relaunched = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(relaunched.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(relaunched.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    expect(readStorageFullKnown()).toBe(false);
    expect(relaunched.result.current.errorMessage).toBeNull();
    relaunched.unmount();
  });

  it('is safe when storage reads and writes throw', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    expect(() => writeStorageFullKnown()).not.toThrow();
    expect(readStorageFullKnown()).toBe(false);
    expect(() => clearStorageFullKnown()).not.toThrow();
    vi.restoreAllMocks();
  });
});
