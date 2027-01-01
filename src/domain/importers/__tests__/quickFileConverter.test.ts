/**
 * PART 1 — FOR HUMANS
 * Checks that the quick converter builds a herd table in memory and leaves the saved herd alone.
 *
 * PART 2 — FOR DEVELOPERS
 * The snapshot is deep-compared before and after, so a write anywhere in the parse fails here.
 */

import { describe, expect, it } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../sampleData/buildFullPredefinedSampleSnapshot';
import { convertFilesToHerdCsv } from '../quickFileConverter';

function csvBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

const OUTSIDE_CSV = [
  'Name,Tattoo,Species,Sex,Date of Birth,Sire,Dam',
  'Willow,D14,Rabbit,DOE,2025-02-11,Chief,Clover',
  'Ash,D15,Rabbit,BUCK,2025-02-11,Chief,Clover',
].join('\n');

describe('quick file converter', () => {
  it('builds a herd table in memory and leaves the snapshot untouched', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const before = JSON.stringify(snapshot);

    const result = convertFilesToHerdCsv(
      [{ fileName: 'other program.csv', bytes: csvBytes(OUTSIDE_CSV) }],
      snapshot
    );

    expect(result.animalCount).toBeGreaterThan(0);
    expect(result.csvText).toContain('Willow');
    expect(result.fileName.endsWith('.csv')).toBe(true);
    expect(JSON.stringify(snapshot)).toBe(before);
  });

  it('explains an empty add instead of throwing', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();

    const result = convertFilesToHerdCsv([], snapshot);

    expect(result.animalCount).toBe(0);
    expect(result.csvText).toBe('');
    expect(result.notes[0]).toMatch(/Add a file first/);
  });

  it('keeps the snapshot untouched when the file cannot be read', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const before = JSON.stringify(snapshot);

    const result = convertFilesToHerdCsv(
      [{ fileName: 'notes.csv', bytes: csvBytes('this is not a table') }],
      snapshot,
      'evans'
    );

    expect(result.csvText).toBe('');
    expect(result.notes.join(' ')).toMatch(/nothing was saved/i);
    expect(JSON.stringify(snapshot)).toBe(before);
  });
});
