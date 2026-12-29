/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The database store compares two save images byte for byte, reads the write
 * epoch from the SQLite header, and describes which lane holds the records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helpers of `src/storage/databaseStore.ts`: `areDatabaseBytesEqual` (aligned and unaligned views),
 * `readDatabaseImageEpoch`, `describeDatabaseLane`, the write-epoch read and the test lane seam.
 */

import { afterEach, describe, expect, it } from 'vitest';
import {
  areDatabaseBytesEqual,
  describeDatabaseLane,
  getDatabaseLane,
  getDatabaseWriteEpoch,
  readDatabaseImageEpoch,
  resetDatabaseStoreForTests,
  setDatabaseLaneForTests,
} from '../databaseStore';

afterEach(() => {
  resetDatabaseStoreForTests();
});

describe('areDatabaseBytesEqual', () => {
  it('is false for missing inputs or different lengths', () => {
    expect(areDatabaseBytesEqual(null, new Uint8Array(4))).toBe(false);
    expect(areDatabaseBytesEqual(new Uint8Array(4), undefined)).toBe(false);
    expect(areDatabaseBytesEqual(new Uint8Array(4), new Uint8Array(5))).toBe(false);
    expect(areDatabaseBytesEqual(new Uint8Array(0), new Uint8Array(0))).toBe(true);
  });

  it('compares equal aligned buffers word-wise and spots a difference in the tail', () => {
    const left = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const same = new Uint8Array(left);
    expect(areDatabaseBytesEqual(left, same)).toBe(true);

    const tail = new Uint8Array(left);
    tail[8] = 10;
    expect(areDatabaseBytesEqual(left, tail)).toBe(false);
  });

  it('handles views that start on unaligned offsets', () => {
    const backing = new Uint8Array([0, 9, 2, 3, 4, 5, 6, 7, 9, 9]);
    const left = backing.subarray(1, 8);
    const same = new Uint8Array([9, 2, 3, 4, 5, 6, 7]);
    expect(areDatabaseBytesEqual(left, same)).toBe(true);

    const diff = new Uint8Array(same);
    diff[2] = 99;
    expect(areDatabaseBytesEqual(left, diff)).toBe(false);
  });

  it('spots a difference that lands after an unaligned prefix', () => {
    const backing = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
    const left = backing.subarray(1); // length 7, byteOffset 1, so prefix then aligned words
    const same = new Uint8Array([2, 3, 4, 5, 6, 7, 8]);
    expect(areDatabaseBytesEqual(left, same)).toBe(true);

    const wordDiff = new Uint8Array(same);
    wordDiff[3] = 40;
    expect(areDatabaseBytesEqual(left, wordDiff)).toBe(false);
  });
});

describe('readDatabaseImageEpoch', () => {
  it('returns 0 for a missing or short image or one without the SQLite magic', () => {
    expect(readDatabaseImageEpoch(null)).toBe(0);
    expect(readDatabaseImageEpoch(new Uint8Array(4))).toBe(0);
    const short = new Uint8Array(72);
    short[0] = 0x53;
    expect(readDatabaseImageEpoch(short)).toBe(0);
  });

  it('reads the big-endian epoch stamped at bytes 68 to 71', () => {
    const bytes = new Uint8Array(72);
    bytes[0] = 0x53;
    bytes[68] = 0x00;
    bytes[69] = 0x00;
    bytes[70] = 0x01;
    bytes[71] = 0x02;
    expect(readDatabaseImageEpoch(bytes)).toBe(258);
  });

  it('reports a zero epoch as 0', () => {
    const bytes = new Uint8Array(72);
    bytes[0] = 0x53;
    expect(readDatabaseImageEpoch(bytes)).toBe(0);
  });
});

describe('lane description and write epoch', () => {
  it('describes each lane and the not-opened state', () => {
    expect(describeDatabaseLane('opfs')).toBe('Database lane: OPFS /db');
    expect(describeDatabaseLane('indexeddb')).toBe('Database lane: IndexedDB (this browser has no usable OPFS)');
    expect(describeDatabaseLane(null)).toBe('Database lane: not opened yet');
  });

  it('reads the session lane and write epoch through the test seams', () => {
    expect(getDatabaseLane()).toBeNull();
    expect(getDatabaseWriteEpoch()).toBe(0);

    setDatabaseLaneForTests('opfs');
    expect(getDatabaseLane()).toBe('opfs');
    expect(describeDatabaseLane()).toBe('Database lane: OPFS /db');

    resetDatabaseStoreForTests();
    expect(getDatabaseLane()).toBeNull();
    expect(getDatabaseWriteEpoch()).toBe(0);
  });
});
