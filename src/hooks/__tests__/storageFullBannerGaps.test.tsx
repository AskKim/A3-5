// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Audit 269 banner gaps: low-level and silent writes report through the one store path, a
 * successful write clears the stored full marker, and dismissing the banner sticks across reload.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { writeFormDraft } from '../../domain/models/helpers';
import {
  clearStorageFullKnown,
  isStorageFullBannerDismissed,
  readStorageFullKnown,
  STORAGE_FULL_BANNER_MESSAGE,
  STORAGE_FULL_MARKER_KEY,
  writeStorageFullKnown,
} from '../../storage/storageProtection';
import { recordExportedSyncOperations } from '../../storage/localSyncChannels';
import { setPwaUpdatePolicy } from '../../storage/pwaUpdateManager';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const quotaError = () =>
  Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' });

const failingDraftStorage = {
  getItem: () => null,
  setItem: () => {
    throw quotaError();
  },
  removeItem: () => undefined,
} as unknown as Parameters<typeof writeFormDraft>[2];

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

async function mountStore() {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot());
  const hook = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(hook.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return hook;
}

describe('storage-full banner gaps', () => {
  it('shows the full-storage sentence for a draft and a silent setting that hit quota', async () => {
    const hook = await mountStore();

    act(() => {
      writeFormDraft('note', { text: 'keep typing' }, failingDraftStorage);
    });
    expect(hook.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    expect(readStorageFullKnown()).toBe(true);

    act(() => {
      clearStorageFullKnown();
    });
    expect(hook.result.current.errorMessage).toBeNull();
    expect(readStorageFullKnown()).toBe(false);

    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string
    ) {
      if (key.includes('pwa_update_policy')) throw quotaError();
      return originalSetItem.call(this, key, value);
    });
    act(() => {
      setPwaUpdatePolicy('notify');
    });

    expect(hook.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    expect(readStorageFullKnown()).toBe(true);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBe('1');
    hook.unmount();
  });

  it('shows the full-storage sentence for a thread-state quota failure and clears dismissal', async () => {
    writeStorageFullKnown();
    const hook = await mountStore();
    expect(hook.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);

    act(() => {
      hook.result.current.clearErrorMessage();
    });
    expect(isStorageFullBannerDismissed()).toBe(true);

    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string
    ) {
      if (key.includes('syncExportedCounters')) throw quotaError();
      return originalSetItem.call(this, key, value);
    });
    act(() => {
      recordExportedSyncOperations([
        {
          op_id: 'op-1',
          entity_type: 'animal',
          entity_uuid: 'animal-1',
          device_id: 'test-device',
          timestamp: '2026-12-27T00:00:00.000Z',
          logical_counter: 1,
          field_name: 'weightGrams',
          new_value: 1,
        },
      ]);
    });

    expect(hook.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    expect(readStorageFullKnown()).toBe(true);
    expect(isStorageFullBannerDismissed()).toBe(false);
    hook.unmount();
  });

  it('clears the marker and live banner after a successful low-level write', async () => {
    writeStorageFullKnown();
    const hook = await mountStore();
    expect(hook.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);

    act(() => {
      writeFormDraft('note', { text: 'space is free again' });
    });

    expect(readStorageFullKnown()).toBe(false);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBeNull();
    expect(hook.result.current.errorMessage).toBeNull();
    hook.unmount();
  });

  it('keeps the banner dismissed for the same full-store event across reload and shows a new one', async () => {
    writeStorageFullKnown();
    const first = await mountStore();
    expect(first.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);

    act(() => {
      first.result.current.clearErrorMessage();
    });
    expect(first.result.current.errorMessage).toBeNull();
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBe('1');
    expect(readStorageFullKnown()).toBe(true);
    first.unmount();

    const second = await mountStore();
    expect(second.result.current.errorMessage).toBeNull();
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBe('1');
    expect(readStorageFullKnown()).toBe(true);

    act(() => {
      writeFormDraft('note', { text: 'new failed write' }, failingDraftStorage);
    });
    expect(second.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBe('1');
    second.unmount();

    const third = await mountStore();
    expect(third.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    third.unmount();
  });
});
