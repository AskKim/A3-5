// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Developer Safe Mode panel: enabling stores the override and reason, disabling asks once,
 * Escape cancels the confirmation, and blocked storage/history never break the toggle.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReadOnlySafeModePanel } from '../ReadOnlySafeModePanel';
import {
  clearSandboxModuleOverrides,
  isModulePanelOn,
  resetSandboxModuleOverridesCache,
} from '../../../app/moduleHiderIds';

const REASON_KEY = 'pedigree.readOnlySafeMode.reason.v1';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/development');
});

describe('ReadOnlySafeModePanel', () => {
  it('uses the safe server snapshot when server rendered', () => {
    expect(renderToString(<ReadOnlySafeModePanel />)).toContain('Safe Mode off');
  });

  it('turns safe mode on, confirms before turning it off, and clears the query flag', () => {
    window.history.replaceState(null, '', '/development?safe=1&tab=dev');
    render(<ReadOnlySafeModePanel />);
    expect(screen.getByText('Safe Mode off')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Turn on Safe Mode' }));
    expect(screen.getByText('Safe Mode on')).toBeTruthy();
    expect(isModulePanelOn('read-only-safe-mode')).toBe(true);
    expect(window.localStorage.getItem(REASON_KEY)).toBe('developer-page');

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    expect(screen.getByText('Turn off safe mode?')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();
    expect(screen.getByText('Safe Mode on')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.keyDown(document, { key: 'a' });
    expect(screen.getByText('Turn off safe mode?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, allow saves' }));

    expect(screen.getByText('Safe Mode off')).toBeTruthy();
    expect(isModulePanelOn('read-only-safe-mode')).toBe(false);
    expect(window.localStorage.getItem(REASON_KEY)).toBeNull();
    expect(window.location.search).toBe('?tab=dev');
  });

  it('closes the confirmation with Cancel and ignores blocked storage and history', () => {
    render(<ReadOnlySafeModePanel />);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Turn on Safe Mode' }));
    expect(screen.getByText('Safe Mode on')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Turn off safe mode?')).toBeNull();

    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, allow saves' }));
    expect(screen.getByText('Safe Mode off')).toBeTruthy();
  });

  it('keeps the harmless query when history replacement is blocked', () => {
    window.history.replaceState(null, '', '/development?safe=1');
    render(<ReadOnlySafeModePanel />);
    fireEvent.click(screen.getByRole('button', { name: 'Turn on Safe Mode' }));
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {
      throw new Error('blocked');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Exit Safe Mode' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, allow saves' }));

    expect(screen.getByText('Safe Mode off')).toBeTruthy();
    expect(window.location.search).toBe('?safe=1');
  });
});
