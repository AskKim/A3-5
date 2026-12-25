// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * STORAGE-FULL-BANNER-STALE-1: a full-quota failure sets the full-storage banner and its stored
 * marker, a rejected write keeps both up, and a later successful write clears the banner with no
 * reload and clears the stored marker so a reload agrees; a fresh full quota still shows it.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  readStorageFullKnown,
  STORAGE_FULL_BANNER_MESSAGE,
  STORAGE_FULL_MARKER_KEY,
} from '../../storage/storageProtection';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const setupChoice = {
  workspaceName: 'Freed Space Farm',
  speciesNames: ['Rabbit'],
  mode: 'empty' as const,
};

const quotaError = () =>
  Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' });

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('full-storage banner clear on a successful write', () => {
  it('keeps the banner on a rejected write and clears it only after a write succeeds', async () => {
    const adapter = createMemoryStorageAdapter(makeEmptySnapshot());
    const originalReplace = adapter.replaceSnapshot.bind(adapter);
    adapter.replaceSnapshot = async () => {
      throw quotaError();
    };

    const first = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(first.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(first.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });

    // A write that hits a full quota sets the banner and the stored marker.
    await act(async () => {
      await expect(first.result.current.completeGettingStarted(setupChoice)).resolves.toBe(
        'storage-full'
      );
    });
    expect(readStorageFullKnown()).toBe(true);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBe('1');
    expect(first.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);

    // Still full: another rejected write must not clear the banner or the stored marker.
    await act(async () => {
      await expect(first.result.current.completeGettingStarted(setupChoice)).resolves.toBe(
        'storage-full'
      );
    });
    expect(readStorageFullKnown()).toBe(true);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBe('1');
    expect(first.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);

    // Space freed: the next write succeeds and clears the banner with no reload.
    adapter.replaceSnapshot = originalReplace;
    await act(async () => {
      await expect(first.result.current.completeGettingStarted(setupChoice)).resolves.toBe(
        'saved'
      );
    });
    expect(first.result.current.errorMessage).toBeNull();
    expect(readStorageFullKnown()).toBe(false);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBeNull();
    first.unmount();

    // A reload must not bring the banner back.
    const second = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(second.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(second.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    expect(readStorageFullKnown()).toBe(false);
    expect(second.result.current.errorMessage).toBeNull();

    // A fresh full-quota failure still shows the banner and stores the marker.
    adapter.replaceSnapshot = async () => {
      throw quotaError();
    };
    await act(async () => {
      await expect(second.result.current.completeGettingStarted(setupChoice)).resolves.toBe(
        'storage-full'
      );
    });
    expect(readStorageFullKnown()).toBe(true);
    expect(window.localStorage.getItem(STORAGE_FULL_MARKER_KEY)).toBe('1');
    expect(second.result.current.errorMessage).toBe(STORAGE_FULL_BANNER_MESSAGE);
    second.unmount();
  });
});
