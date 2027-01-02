/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Light module mocks for the collection actions hook suite. Each keeps the small contract
 * the hook and its backup-import doors need, without loading the off-thread archive worker,
 * backup parsers, OPFS stack, crash-log store, PWA/storage protection stack or local sync IDB.
 */
import { vi } from 'vitest';

export function s() {
  return { parseWorkspaceBackupJsonWithStamp: vi.fn() };
}

export function o() {
  return { parseBackupArchiveOffThread: vi.fn() };
}

export function a() {
  return { mergePhotosOnlyIntoSnapshot: vi.fn() };
}

export function i() {
  return { installImportedSnapshot: vi.fn() };
}

export function op() {
  return {
    isOpfsSupported: () => false,
    saveOpfsColdBundle: async () => true,
  };
}

class LightBoundedPhotoDataCache {
  private readonly values = new Map<string, string>();
  constructor(_maxEntries: number, _maxBytes: number) {}
  get size() {
    return this.values.size;
  }
  get(key: string) {
    return this.values.get(key);
  }
  has(key: string) {
    return this.values.has(key);
  }
  set(key: string, value: string) {
    this.values.set(key, value);
  }
  delete(key: string) {
    return this.values.delete(key);
  }
  clear() {
    this.values.clear();
  }
}

export function ph() {
  return { BoundedPhotoDataCache: LightBoundedPhotoDataCache };
}

export function dc() {
  return { detectCurrentDeviceCapability: () => ({ tier: 3 }) };
}

export function cl() {
  return {
    logDiagnosticEvent: vi.fn(),
    emitAsyncErrorToast: vi.fn(),
    isMemoryLikeError: (error: unknown) =>
      error instanceof Error && /memory|quota|allocation/i.test(error.message),
  };
}

export function sp() {
  return {
    clearStorageFullKnown: () => undefined,
    getAdjustedNowIsoUtc: () => new Date().toISOString(),
    getEffectiveOnlineStatus: () => true,
    isQuotaExceededError: (error: unknown) =>
      Boolean(error && typeof error === 'object' && (error as { name?: string }).name === 'QuotaExceededError'),
    reportStorageWriteFailure: () => undefined,
  };
}

export function ls() {
  let counter = 0;
  return {
    allocateNextLogicalCounter: () => ++counter,
    utf8ByteLength: (text: string) => new TextEncoder().encode(text).length,
    withCrossTabLock: async <T,>(_name: string, task: () => Promise<T>): Promise<T> => task(),
  };
}

export function mh() {
  return { isAppRouteEnabled: () => true };
}

export function fb() {
  return {};
}

export function bs() {
  return {};
}
