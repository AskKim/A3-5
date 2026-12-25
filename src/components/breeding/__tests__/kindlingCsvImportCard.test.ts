/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The import's sentence is a promise: it must never say nothing, and never say success when
 * nothing was written.
 */

import { describe, expect, it } from 'vitest';
import { describeKindlingImport } from '../KindlingCsvImportCard';

const none = [] as { line: number; reason: string }[];

describe('describeKindlingImport', () => {
  it('counts the rows that came in', () => {
    expect(describeKindlingImport({ imported: 2, existing: 0, skipped: none })).toBe(
      'Imported 2 rows.'
    );
    expect(describeKindlingImport({ imported: 1, existing: 0, skipped: none })).toBe(
      'Imported 1 row.'
    );
  });

  it('says so when the same rows are already here, instead of looking like a fresh import', () => {
    expect(describeKindlingImport({ imported: 0, existing: 2, skipped: none })).toBe(
      'No new rows - these 2 are already here.'
    );
  });

  it('warns when imported litters have a sample parent', () => {
    expect(
      describeKindlingImport({ imported: 2, existing: 0, skipped: none, sampleParentRecords: 1 })
    ).toMatch(/sample parent.*offspring will be sample data too/i);
  });

  it('never returns an empty sentence, even when a file only had refused rows', () => {
    expect(
      describeKindlingImport({ imported: 0, existing: 0, skipped: [{ line: 2, reason: 'x' }] })
    ).toBe('No rows imported. 1 row skipped. Check the listed rows, then try again.');
    expect(describeKindlingImport({ imported: 0, existing: 0, skipped: none })).toBe(
      'No rows in that file. Pick a file with birth records.'
    );
  });
});
