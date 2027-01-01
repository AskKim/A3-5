// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T2-07d: Simple 3-Screen Mode hides advanced screens without touching records, preserves dev
 * sandbox overrides, and gives one clear tap back to Full Mode from Settings and Home.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  isAppRouteEnabled,
  isModulePanelOn,
  isSimpleModeEnabled,
  setSimpleModeEnabled,
  SIMPLE_MODE_HIDDEN_MODULE_IDS,
  SIMPLE_MODE_STORAGE_KEY,
} from '../../app/ModuleHider';
import {
  clearSandboxModuleOverrides,
  getSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  SANDBOX_MODULE_OVERRIDES_STORAGE_KEY,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { SimpleModeCard } from '../SimpleModeCard';

const WORKSPACE_KEY = 'pedigree.workspace.v1';
const WORKSPACE_RECORD = JSON.stringify({
  animals: [{ id: 'a-1', name: 'Clover' }],
  breeding: [{ id: 'b-1' }],
  tasks: [{ id: 't-1' }],
});

function localStorageEntries(): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key !== null) out[key] = localStorage.getItem(key) ?? '';
  }
  return out;
}

describe('Simple 3-Screen Mode', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSandboxModuleOverridesCache();
  });

  afterEach(() => {
    cleanup();
    setSimpleModeEnabled(false);
    clearSandboxModuleOverrides();
    localStorage.clear();
    resetSandboxModuleOverridesCache();
  });

  it('hides every advanced screen while on, keeps Home + Herd + Settings + backup, and restores Full Mode with every record unchanged', () => {
    localStorage.setItem(WORKSPACE_KEY, WORKSPACE_RECORD);
    const before = localStorageEntries();

    // Full Mode baseline.
    expect(isAppRouteEnabled('home')).toBe(true);
    expect(isAppRouteEnabled('herd')).toBe(true);
    expect(isAppRouteEnabled('settings')).toBe(true);
    expect(isAppRouteEnabled('importExport')).toBe(true);
    expect(isAppRouteEnabled('dashboard')).toBe(true);
    expect(isAppRouteEnabled('breeding')).toBe(true);
    expect(isModulePanelOn('dashboard')).toBe(true);

    setSimpleModeEnabled(true);
    expect(isSimpleModeEnabled()).toBe(true);
    expect(JSON.parse(localStorage.getItem(SIMPLE_MODE_STORAGE_KEY) ?? '{}').enabled).toBe(true);

    // Three keeper screens stay open, plus backup/restore plumbing.
    expect(isAppRouteEnabled('home')).toBe(true);
    expect(isAppRouteEnabled('herd')).toBe(true);
    expect(isAppRouteEnabled('settings')).toBe(true);
    expect(isAppRouteEnabled('importExport')).toBe(true);
    expect(isModulePanelOn('herd')).toBe(true);

    // Advanced screens and panels are hidden.
    for (const hiddenId of SIMPLE_MODE_HIDDEN_MODULE_IDS) {
      expect(isAppRouteEnabled(hiddenId)).toBe(false);
    }
    expect(isAppRouteEnabled('dashboard')).toBe(false);
    expect(isAppRouteEnabled('bench')).toBe(false);
    expect(isAppRouteEnabled('breeding')).toBe(false);
    expect(isAppRouteEnabled('pedigree')).toBe(false);
    expect(isAppRouteEnabled('memo')).toBe(false);
    expect(isAppRouteEnabled('tasks')).toBe(false);
    expect(isModulePanelOn('dashboard')).toBe(false);

    // Only the preset key was added; the workspace record is identical.
    expect(localStorage.getItem(WORKSPACE_KEY)).toBe(WORKSPACE_RECORD);

    setSimpleModeEnabled(false);
    expect(isSimpleModeEnabled()).toBe(false);
    expect(localStorage.getItem(SIMPLE_MODE_STORAGE_KEY)).toBeNull();
    expect(isAppRouteEnabled('dashboard')).toBe(true);
    expect(isAppRouteEnabled('breeding')).toBe(true);
    expect(isModulePanelOn('dashboard')).toBe(true);
    expect(localStorage.getItem(WORKSPACE_KEY)).toBe(WORKSPACE_RECORD);
    expect(localStorageEntries()).toEqual(before);
  });

  it('does not overwrite dev sandbox overrides and restores them when Simple Mode turns off', () => {
    setSandboxModuleOverride('shows', 'active');
    expect(isAppRouteEnabled('shows')).toBe(true);
    const sandboxBefore = localStorage.getItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY);

    setSimpleModeEnabled(true);
    expect(isAppRouteEnabled('shows')).toBe(false);
    expect(getSandboxModuleOverrides()).toEqual({ shows: 'active' });
    expect(localStorage.getItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY)).toBe(sandboxBefore);

    setSimpleModeEnabled(false);
    expect(isAppRouteEnabled('shows')).toBe(true);
    expect(getSandboxModuleOverrides()).toEqual({ shows: 'active' });
  });

  it('toggles from Settings and provides one tap back to Full Mode on Settings and Home', () => {
    localStorage.setItem(WORKSPACE_KEY, WORKSPACE_RECORD);
    render(
      <>
        <SimpleModeCard variant="settings" />
        <SimpleModeCard variant="home" />
      </>
    );

    const toggle = screen.getByRole('switch', { name: 'Simple 3-Screen Mode' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByText('Simple 3-Screen Mode is on')).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(isAppRouteEnabled('dashboard')).toBe(false);
    expect(isAppRouteEnabled('herd')).toBe(true);
    expect(localStorage.getItem(WORKSPACE_KEY)).toBe(WORKSPACE_RECORD);

    const settingsSection = toggle.closest('section');
    expect(settingsSection).not.toBeNull();
    expect(
      within(settingsSection as HTMLElement).getByRole('button', { name: 'Switch to Full Mode' })
    ).toBeTruthy();

    const homeBanner = screen.getByText('Simple 3-Screen Mode is on').closest('section');
    expect(homeBanner).not.toBeNull();
    fireEvent.click(within(homeBanner as HTMLElement).getByRole('button', { name: 'Switch to Full Mode' }));

    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByText('Simple 3-Screen Mode is on')).toBeNull();
    expect(isAppRouteEnabled('dashboard')).toBe(true);
    expect(localStorage.getItem(SIMPLE_MODE_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(WORKSPACE_KEY)).toBe(WORKSPACE_RECORD);
  });
});
