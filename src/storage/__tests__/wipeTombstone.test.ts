// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When one tab erases everything, every other open tab must stop and start
 * over instead of saving the erased herd back. These tests prove the signal reaches other tabs and
 * that a tab which missed it still cannot save.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Audit #1 finding 6. The tombstone is a scoped localStorage key plus a factory-wipe commit
 * on the scoped cross-tab bus (BroadcastChannel + storage event). A tab records the tombstone id it booted with; a different id means a wipe happened
 * after it booted, so its next save is refused. A tab booted after the wipe records the new id
 * and saves normally — the tombstone never blocks a fresh install.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DB_WRITE_EPOCH_LS_KEY,
  subscribeCrossTabDbCommits,
  TAB_SYNC_CHANNEL_NAME,
} from '../localSyncChannels';
import { releaseOpenBroadcastChannels } from '../storageProbes';
import {
  assertNoFactoryWipeSince,
  readWipeTombstoneId,
  WIPE_TOMBSTONE_STORAGE_KEY,
  writeWipeTombstone,
} from '../localSyncChannels';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('factory wipe tombstone (audit #1 finding 6)', () => {
  it('writes a scoped tombstone other tabs can read, and a fresh tab is not blocked by it', () => {
    expect(readWipeTombstoneId()).toBeNull();
    const id = writeWipeTombstone();
    expect(id).toBeTruthy();
    expect(localStorage.getItem(WIPE_TOMBSTONE_STORAGE_KEY)).toContain(id);
    expect(readWipeTombstoneId()).toBe(id);
    // Tab that booted before the wipe (saw no tombstone) may not save over it.
    expect(() => assertNoFactoryWipeSince(null)).toThrow(/erased in another tab/i);
    // Tab that booted after the wipe recorded this id and saves normally.
    expect(() => assertNoFactoryWipeSince(id)).not.toThrow();
    // A second wipe blocks even that tab.
    const second = writeWipeTombstone();
    expect(second).not.toBe(id);
    expect(() => assertNoFactoryWipeSince(id)).toThrow(/erased in another tab/i);
  });

  it('broadcasts a factory-wipe commit other tabs hear, and not the wiping tab itself', () => {
    const posted: Array<{ channel: string; data: unknown }> = [];
    const listeners = new Map<string, Set<(event: { data: unknown }) => void>>();
    class FakeBroadcastChannel {
      constructor(private readonly name: string) {}
      postMessage(data: unknown) {
        posted.push({ channel: this.name, data });
        for (const listener of listeners.get(this.name) ?? []) listener({ data });
      }
      addEventListener(_type: string, listener: (event: { data: unknown }) => void) {
        if (!listeners.has(this.name)) listeners.set(this.name, new Set());
        listeners.get(this.name)?.add(listener);
      }
      removeEventListener(_type: string, listener: (event: { data: unknown }) => void) {
        listeners.get(this.name)?.delete(listener);
      }
      close() {}
    }
    releaseOpenBroadcastChannels();
    vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
    try {
      const onCommit = vi.fn();
      const unsubscribe = subscribeCrossTabDbCommits(onCommit);
      writeWipeTombstone();
      // Same tab wrote it: the bus self-filter must not reload it mid-wipe.
      expect(onCommit).not.toHaveBeenCalled();
      expect(posted).toHaveLength(1);
      expect(posted[0].channel).toBe(TAB_SYNC_CHANNEL_NAME);
      expect(posted[0].data).toMatchObject({ reason: 'factory-wipe' });

      // Another tab's wipe arrives on the same scoped channel.
      const otherTab = new FakeBroadcastChannel(TAB_SYNC_CHANNEL_NAME);
      otherTab.postMessage({
        epoch: Date.now() + 1000,
        writerTabId: 'other-tab',
        committedAtIso: '',
        reason: 'factory-wipe',
      });
      expect(onCommit).toHaveBeenCalledWith(
        expect.objectContaining({ reason: 'factory-wipe', writerTabId: 'other-tab' })
      );
      unsubscribe();
    } finally {
      releaseOpenBroadcastChannels();
    }
  });

  it('falls back to the storage event when BroadcastChannel is unavailable', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const onCommit = vi.fn();
    const unsubscribe = subscribeCrossTabDbCommits(onCommit);
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: DB_WRITE_EPOCH_LS_KEY,
        newValue: JSON.stringify({
          epoch: Date.now() + 1000,
          writerTabId: 'other-tab',
          committedAtIso: '',
          reason: 'factory-wipe',
        }),
      })
    );
    expect(onCommit).toHaveBeenCalledWith(expect.objectContaining({ reason: 'factory-wipe' }));
    unsubscribe();
  });

  it('a refused save also asks the tab to reload to first-run', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { replace: reload, reload: vi.fn() });
    writeWipeTombstone();
    expect(() => assertNoFactoryWipeSince(null)).toThrow(/erased in another tab/i);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
