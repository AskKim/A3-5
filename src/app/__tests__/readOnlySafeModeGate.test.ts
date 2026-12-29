// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * App-layer write gate coverage: writes abort while safe mode is active, reads stay available,
 * and the Developer toggle / recovery sync activates the hidden module without a rebuild.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSafeMode, isSafeModeActive } from '../../domain/readOnlySafeMode';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
} from '../moduleHiderIds';
import {
  enableReadOnlySafeMode,
  exitReadOnlySafeMode,
  isReadOnlySafeModeError,
  isReadOnlySafeModeModuleOn,
} from '../readOnlySafeModeGate';
import { withReadOnlySafeModeGuard } from '../pedigreeAppWiring';
import type { StorageAdapter } from '../../storage/storageAdapter';

function makeAdapter() {
  const saveAnimal = vi.fn(async () => undefined);
  const loadSnapshot = vi.fn(async () => null);
  const adapter = {
    engineName: 'test',
    initialize: vi.fn(),
    loadSnapshot,
    replaceSnapshot: vi.fn(async () => undefined),
    saveSettings: vi.fn(async () => undefined),
    saveAnimal,
  } as unknown as StorageAdapter;
  return { adapter, saveAnimal, loadSnapshot };
}

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  clearSafeMode();
});

afterEach(() => {
  clearSafeMode();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
});

describe('withReadOnlySafeModeGuard', () => {
  it('rejects writes with ReadOnlySafeModeError while safe mode is active', async () => {
    enableReadOnlySafeMode('test');
    const { adapter, saveAnimal, loadSnapshot } = makeAdapter();
    const guarded = withReadOnlySafeModeGuard(adapter);

    const message =
      'Read-Only Safe Mode is on — export your data first before making changes.';
    await expect(guarded.saveAnimal({} as never)).rejects.toMatchObject({
      message,
      keeperMessage: true,
    });
    await expect(guarded.saveSettings({} as never)).rejects.toMatchObject({ message });
    await expect(guarded.replaceSnapshot({} as never)).rejects.toMatchObject({ message });
    expect(saveAnimal).not.toHaveBeenCalled();
    try {
      await guarded.saveAnimal({} as never);
    } catch (err) {
      expect(isReadOnlySafeModeError(err)).toBe(true);
    }

    // Reads and exports stay fully available.
    await guarded.loadSnapshot();
    expect(loadSnapshot).toHaveBeenCalledTimes(1);
    expect(guarded.engineName).toBe('test');
  });

  it('passes writes through once safe mode is exited', async () => {
    const { adapter, saveAnimal } = makeAdapter();
    const guarded = withReadOnlySafeModeGuard(adapter);
    enableReadOnlySafeMode('test');
    exitReadOnlySafeMode();

    expect(isSafeModeActive()).toBe(false);
    await guarded.saveAnimal({} as never);
    expect(saveAnimal).toHaveBeenCalledTimes(1);
  });
});

describe('module activation', () => {
  it('ships hidden by default and turns on through the explicit toggle', () => {
    expect(isReadOnlySafeModeModuleOn()).toBe(false);
    enableReadOnlySafeMode('developer-page');
    expect(isSafeModeActive()).toBe(true);
    expect(isReadOnlySafeModeModuleOn()).toBe(true);
    exitReadOnlySafeMode();
    expect(isSafeModeActive()).toBe(false);
    expect(isReadOnlySafeModeModuleOn()).toBe(false);
  });
});
