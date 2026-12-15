/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: After a spreadsheet import the keeper reads one sentence. These tests hold
 * the numbers in it to what the write really added: the animals, the parent links and the weights
 * that landed, and a zero for a second import of the same file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `countPlatformImportGained`, `countPlatformImportAddedRecords` and
 * `describePlatformImportComplete` in `src/domain/syncAndExports.ts`.
 *
 * The functions moved there from `src/hooks/workspaceStore/useBackupFileTransfers.ts` so the
 * counting costs the entry chunk nothing (the import already loads that chunk before it words its
 * receipt). The behaviour is unchanged, and these tests are the proof: the same numbers the F10-7
 * store tests read from a real import are pinned here at the unit level.
 */
import { describe, expect, it } from 'vitest';
import type { BreedingRecord, CareLog } from '../models';
import {
  countPlatformImportAddedRecords,
  countPlatformImportGained,
  describePlatformImportComplete,
} from '../syncAndExports';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

const TS = '2026-01-15T12:00:00.000Z';

function makeBreeding(id: string): BreedingRecord {
  return {
    id,
    species: 'Rabbit',
    sireId: 'a-2',
    damId: 'a-3',
    sireName: 'Animal a-2',
    damName: 'Animal a-3',
    bredDateIso: '2026-02-01',
    expectedDueDateIso: '2026-03-04',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function makeCareLog(id: string): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId: 'a-1',
    dateIso: '2026-02-02',
    type: 'Weight Check',
    title: 'Weight check',
    weightGrams: 4000,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

/** Five rabbits the way the walk's spreadsheet brought them: every row weighs something. */
function makeImportedHerd() {
  return [
    makeAnimal('a-1', { weightGrams: 3742, sireId: 'a-2', damId: 'a-3' }),
    makeAnimal('a-2', { weightGrams: 4111 }),
    makeAnimal('a-3', { weightGrams: 2325 }),
    makeAnimal('a-4', { weightGrams: 2438, sireId: 'a-2', damId: 'a-3' }),
    makeAnimal('a-5', { weightGrams: 2240, sireId: 'a-2', damId: 'a-3' }),
  ];
}

describe('countPlatformImportGained — what one merge added to the herd', () => {
  it('counts the animals, parent links and weights the write landed', () => {
    const before = makeEmptySnapshot();
    const after = makeEmptySnapshot({
      animals: makeImportedHerd(),
      breedings: [makeBreeding('litter-1')],
      careLogs: [makeCareLog('log-1')],
    });

    expect(countPlatformImportGained(before, after)).toEqual({
      animals: 5,
      parentLinks: 6,
      weights: 5,
      breedings: 1,
      careJournalEntries: 1,
    });
  });

  it('answers zero for a second import of the same file, so the receipt cannot over-claim', () => {
    const once = makeEmptySnapshot({
      animals: makeImportedHerd(),
      breedings: [makeBreeding('litter-1')],
      careLogs: [makeCareLog('log-1')],
    });
    const twice = makeEmptySnapshot({
      animals: makeImportedHerd(),
      breedings: [makeBreeding('litter-1')],
      careLogs: [makeCareLog('log-1')],
    });

    expect(countPlatformImportGained(once, twice)).toEqual({
      animals: 0,
      parentLinks: 0,
      weights: 0,
      breedings: 0,
      careJournalEntries: 0,
    });
    expect(countPlatformImportAddedRecords(once, twice)).toBe(0);
  });

  it('counts a weight only when the write filled it in or changed it', () => {
    const before = makeEmptySnapshot({
      animals: [makeAnimal('a-1', { weightGrams: 0 }), makeAnimal('a-2', { weightGrams: 4111 })],
    });
    const after = makeEmptySnapshot({
      animals: [
        makeAnimal('a-1', { weightGrams: 3742 }),
        makeAnimal('a-2', { weightGrams: 4111 }),
        makeAnimal('a-3', { weightGrams: 0 }),
      ],
    });

    expect(countPlatformImportGained(before, after).weights).toBe(1);
  });

  it('does not count a parent link whose parent is not in the herd', () => {
    const before = makeEmptySnapshot();
    const after = makeEmptySnapshot({
      animals: [
        makeAnimal('a-1', { sireId: 'a-2', damId: 'gone' }),
        makeAnimal('a-2', { sireId: '' }),
      ],
    });

    expect(countPlatformImportGained(before, after).parentLinks).toBe(1);
  });

  it('counts the records the hub names: breedings, care journal, chores, cages and shows', () => {
    const before = makeEmptySnapshot({ breedings: [makeBreeding('litter-1')] });
    const after = makeEmptySnapshot({
      breedings: [makeBreeding('litter-1'), makeBreeding('litter-2')],
      careLogs: [makeCareLog('log-1')],
    });

    expect(countPlatformImportAddedRecords(before, after)).toBe(2);
  });
});

describe('describePlatformImportComplete — the sentence a keeper reads', () => {
  it('names every number the write added, in the words the screens use', () => {
    expect(
      describePlatformImportComplete('Spreadsheet importer', {
        animals: 5,
        parentLinks: 6,
        weights: 5,
        breedings: 1,
        careJournalEntries: 1,
      })
    ).toBe(
      'Spreadsheet importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 1 breeding, 1 care journal entry'
    );
  });

  it('says one of a thing in the singular and names what a zero is zero of', () => {
    expect(
      describePlatformImportComplete('HerdBoss', {
        animals: 1,
        parentLinks: 1,
        weights: 1,
        breedings: 0,
        careJournalEntries: 0,
      })
    ).toBe(
      'HerdBoss import complete: 1 new animal (1 parent link), 1 weight saved on the animals, 0 breedings, 0 care journal entries'
    );
  });

  it('names the matched rows when the write added no new animals', () => {
    expect(
      describePlatformImportComplete(
        'Spreadsheet importer',
        {
          animals: 0,
          parentLinks: 0,
          weights: 0,
          breedings: 0,
          careJournalEntries: 0,
        },
        293
      )
    ).toBe(
      'Spreadsheet importer import complete: 293 rows matched to animals already in your herd; no new animals added'
    );
  });
});
