/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tests for the WO-110 pure show class age-out helper.
 */

import { describe, expect, it } from 'vitest';
import {
  listUpcomingShowClassTransitions,
  showClassChangeDates,
} from '../showClassTransitions';

describe('showClassChangeDates', () => {
  it('gives the 6-month Junior age-out and the 8-month Senior boundary for a normal set', () => {
    const changes = showClassChangeDates('2026-01-12', 'Male');
    expect(changes).toEqual([
      {
        dateIso: '2026-07-12',
        fromClass: 'Junior',
        toClass: 'Intermediate',
        message: 'Buck ages out of Junior on 2026-07-12',
      },
      {
        dateIso: '2026-09-12',
        fromClass: 'Intermediate',
        toClass: 'Senior',
        message: 'Buck ages out of Intermediate on 2026-09-12',
      },
    ]);
  });

  it('uses Doe for a female and clamps month-end birth dates', () => {
    const changes = showClassChangeDates('2026-01-31', 'Female');
    expect(changes.map((c) => c.dateIso)).toEqual(['2026-07-31', '2026-09-30']);
    expect(changes[0]!.message).toBe('Doe ages out of Junior on 2026-07-31');
  });

  it('returns an empty list for a missing birth date or a bad date string, and never throws', () => {
    expect(showClassChangeDates('', 'Male')).toEqual([]);
    expect(showClassChangeDates(undefined, 'Male')).toEqual([]);
    expect(showClassChangeDates('not-a-date', 'Male')).toEqual([]);
    expect(showClassChangeDates('2026-02-31', 'Male')).toEqual([]);
  });
});

describe('listUpcomingShowClassTransitions', () => {
  it('includes a transition today and sorts the list by date', () => {
    const items = listUpcomingShowClassTransitions(
      [
        { id: 'b-later', sex: 'Female', birthDateIso: '2026-02-20' },
        { id: 'a-today', sex: 'Male', birthDateIso: '2026-01-10' },
      ],
      '2026-07-10',
      60
    );
    expect(items.map((item) => [item.animalId, item.dateIso])).toEqual([
      ['a-today', '2026-07-10'],
      ['b-later', '2026-08-20'],
    ]);
    expect(items[0]!.message).toBe('Buck ages out of Junior on 2026-07-10');
  });

  it('drops a transition already past', () => {
    const items = listUpcomingShowClassTransitions(
      [{ id: 'old', sex: 'Male', birthDateIso: '2025-10-01' }],
      '2026-07-10',
      60
    );
    expect(items).toEqual([]);
  });

  it('skips an animal with no birth date and one with a bad date', () => {
    const items = listUpcomingShowClassTransitions(
      [
        { id: 'no-date', sex: 'Male', birthDateIso: '' },
        { id: 'bad-date', sex: 'Female', birthDateIso: '2026-13-40' },
        { id: 'good', sex: 'Male', birthDateIso: '2026-04-01' },
      ],
      '2026-04-01',
      300
    );
    expect(items.map((item) => item.animalId)).toEqual(['good', 'good']);
    expect(items.map((item) => item.dateIso)).toEqual(['2026-10-01', '2026-12-01']);
  });

  it('returns an empty list for an empty animal list and for bad days', () => {
    expect(listUpcomingShowClassTransitions([], '2026-07-10', 60)).toEqual([]);
    expect(listUpcomingShowClassTransitions(null, '2026-07-10', 60)).toEqual([]);
    expect(
      listUpcomingShowClassTransitions(
        [{ id: 'a', sex: 'Male', birthDateIso: '2026-01-10' }],
        'bad-today',
        60
      )
    ).toEqual([]);
  });
});
