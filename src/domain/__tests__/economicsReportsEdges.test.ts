/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the three money reports run over a workspace that holds feed, processing and
 * 4-H records — not just a ledger — and over a date range that leaves some records out.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D5 of `workorder-coverage-repo-sweep-3`, rewritten before it was taken: the row asked for an
 * empty ledger, an expenses-only ledger and a range whose start is after its end. None of those touch
 * the dark lines. What was really dark: the species filter on feed batches, feed allocations and
 * processing logs (the report tests never held one of those rows), the date-range and linked-animal
 * filters plus the sort in the economics report, and the whole 4-H gate — species, start date, linked
 * animals and the year sort. Only the range check needed a range, so every call passes one.
 * Driven through `generateSpeciesReport` by report id, the same way the screen calls it.
 */

import { describe, expect, it } from 'vitest';
import { generateSpeciesReport } from '../reportGenerators';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';
import {
  makeAllocation,
  makeFeedBatch,
  makeLedgerEntry,
  makeProcessingLog,
  makeYouthBook,
} from '../../storage/__tests__/support/collectionFixtures';

const YEAR_2026 = { dateFromIso: '2026-01-01', dateToIso: '2026-12-31' };

function workspace() {
  return makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
    animals: [makeAnimal('a1', { species: 'Rabbit', sex: 'Male' })],
    feedBatches: [
      makeFeedBatch('fb-rabbit', { species: 'Rabbit' }),
      makeFeedBatch('fb-goat', { species: 'Goat' }),
    ],
    feedAllocations: [
      { ...makeAllocation('fa-rabbit'), species: 'Rabbit' },
      { ...makeAllocation('fa-goat'), species: 'Goat' },
    ],
    ledgerEntries: [
      { ...makeLedgerEntry('le-linked'), dateIso: '2026-05-02', linkedAnimalId: 'a1' },
      { ...makeLedgerEntry('le-unlinked'), dateIso: '2026-05-03' },
      { ...makeLedgerEntry('le-old'), dateIso: '2025-05-02' },
      { ...makeLedgerEntry('le-goat'), species: 'Goat', dateIso: '2026-05-04' },
    ],
    processingLogs: [
      {
        ...makeProcessingLog('pl-linked'),
        harvestDateIso: '2026-06-03',
        linkedAnimalId: 'a1',
      },
      { ...makeProcessingLog('pl-linked-earlier'), harvestDateIso: '2026-06-02' },
      { ...makeProcessingLog('pl-old'), harvestDateIso: '2025-06-02' },
      { ...makeProcessingLog('pl-goat'), species: 'Goat', harvestDateIso: '2026-06-04' },
    ],
    youthProjectBooks: [
      { ...makeYouthBook('yp-linked'), projectYear: '2026', linkedAnimalIds: ['a1'] },
      { ...makeYouthBook('yp-free'), projectYear: '2024', linkedAnimalIds: [] },
      { ...makeYouthBook('yp-old'), projectYear: '2023', startDateIso: '2025-01-01' },
      { ...makeYouthBook('yp-goat'), species: 'Goat', projectYear: '2026' },
    ],
  });
}

describe('economics report — the ledger under a date range', () => {
  it('keeps the entries inside the range, newest first, and leaves the rest out', () => {
    const report = generateSpeciesReport(workspace(), 'Rabbit', 'economics-report', {
      ...YEAR_2026,
    });

    const ids = report.rows.map((row) => row.id);
    expect(ids).toEqual(['le-unlinked', 'le-linked']);
    // The Goat entry and the entry before the range never appear.
    expect(ids).not.toContain('le-goat');
    expect(ids).not.toContain('le-old');
    // The linked entry names the animal; the unlinked one shows a dash.
    expect(report.rows[1].cells.linkedAnimal).not.toBe('—');
    expect(report.rows[0].cells.linkedAnimal).toBe('—');
  });

  it('drops an unlinked entry as soon as a herd filter is on', () => {
    const report = generateSpeciesReport(workspace(), 'Rabbit', 'economics-report', {
      ...YEAR_2026,
      filter: 'Male',
    });

    expect(report.rows.map((row) => row.id)).not.toContain('le-unlinked');
  });
});

describe('meat & pelt report — the harvest window', () => {
  it('reports the logs inside the window, newest harvest first', () => {
    const report = generateSpeciesReport(workspace(), 'Rabbit', 'meat-pelt-yield-report', {
      ...YEAR_2026,
    });

    const ids = report.rows.map((row) => row.id);
    expect(ids).toEqual(['pl-linked', 'pl-linked-earlier']);
    expect(ids).not.toContain('pl-old');
    expect(ids).not.toContain('pl-goat');
  });
});

describe('youth project report — the 4-H book gate', () => {
  it('keeps the books that start inside the range, newest project year first', () => {
    const report = generateSpeciesReport(workspace(), 'Rabbit', 'youth-project-report', {
      ...YEAR_2026,
    });

    const ids = report.rows.map((row) => row.id);
    expect(ids).toEqual(['yp-linked', 'yp-free']);
    expect(ids).not.toContain('yp-old');
    expect(ids).not.toContain('yp-goat');
  });

  it('holds a linked book to the herd filter and keeps an unlinked one', () => {
    const report = generateSpeciesReport(workspace(), 'Rabbit', 'youth-project-report', {
      ...YEAR_2026,
      filter: 'Male',
    });

    const ids = report.rows.map((row) => row.id);
    // The linked book carries a Male animal, so it stays. The unlinked book has no animal to
    // test, so it stays as well.
    expect(ids).toContain('yp-linked');
    expect(ids).toContain('yp-free');
    expect(ids).not.toContain('yp-goat');
  });
});
