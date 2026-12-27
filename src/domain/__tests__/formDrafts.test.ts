/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour tests for local form draft storage: write, read, list, clear, expiry and sweep.
 */

import { afterEach, describe, expect, it } from 'vitest';
import {
  clearFormDraft,
  defaultStorage,
  listFormDrafts,
  readFormDraft,
  setFormDraftStorageFullHandler,
  sweepExpiredFormDrafts,
  writeFormDraft,
} from '../models/helpers/formDrafts';

class MemoryStorage {
  private data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const NOW = 1_800_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

afterEach(() => {
  setFormDraftStorageFullHandler(null);
});

describe('form drafts', () => {
  it('writes, reads and clears a draft for a key', () => {
    const storage = new MemoryStorage();
    writeFormDraft('animal:new', { name: 'Clover' }, storage, NOW);

    expect(readFormDraft<{ name: string }>('animal:new', storage, NOW + 10)).toEqual({
      name: 'Clover',
    });

    clearFormDraft('animal:new', storage);
    expect(readFormDraft('animal:new', storage, NOW)).toBeNull();
  });

  it('returns null for missing storage, missing key and corrupt JSON, and drops corrupt entries', () => {
    expect(readFormDraft('k', null, NOW)).toBeNull();
    expect(writeFormDraft('k', { a: 1 }, null, NOW)).toBeUndefined();

    const storage = new MemoryStorage();
    expect(readFormDraft('absent', storage, NOW)).toBeNull();

    storage.setItem('pedigree.formDraft.broken', '{not json');
    expect(readFormDraft('broken', storage, NOW)).toBeNull();
    expect(storage.getItem('pedigree.formDraft.broken')).toBeNull();
  });

  it('removes drafts with a bad version or older than the seven-day limit', () => {
    const storage = new MemoryStorage();
    storage.setItem('pedigree.formDraft.old', JSON.stringify({ v: 1, at: NOW, data: 1 }));
    storage.setItem('pedigree.formDraft.badver', JSON.stringify({ v: 2, at: NOW, data: 2 }));
    storage.setItem('pedigree.formDraft.badat', JSON.stringify({ v: 1, at: 'x', data: 3 }));

    expect(readFormDraft('old', storage, NOW + 7 * DAY + 1)).toBeNull();
    expect(readFormDraft('badver', storage, NOW)).toBeNull();
    expect(readFormDraft('badat', storage, NOW)).toBeNull();
    expect(storage.length).toBe(0);
  });

  it('lists only live drafts under the prefix, newest first, dropping expired and corrupt ones', () => {
    const storage = new MemoryStorage();
    storage.setItem('other.key', 'x');
    storage.setItem('pedigree.formDraft.animal:a', JSON.stringify({ v: 1, at: NOW - 1000, data: 'A' }));
    storage.setItem('pedigree.formDraft.animal:b', JSON.stringify({ v: 1, at: NOW, data: 'B' }));
    storage.setItem('pedigree.formDraft.animal:old', JSON.stringify({ v: 1, at: NOW - 8 * DAY, data: 'O' }));
    storage.setItem('pedigree.formDraft.animal:bad', '{oops');

    const listed = listFormDrafts<string>('animal:', storage, NOW);
    expect(listed).toEqual([
      { key: 'animal:b', data: 'B', savedAt: NOW },
      { key: 'animal:a', data: 'A', savedAt: NOW - 1000 },
    ]);
    expect(listFormDrafts('animal:', null, NOW)).toEqual([]);
  });

  it('returns no drafts when the storage cannot be enumerated', () => {
    const broken = {
      getItem: () => null,
      setItem: () => undefined,
      removeItem: () => undefined,
      get length(): number {
        throw new Error('blocked');
      },
      key: () => null,
    };
    expect(listFormDrafts('x', broken, NOW)).toEqual([]);
  });

  it('skips oversized drafts and reports quota failures through the handler', () => {
    const storage = new MemoryStorage();
    const events: Array<unknown | null> = [];
    setFormDraftStorageFullHandler((err) => events.push(err));

    writeFormDraft('huge', 'x'.repeat(70_000), storage, NOW);
    expect(storage.length).toBe(0);

    const quota = new DOMException('full', 'QuotaExceededError');
    storage.setItem = () => {
      throw quota;
    };
    writeFormDraft('quota', { a: 1 }, storage, NOW);
    expect(events).toContain(quota);

    storage.setItem = () => {
      throw new Error('other');
    };
    writeFormDraft('other', { a: 1 }, storage, NOW);
    expect(events.filter((event) => event instanceof Error && event.message === 'other')).toHaveLength(0);
  });

  it('clears the full-storage notice after a successful write', () => {
    const storage = new MemoryStorage();
    const events: Array<unknown | null> = [];
    setFormDraftStorageFullHandler((err) => events.push(err));
    writeFormDraft('ok', { a: 1 }, storage, NOW);
    expect(events).toEqual([null]);
  });

  it('sweeps expired and unreadable drafts and reports the count', () => {
    const storage = new MemoryStorage();
    storage.setItem('pedigree.formDraft.keep', JSON.stringify({ v: 1, at: NOW, data: 1 }));
    storage.setItem('pedigree.formDraft.old', JSON.stringify({ v: 1, at: NOW - 8 * DAY, data: 2 }));
    storage.setItem('pedigree.formDraft.bad', 'not json');
    storage.setItem('pedigree.formDraft.badver', JSON.stringify({ v: 3, at: NOW }));
    storage.setItem('unrelated', 'keep me');

    expect(sweepExpiredFormDrafts(storage, NOW)).toBe(3);
    expect(storage.getItem('pedigree.formDraft.keep')).not.toBeNull();
    expect(storage.getItem('unrelated')).toBe('keep me');
    expect(sweepExpiredFormDrafts(null, NOW)).toBe(0);
  });

  it('handles blocked storage without throwing', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readFormDraft('x', blocked, NOW)).toBeNull();
    expect(() => clearFormDraft('x', blocked)).not.toThrow();
    expect(sweepExpiredFormDrafts({ ...blocked, length: 1, key: () => 'pedigree.formDraft.x' }, NOW)).toBe(0);
    expect(defaultStorage()).toBeNull();
  });
});
