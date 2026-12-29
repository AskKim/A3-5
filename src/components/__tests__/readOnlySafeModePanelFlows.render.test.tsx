// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Developer page Read-Only Safe Mode switch: turning it on, confirming the exit, cancelling,
 * Escape, the ?safe=1 recovery link cleanup, and blocked storage.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReadOnlySafeModePanel } from '../development/ReadOnlySafeModePanel';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('ReadOnlySafeModePanel', () => {
  it('turns safe mode on and records the developer-page reason', () => {
    render(<ReadOnlySafeModePanel />);
    expect(screen.getByText('Safe Mode off')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Turn on Safe Mode' }));
    expect(screen.getByText('Safe Mode on')).toBeTruthy();
    expect(window.localStorage.getItem('pedigree.readOnlySafeMode.reason.v1')).toBe(
      'developer-page'
    );
  });

  it('asks once before exiting, cancels with Cancel and Escape, then exits and clears the safe link', () => {
    setSandboxModuleOverride('read-only-safe-mode', 'active');
    resetSandboxModuleOverridesCache();
    window.localStorage.setItem('pedigree.readOnlySafeMode.reason.v1', 'developer-page');
    window.history.replaceState(null, '', '/?safe=1#top');
    render(<ReadOnlySafeModePanel />);

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    expect(screen.getByText('Turn off safe mode?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByText('Turn off safe mode?')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, allow saves' }));
    expect(screen.getByText('Safe Mode off')).toBeTruthy();
    expect(window.localStorage.getItem('pedigree.readOnlySafeMode.reason.v1')).toBeNull();
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#top');
  });

  it('still exits when storage refuses to clear the reason', () => {
    setSandboxModuleOverride('read-only-safe-mode', 'active');
    resetSandboxModuleOverridesCache();
    window.localStorage.setItem('pedigree.readOnlySafeMode.reason.v1', 'developer-page');
    window.history.replaceState(null, '', '/?safe=1');
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    try {
      render(<ReadOnlySafeModePanel />);
      fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
      fireEvent.click(screen.getByRole('button', { name: 'Yes, allow saves' }));
      expect(screen.getByText('Safe Mode off')).toBeTruthy();
      expect(window.location.search).toBe('');
    } finally {
      removeItem.mockRestore();
    }
  });
});
