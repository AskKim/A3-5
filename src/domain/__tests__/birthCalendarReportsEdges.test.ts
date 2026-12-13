/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: two birth calendars over a herd with two pregnancies at once, one of them the
 * same female twice, so the lists have to put them in order.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D6 of `workorder-coverage-repo-sweep-3`, rewritten before it was taken: the row asked for a
 * season with no births, a dam used twice and a species with no gestation constant. An empty season
 * reaches nothing (a sort over one row never calls its comparator) and the gestation constant is not
 * read here at all. What was really dark: BOTH sort comparators (neither report ever held two rows),
 * the tie-break on the due date, and one impossible guard at line 109 (a Negative result is itself
 * part of `hasScan`, so the branch can never be taken — recorded in `COVERAGE_DARK_LINES.md`).
 * Driven through `generateSpeciesReport` by report id.
 */

import { describe, expect, it } from 'vitest';
import { generateSpeciesReport } from '../reportGenerators';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';
import { makeBreeding } from '../../storage/__tests__/support/collectionFixtures';

const MARCH = { dateFromIso: '2026-02-01', dateToIso: '2026-04-30' };

/** Two females with different marks, and the first female bred a second time in the same window. */
function herd() {
  return makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [
      makeAnimal('dam-a', { name: 'Alpha', tattoo: 'A1', sex: 'Female' }),
      makeAnimal('dam-b', { name: 'Beta', tattoo: 'B2', sex: 'Female' }),
      makeAnimal('sire-a', { name: 'Buckshot', tattoo: 'S9', sex: 'Male' }),
    ],
    breedings: [
      {
        ...makeBreeding('b-first'),
        damId: 'dam-a',
        sireId: 'sire-a',
        expectedDueDateIso: '2026-03-04',
      },
      {
        ...makeBreeding('b-other-dam'),
        damId: 'dam-b',
        sireId: 'sire-a',
        expectedDueDateIso: '2026-02-20',
      },
      {
        ...makeBreeding('b-same-dam-again'),
        damId: 'dam-a',
        sireId: 'sire-a',
        expectedDueDateIso: '2026-03-01',
      },
    ],
  });
}

describe('birth calendar by mark — the order of the list', () => {
  it('groups by the female mark and then by the earlier due date', () => {
    const report = generateSpeciesReport(herd(), 'Rabbit', 'birth-calendar-marks', { ...MARCH });

    // A1 twice (the earlier due date first), then B2.
    expect(report.rows.map((row) => row.id)).toEqual([
      'b-same-dam-again',
      'b-first',
      'b-other-dam',
    ]);
    expect(report.rows.map((row) => row.cells.damIdTag)).toEqual(['A1', 'A1', 'B2']);
    expect(report.rows[0].cells.damName).toBe('Alpha');
    expect(report.rows[0].cells.sireName).toContain('Buckshot');
  });
});

describe('birth calendar by ultrasound — the order of the scans', () => {
  it('puts the earlier projected due date first', () => {
    const snapshot = herd();
    snapshot.breedings = snapshot.breedings.map((breeding) =>
      breeding.id === 'b-same-dam-again'
        ? { ...breeding, ultrasoundProjectedDueIso: '2026-02-25', ultrasoundResult: 'Positive' }
        : { ...breeding, ultrasoundProjectedDueIso: '2026-02-18', ultrasoundResult: 'Positive' }
    );

    const report = generateSpeciesReport(snapshot, 'Rabbit', 'birth-calendar-ultrasounds', {
      ...MARCH,
    });

    expect(report.rows.map((row) => row.id)).toEqual(['b-first', 'b-other-dam', 'b-same-dam-again']);
    expect(report.rows[0].cells.scanResult).toBe('Positive');
  });
});
