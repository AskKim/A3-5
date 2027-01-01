/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS
 * Checks that the saved position expires after a day, that flush runs when the phone puts the app
 * away, and that nothing here throws when storage refuses to write.
 *
 * PART 2 — FOR DEVELOPERS
 * A plain Map stands in for localStorage, so the test needs no DOM.
 */

import { describe, expect, it, vi } from 'vitest';
import {
  clearSessionPosition,
  readSessionPosition,
  registerSessionPositionFlush,
  SESSION_POSITION_MAX_AGE_MS,
  writeSessionPosition,
} from '../sessionPosition';

function fakeStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

function fakeDocument() {
  const listeners = new Map<string, Array<() => void>>();
  return {
    visibilityState: 'hidden' as DocumentVisibilityState,
    addEventListener: (type: string, listener: () => void) => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    removeEventListener: (type: string, listener: () => void) => {
      listeners.set(type, (listeners.get(type) ?? []).filter((item) => item !== listener));
    },
    fire: (type: string) => {
      for (const listener of listeners.get(type) ?? []) listener();
    },
    count: (type: string) => (listeners.get(type) ?? []).length,
  };
}

describe('session position', () => {
  it('keeps a position for a day and forgets it after that', () => {
    const storage = fakeStorage();
    const now = 1_000_000;
    writeSessionPosition({ route: 'herd', animalId: 'a-1', scrollTop: 420 }, storage, now);

    expect(readSessionPosition(storage, now + SESSION_POSITION_MAX_AGE_MS - 1)).toEqual({
      route: 'herd',
      animalId: 'a-1',
      scrollTop: 420,
      savedAt: now,
    });

    expect(readSessionPosition(storage, now + SESSION_POSITION_MAX_AGE_MS + 1)).toBeNull();
    expect(storage.map.size).toBe(0);
  });

  it('flushes on pagehide and on hidden, then releases both listeners', () => {
    const storage = fakeStorage();
    const doc = fakeDocument();
    const read = vi.fn(() => ({ route: 'herd', scrollTop: 12 }));

    const teardown = registerSessionPositionFlush({
      read,
      storage,
      target: doc as unknown as Pick<
        Document,
        'addEventListener' | 'removeEventListener' | 'visibilityState'
      >,
    });

    doc.fire('pagehide');
    expect(read).toHaveBeenCalledTimes(1);
    expect(readSessionPosition(storage)?.route).toBe('herd');

    clearSessionPosition(storage);
    doc.fire('visibilitychange');
    expect(read).toHaveBeenCalledTimes(2);
    expect(readSessionPosition(storage)?.scrollTop).toBe(12);

    teardown();
    expect(doc.count('pagehide')).toBe(0);
    expect(doc.count('visibilitychange')).toBe(0);
  });

  it('stays quiet when storage refuses to write', () => {
    const storage = fakeStorage();
    storage.setItem = () => {
      throw new Error('quota');
    };

    expect(() =>
      writeSessionPosition({ route: 'herd', scrollTop: 0 }, storage)
    ).not.toThrow();
    expect(readSessionPosition(storage)).toBeNull();
  });
});
