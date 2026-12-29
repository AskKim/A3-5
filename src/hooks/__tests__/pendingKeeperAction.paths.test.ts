// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers tab-liveness refusal, per-tab marks written beside another tab's live
 * mark, blocked storage reads, and an unreadable fingerprint during boot notice recovery.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite for `src/hooks/workspaceStore/pendingKeeperAction.ts` beside
 * `interruptedActionNotice.test.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeBackupContentFingerprint } from '../../domain/backupStatus';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { INTERRUPTED_ACTION_NOTICES } from '../../domain/interruptedActionNotice';
import { scopeStorageKey } from '../../storage/storageNamespace';
import { getSafeLocalStorage } from '../../storage/storageProbes';

vi.mock('../../storage/storageProbes', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProbes')>();
  return {
    ...actual,
    getSafeLocalStorage: vi.fn((...args: Parameters<typeof actual.getSafeLocalStorage>) =>
      actual.getSafeLocalStorage(...args)
    ),
  };
});

import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  beginPendingKeeperAction,
  clearPendingKeeperAction,
  readInterruptedActionNotice,
} from '../workspaceStore/pendingKeeperAction';

const KEY = PENDING_KEEPER_ACTION_STORAGE_KEY;
let currentStore: Map<string, string>;

function installLocalStorage() {
  const store = new Map<string, string>();
  const storage = {
    length: 0,
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
  vi.stubGlobal('localStorage', storage);
  return { store, storage };
}

beforeEach(() => {
  currentStore = installLocalStorage().store;
  sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.mocked(getSafeLocalStorage).mockClear();
  sessionStorage.clear();
});

describe('pendingKeeperAction guard paths', () => {
  it('keeps working when claiming the tab liveness lock is refused asynchronously', async () => {
    sessionStorage.clear();
    const request = vi.fn(() => Promise.reject(new Error('lock refused')));
    vi.stubGlobal('navigator', { locks: { request } });
    const snapshot = makeEmptySnapshot();

    expect(() => beginPendingKeeperAction('save', snapshot)).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();

    beginPendingKeeperAction('save', snapshot);
    expect(request).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(KEY)).toBeTruthy();
  });

  it('keeps working when the Web Locks request throws synchronously', () => {
    sessionStorage.clear();
    const request = vi.fn(() => {
      throw new Error('restricted locks');
    });
    vi.stubGlobal('navigator', { locks: { request } });
    const snapshot = makeEmptySnapshot();

    expect(() => beginPendingKeeperAction('save', snapshot)).not.toThrow();
    expect(request).toHaveBeenCalled();
  });

  it('treats a refused lock probe as unknown writer liveness', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    localStorage.setItem(
      KEY,
      JSON.stringify({
        v: 1,
        action: 'save',
        startedAtIso: new Date().toISOString(),
        beforeFingerprint: computeBackupContentFingerprint(snapshot),
        tabId: 'other-tab',
      })
    );
    const request = vi.fn(() => Promise.reject(new Error('probe refused')));
    vi.stubGlobal('navigator', { locks: { request } });

    await expect(readInterruptedActionNotice(snapshot)).resolves.toBeNull();
    expect(request).toHaveBeenCalled();
    expect(localStorage.getItem(KEY)).not.toBeNull();
  });

  it('writes a per-tab mark when another live tab already holds the shared mark', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    const otherMark = JSON.stringify({
      v: 1,
      action: 'import',
      startedAtIso: new Date().toISOString(),
      beforeFingerprint: computeBackupContentFingerprint(snapshot),
      tabId: 'other-live-tab',
    });
    localStorage.setItem(KEY, otherMark);

    beginPendingKeeperAction('save', snapshot);

    const ownKeys = [...currentStore]
      .filter(([storageKey]) => storageKey.startsWith(`${KEY}.`));
    expect(ownKeys).toHaveLength(1);
    expect(JSON.parse(ownKeys[0][1])).toMatchObject({ v: 1, action: 'save' });
    expect(localStorage.getItem(KEY)).toBe(otherMark);

    await expect(readInterruptedActionNotice(snapshot)).resolves.toBe(
      INTERRUPTED_ACTION_NOTICES.save
    );
    expect(localStorage.getItem(KEY)).toBe(otherMark);
    expect(JSON.parse(localStorage.getItem(ownKeys[0][0]) ?? 'null')).toMatchObject({
      v: 1,
      action: 'save',
    });
  });

  it('returns quietly when the storage probe itself throws', async () => {
    vi.mocked(getSafeLocalStorage).mockImplementationOnce(() => {
      throw new Error('blocked probe');
    });
    expect(() => beginPendingKeeperAction('save', makeEmptySnapshot())).not.toThrow();

    vi.mocked(getSafeLocalStorage).mockImplementationOnce(() => {
      throw new Error('blocked probe');
    });
    await expect(readInterruptedActionNotice(makeEmptySnapshot())).resolves.toBeNull();

    vi.mocked(getSafeLocalStorage).mockImplementationOnce(() => {
      throw new Error('blocked probe');
    });
    expect(() => clearPendingKeeperAction()).not.toThrow();
  });

  it('returns null when reading the mark throws after the storage probe succeeds', async () => {
    const throwingStorage: Storage = {
      length: 0,
      clear: () => {},
      getItem: () => {
        throw new Error('unreadable');
      },
      key: () => null,
      removeItem: () => {},
      setItem: () => {},
    };
    vi.mocked(getSafeLocalStorage).mockReturnValueOnce(throwingStorage);

    await expect(readInterruptedActionNotice(makeEmptySnapshot())).resolves.toBeNull();
  });

  it('returns null and removes the mark when fingerprinting the snapshot throws', async () => {
    const snapshot = makeEmptySnapshot();
    beginPendingKeeperAction('save', snapshot);
    const broken = makeEmptySnapshot();
    Object.defineProperty(broken, 'animals', {
      configurable: true,
      get() {
        throw new Error('unreadable snapshot');
      },
    });

    await expect(readInterruptedActionNotice(broken)).resolves.toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
