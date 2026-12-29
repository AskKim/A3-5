// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the remaining Read-Only Safe Mode gate paths: which storage
 * methods count as writes, the error type and recogniser, and the recovery-link module sync.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Complements `readOnlySafeModeGate.test.ts` by covering `isStorageWriteMethod`,
 * `ReadOnlySafeModeError`, `isReadOnlySafeModeError` and `syncReadOnlySafeModeModule`.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearSafeMode, getSafeModeReason, isSafeModeActive } from '../../domain/readOnlySafeMode';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
} from '../moduleHiderIds';
import {
  READ_ONLY_SAFE_MODE_MESSAGE,
  ReadOnlySafeModeError,
  enableReadOnlySafeMode,
  isReadOnlySafeModeError,
  isReadOnlySafeModeModuleOn,
  isStorageWriteMethod,
  syncReadOnlySafeModeModule,
} from '../readOnlySafeModeGate';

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

describe('Read-Only Safe Mode write methods and error', () => {
  it('names every write-shaped storage method and no read method', () => {
    expect(isStorageWriteMethod('saveAnimal')).toBe(true);
    expect(isStorageWriteMethod('saveSettingsBatch')).toBe(true);
    expect(isStorageWriteMethod('deleteAnimalPhoto')).toBe(true);
    expect(isStorageWriteMethod('deleteSpeciesProfile')).toBe(true);
    expect(isStorageWriteMethod('replaceSnapshot')).toBe(true);
    expect(isStorageWriteMethod('replaceWorkspace')).toBe(true);
    expect(isStorageWriteMethod('importRawSqliteBytes')).toBe(true);
    expect(isStorageWriteMethod('rebuildCleanDatabase')).toBe(true);

    expect(isStorageWriteMethod('loadSnapshot')).toBe(false);
    expect(isStorageWriteMethod('listAnimals')).toBe(false);
    expect(isStorageWriteMethod('exportBackup')).toBe(false);
    expect(isStorageWriteMethod('engineName')).toBe(false);
  });

  it('builds the keeper error and recognises its two marker shapes only', () => {
    const err = new ReadOnlySafeModeError();
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('ReadOnlySafeModeError');
    expect(err.message).toBe(READ_ONLY_SAFE_MODE_MESSAGE);
    expect(isReadOnlySafeModeError(err)).toBe(true);

    expect(isReadOnlySafeModeError({ keeperMessage: true })).toBe(true);
    expect(isReadOnlySafeModeError(new Error(READ_ONLY_SAFE_MODE_MESSAGE))).toBe(false);
    expect(isReadOnlySafeModeError({ keeperMessage: false })).toBe(false);
    expect(isReadOnlySafeModeError({})).toBe(false);
    expect(isReadOnlySafeModeError(null)).toBe(false);
    expect(isReadOnlySafeModeError('Read-Only Safe Mode is on')).toBe(false);
  });
});

describe('syncReadOnlySafeModeModule', () => {
  it('persists a ?safe=1 recovery link as recovery-link and activates the hidden module', () => {
    window.history.replaceState({}, '', '/?safe=1');

    expect(getSafeModeReason()).toBe('url');
    expect(isSafeModeActive()).toBe(true);
    expect(isReadOnlySafeModeModuleOn()).toBe(false);

    syncReadOnlySafeModeModule();

    expect(getSafeModeReason()).toBe('recovery-link');
    expect(isReadOnlySafeModeModuleOn()).toBe(true);
    expect(window.localStorage.getItem('pedigree.readOnlySafeMode.reason.v1')).toBe('recovery-link');
  });

  it('leaves an already active explicit mode and module override alone', () => {
    enableReadOnlySafeMode('keeper');
    expect(getSafeModeReason()).toBe('keeper');
    expect(isReadOnlySafeModeModuleOn()).toBe(true);

    syncReadOnlySafeModeModule();

    expect(getSafeModeReason()).toBe('keeper');
    expect(isReadOnlySafeModeModuleOn()).toBe(true);
  });

  it('does not activate the module when safe mode is off', () => {
    syncReadOnlySafeModeModule();

    expect(isSafeModeActive()).toBe(false);
    expect(isReadOnlySafeModeModuleOn()).toBe(false);
  });
});
