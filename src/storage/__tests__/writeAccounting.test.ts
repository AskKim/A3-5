/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The byte counter behind "bytes written by this run". A negative or broken
 * number never counts, and a reset starts a clean total for the next run.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `@storage/writeAccounting`: a memory-only counter fed by the adapter's one persistence seam.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  readDatabaseBytesWritten,
  recordDatabaseBytesWritten,
  resetDatabaseBytesWritten,
} from '../writeAccounting';

beforeEach(() => {
  resetDatabaseBytesWritten();
});

describe('database write accounting', () => {
  it('adds the bytes it is given and starts again on a reset', () => {
    expect(readDatabaseBytesWritten()).toBe(0);
    recordDatabaseBytesWritten(500);
    recordDatabaseBytesWritten(1500);
    expect(readDatabaseBytesWritten()).toBe(2000);
    resetDatabaseBytesWritten();
    expect(readDatabaseBytesWritten()).toBe(0);
  });

  it('ignores zero, negative and broken figures', () => {
    recordDatabaseBytesWritten(0);
    recordDatabaseBytesWritten(-10);
    recordDatabaseBytesWritten(Number.NaN);
    recordDatabaseBytesWritten(Number.POSITIVE_INFINITY);
    expect(readDatabaseBytesWritten()).toBe(0);
  });
});
