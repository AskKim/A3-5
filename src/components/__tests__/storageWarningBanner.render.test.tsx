// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The storage warning the keeper sees: a refused save or a lost database must reach the screen, and
 * the first warning must survive until someone dismisses it.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StorageWarningBanner } from '../StorageWarningBanner';
import {
  STORAGE_WARNING_TEXT,
  clearStorageWarning,
  getStorageWarning,
  isStorageFullError,
  reportStorageWarning,
  subscribeStorageWarning,
} from '@engine/storage/storageWatch';

afterEach(() => {
  cleanup();
  clearStorageWarning();
});

describe('the storage watch', () => {
  it('keeps the first warning until it is cleared', () => {
    reportStorageWarning('write-refused', STORAGE_WARNING_TEXT['write-refused']);
    reportStorageWarning('driver-unavailable', STORAGE_WARNING_TEXT['driver-unavailable']);

    expect(getStorageWarning()?.kind).toBe('write-refused');
    clearStorageWarning();
    expect(getStorageWarning()).toBeNull();
  });

  it('tells its listeners when a warning arrives and when it goes', () => {
    const listener = vi.fn();
    const stop = subscribeStorageWarning(listener);
    reportStorageWarning('store-unreadable', 'kept a copy');
    clearStorageWarning();
    stop();

    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener.mock.calls[0][0]?.kind).toBe('store-unreadable');
    expect(listener.mock.calls[1][0]).toBeNull();
  });

  it('knows a full device from any other failure', () => {
    expect(isStorageFullError({ name: 'QuotaExceededError' })).toBe(true);
    expect(isStorageFullError({ code: 22 })).toBe(true);
    expect(isStorageFullError(new Error('QuotaExceededError: no room'))).toBe(true);
    expect(isStorageFullError(new Error('no space left on device'))).toBe(true);
    expect(isStorageFullError(new Error('permission denied'))).toBe(false);
    expect(isStorageFullError(null)).toBe(false);
  });
});

describe('the storage warning banner', () => {
  it('renders nothing until storage reports a problem', () => {
    render(<StorageWarningBanner />);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says what happened, and why to export, then dismisses', () => {
    render(<StorageWarningBanner />);
    act(() => reportStorageWarning('write-refused', STORAGE_WARNING_TEXT['write-refused']));

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('device is full');
    expect(alert.textContent).toContain('Export a backup');

    fireEvent.click(screen.getByRole('button', { name: /Dismiss the storage warning/i }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens Recovery & Backups from the warning', () => {
    const onOpenRecoveryBackups = vi.fn();
    render(<StorageWarningBanner onOpenRecoveryBackups={onOpenRecoveryBackups} />);
    act(() => reportStorageWarning('write-refused', STORAGE_WARNING_TEXT['write-refused']));

    fireEvent.click(screen.getByRole('button', { name: 'Rescue Toolbox' }));
    expect(onOpenRecoveryBackups).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('shows the follower saving line quietly as a status, never an alert', () => {
    render(<StorageWarningBanner />);
    act(() => reportStorageWarning('follower', STORAGE_WARNING_TEXT.follower));

    const status = screen.getByRole('status');
    expect(status.textContent).toBe(STORAGE_WARNING_TEXT.follower);
    expect(status.textContent).not.toContain('Close the other tab');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('starts below the 56 px header instead of covering it', () => {
    render(<StorageWarningBanner />);
    act(() => reportStorageWarning('write-refused', STORAGE_WARNING_TEXT['write-refused']));

    const alert = screen.getByRole('alert');
    expect(alert.className).toContain('fixed');
    expect(alert.className).toContain(
      'top-[calc(3.5rem_+_env(safe-area-inset-top,0px))]'
    );
    expect(alert.className).not.toMatch(/\btop-2\b/);
  });
});
