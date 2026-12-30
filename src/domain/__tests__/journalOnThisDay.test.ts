/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the "On This Day" helper finds past-year journal entries, handles a
 * leap day and empty histories safely, and never crashes when photo storage is blocked or broken.
 * PART 2 — FOR AI / DEVELOPERS: Vitest coverage for `src/domain/journalOnThisDay.ts` (WO-111 Slice A).
 */
import { describe, expect, it } from 'vitest';
import type { JournalEntry } from '../models';
import {
  buildJournalOnThisDay,
  getJournalPhotoStorageKey,
  JOURNAL_ON_THIS_DAY_EMPTY_MESSAGE,
  loadJournalPhotoAttachment,
  normalizeJournalPhotoAttachment,
  saveJournalPhotoAttachment,
  type JournalPhotoStorageLike,
} from '../journalOnThisDay';

function entry(overrides: Partial<JournalEntry>): JournalEntry {
  return {
    id: 'j1',
    species: 'Rabbit',
    entryDateIso: '2024-06-15',
    title: 'Summer notes',
    body: 'Notes for the day.',
    colorCategory: 'sage',
    starRating: 4,
    tags: ['summer'],
    pinned: false,
    createdAt: '2024-06-15T10:00:00Z',
    updatedAt: '2024-06-15T10:00:00Z',
    ...overrides,
  };
}

function memoryStorage(): JournalPhotoStorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

const SIGNATURE_PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';

describe('buildJournalOnThisDay (WO-111 Slice A)', () => {
  it('finds same-day entries from earlier years, newest year first, and keeps today out', () => {
    const entries = [
      entry({ id: 'today', entryDateIso: '2025-06-15', title: 'Today' }),
      entry({
        id: 'last-year',
        entryDateIso: '2024-06-15',
        title: 'Lambing notes',
        body: 'Two healthy lambs.',
        starRating: 5,
        tags: ['lambing', 'lambing', '  spring '],
        linkedAnimalIds: ['a-1', 'a-1', ' '],
      }),
      entry({ id: 'two-years', entryDateIso: '2023-06-15', title: 'Feed shift' }),
      entry({ id: 'other-day', entryDateIso: '2024-06-14', title: 'Day before' }),
      entry({ id: 'future', entryDateIso: '2027-06-15', title: 'Next year' }),
    ];
    const before = JSON.stringify(entries);

    const result = buildJournalOnThisDay(entries, '2025-06-15', null);

    expect(result.isEmpty).toBe(false);
    expect(result.count).toBe(2);
    expect(result.leapDay).toBe(false);
    expect(result.todayIso).toBe('2025-06-15');
    expect(result.monthDay).toBe('06-15');
    expect(result.items.map((item) => item.id)).toEqual(['last-year', 'two-years']);
    expect(result.groups.map((group) => group.year)).toEqual([2024, 2023]);
    expect(result.groups.map((group) => group.label)).toEqual(['Last year', '2 years ago']);
    expect(result.groups.map((group) => group.entries.length)).toEqual([1, 1]);
    expect(result.items[0]).toMatchObject({
      year: 2024,
      yearsAgo: 1,
      title: 'Lambing notes',
      body: 'Two healthy lambs.',
      starRating: 5,
      tags: ['lambing', 'spring'],
      linkedAnimalIds: ['a-1'],
      photoAttachment: null,
    });
    expect(JSON.stringify(entries)).toBe(before);
  });

  it('returns a safe empty state for empty and single-year histories', () => {
    const empty = buildJournalOnThisDay([], '2025-06-15', null);
    expect(empty.isEmpty).toBe(true);
    expect(empty.count).toBe(0);
    expect(empty.items).toEqual([]);
    expect(empty.groups).toEqual([]);
    expect(empty.emptyMessage).toBe(JOURNAL_ON_THIS_DAY_EMPTY_MESSAGE);

    const thisYearOnly = buildJournalOnThisDay(
      [entry({ id: 'only', entryDateIso: '2025-06-15' })],
      '2025-06-15',
      null
    );
    expect(thisYearOnly.isEmpty).toBe(true);
    expect(thisYearOnly.count).toBe(0);

    const nullResult = buildJournalOnThisDay(null, '2025-06-15', null);
    expect(nullResult.isEmpty).toBe(true);
    const undefinedResult = buildJournalOnThisDay(undefined, '2025-06-15', null);
    expect(undefinedResult.isEmpty).toBe(true);

    const oneYear = buildJournalOnThisDay(
      [entry({ id: 'older', entryDateIso: '2025-06-15', createdAt: '2025-06-15T08:00:00Z' })],
      '2026-06-15',
      null
    );
    expect(oneYear.count).toBe(1);
    expect(oneYear.groups[0].label).toBe('Last year');
  });

  it('matches a leap-day entry only in earlier leap years and never throws in a non-leap year', () => {
    const entries = [
      entry({ id: 'leap-2020', entryDateIso: '2020-02-29', title: 'Leap day 2020' }),
      entry({ id: 'leap-2016', entryDateIso: '2016-02-29', title: 'Leap day 2016' }),
      entry({ id: 'feb-28', entryDateIso: '2023-02-28', title: 'Feb 28' }),
      entry({ id: 'mar-01', entryDateIso: '2023-03-01', title: 'Mar 1' }),
      entry({ id: 'leap-today', entryDateIso: '2024-02-29', title: 'Today leap' }),
    ];

    const leapToday = buildJournalOnThisDay(entries, '2024-02-29', null);
    expect(leapToday.leapDay).toBe(true);
    expect(leapToday.monthDay).toBe('02-29');
    expect(leapToday.items.map((item) => item.id)).toEqual(['leap-2020', 'leap-2016']);
    expect(leapToday.groups.map((group) => group.yearsAgo)).toEqual([4, 8]);
    expect(leapToday.groups[1].label).toBe('8 years ago');

    const nonLeapToday = buildJournalOnThisDay(entries, '2025-02-28', null);
    expect(nonLeapToday.leapDay).toBe(false);
    expect(nonLeapToday.items.map((item) => item.id)).toEqual(['feb-28']);

    const impossibleToday = buildJournalOnThisDay(entries, '2025-02-29', null);
    expect(impossibleToday.isEmpty).toBe(true);
    expect(impossibleToday.todayIso).toBe('');
    expect(impossibleToday.count).toBe(0);
  });

  it('degrades safely when photo storage is blocked, corrupt or full', () => {
    const entries = [
      entry({ id: 'photo-entry', entryDateIso: '2024-06-15', title: 'Barn roof snow' }),
    ];

    const throwingRead: JournalPhotoStorageLike = {
      getItem: () => {
        throw new Error('storage blocked');
      },
      setItem: () => undefined,
    };
    const blocked = buildJournalOnThisDay(entries, '2025-06-15', throwingRead);
    expect(blocked.count).toBe(1);
    expect(blocked.items[0].title).toBe('Barn roof snow');
    expect(blocked.items[0].photoAttachment).toBeNull();
    expect(loadJournalPhotoAttachment('photo-entry', throwingRead)).toBeNull();

    const throwingWrite: JournalPhotoStorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota full');
      },
    };
    expect(
      saveJournalPhotoAttachment('photo-entry', { dataUrl: SIGNATURE_PHOTO }, throwingWrite)
    ).toBe(false);

    const memory = memoryStorage();
    expect(
      saveJournalPhotoAttachment(
        'photo-entry',
        {
          dataUrl: SIGNATURE_PHOTO,
          fileName: 'barn.png',
          caption: '  Snow   on the barn roof  ',
          addedAtIso: '2025-06-15T09:00:00.000Z',
        },
        memory
      )
    ).toBe(true);
    expect(memory.map.has(getJournalPhotoStorageKey('photo-entry'))).toBe(true);
    const loaded = buildJournalOnThisDay(entries, '2025-06-15', memory);
    expect(loaded.items[0].photoAttachment).toMatchObject({
      entryId: 'photo-entry',
      dataUrl: SIGNATURE_PHOTO,
      fileName: 'barn.png',
      caption: 'Snow on the barn roof',
      addedAtIso: '2025-06-15T09:00:00.000Z',
    });

    memory.setItem(getJournalPhotoStorageKey('photo-entry'), '{not json');
    expect(loadJournalPhotoAttachment('photo-entry', memory)).toBeNull();
    memory.setItem(getJournalPhotoStorageKey('photo-entry'), JSON.stringify({ dataUrl: 'http://x' }));
    expect(loadJournalPhotoAttachment('photo-entry', memory)).toBeNull();

    const blockedQuery = buildJournalOnThisDay(entries, '2025-06-15', null);
    expect(blockedQuery.items[0].photoAttachment).toBeNull();
  });

  it('skips invalid records and bad dates without throwing and never changes its inputs', () => {
    const frozen = Object.freeze([
      Object.freeze(entry({ id: 'good', entryDateIso: '2023-06-15' })),
      null,
      undefined,
      'not an entry' as unknown as JournalEntry,
      [] as unknown as JournalEntry,
      entry({ id: '', entryDateIso: '2023-06-15' }),
      entry({ id: 'bad-date', entryDateIso: '2023-02-30' }),
      entry({ id: 'bad-month', entryDateIso: '2023-13-01' }),
      entry({ id: 'bad-text', entryDateIso: 'not-a-date' }),
      entry({ id: 'baseline', entryDateIso: '2023-06-15', title: '   ', body: 'Body only' }),
    ]);
    const before = JSON.stringify(frozen);

    const result = buildJournalOnThisDay(frozen, '2025-06-15');
    expect(result.items.map((item) => item.id)).toEqual(['good', 'baseline']);
    expect(result.items[1].title).toBe('Journal Entry');
    expect(JSON.stringify(frozen)).toBe(before);

    const badEntries = buildJournalOnThisDay(
      [
        entry({
          id: 'weird',
          entryDateIso: '2024-06-15',
          starRating: 99 as unknown as JournalEntry['starRating'],
          tags: 'nope' as unknown as string[],
        }),
      ],
      '2025-06-15',
      {
        getItem: () => undefined as unknown as string | null,
        setItem: () => undefined,
      }
    );
    expect(badEntries.count).toBe(1);
    expect(badEntries.items[0].starRating).toBe(5);
    expect(badEntries.items[0].tags).toEqual([]);

    expect(buildJournalOnThisDay(null, '').isEmpty).toBe(true);
    expect(buildJournalOnThisDay(null, '2025-02-30').isEmpty).toBe(true);
    expect(buildJournalOnThisDay(null, 'nonsense').isEmpty).toBe(true);
    expect(buildJournalOnThisDay([], '2025-06-15', undefined).isEmpty).toBe(true);
    expect(normalizeJournalPhotoAttachment('', { dataUrl: SIGNATURE_PHOTO })).toBeNull();
    expect(normalizeJournalPhotoAttachment('id', null)).toBeNull();
    expect(saveJournalPhotoAttachment('id', { dataUrl: 'data:text/plain;base64,AA==' }, memoryStorage())).toBe(false);
    expect(getJournalPhotoStorageKey('   ')).toBe('');
  });
});
