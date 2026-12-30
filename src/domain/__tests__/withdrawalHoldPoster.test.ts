// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the withdrawal hold barn poster keeps active holds, drops expired
 * ones, keeps a hold through its CLEAR ON date, never drops a hold with a missing clear date (it
 * pins it first with the bold warning), and prints a clean empty-state sheet.
 * PART 2 — FOR AI / DEVELOPERS: Pure UTC date fixtures around `2026-12-27`; the HTML is parsed with
 * `DOMParser` and read as paper, in the same style as `taskListPrint.test.ts`.
 */

import { describe, expect, it } from 'vitest';
import type { Animal, CareLog } from '../models';
import {
  WITHDRAWAL_HOLD_MISSING_DATE_LABEL,
  buildWithdrawalHoldPosterHtml,
  buildWithdrawalHoldPosterRows,
} from '@askkim/care-log/withdrawalHoldPoster';

const TODAY = '2026-12-27';
const TS = '2026-12-01T00:00:00.000Z';

function makeAnimal(id: string, name: string, overrides: Partial<Animal> = {}): Animal {
  return {
    id,
    tattoo: `T-${id}`,
    name,
    species: 'Rabbit',
    breed: 'Mini Rex',
    variety: 'Castor',
    sex: 'Female',
    status: 'Active',
    birthDateIso: '2025-03-14',
    weightGrams: 1800,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: `Hutch ${id}`,
    breederName: '',
    ownerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  } as Animal;
}

function makeLog(
  id: string,
  animalId: string,
  overrides: Partial<CareLog> = {}
): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId,
    dateIso: '2026-12-20',
    type: 'Health / Vet',
    title: 'Health / Vet',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Ivermectin',
    withdrawalDays: 7,
    withdrawalClearDateIso: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const animals = [
  makeAnimal('a-expired', 'Amber'),
  makeAnimal('a-today', 'Birch'),
  makeAnimal('a-soon', 'Clover'),
  makeAnimal('a-late', 'Dahlia'),
  makeAnimal('a-missing', 'Elder'),
];

const logs = [
  makeLog('l-expired', 'a-expired', { withdrawalClearDateIso: '2026-12-26' }),
  makeLog('l-today', 'a-today', { withdrawalClearDateIso: '2026-12-27', medicationName: 'Penicillin' }),
  makeLog('l-soon', 'a-soon', { withdrawalClearDateIso: '2026-12-29' }),
  makeLog('l-late', 'a-late', { withdrawalClearDateIso: '2027-01-05' }),
  makeLog('l-missing', 'a-missing', {
    dateIso: '',
    withdrawalDays: 10,
    withdrawalClearDateIso: '',
    medicationName: 'Oxytetracycline',
  }),
];

describe('withdrawal hold poster rows', () => {
  it('keeps active holds, includes a hold clearing today, and excludes expired holds', () => {
    const rows = buildWithdrawalHoldPosterRows({
      animals,
      careLogs: logs,
      speciesName: 'Rabbit',
      todayIso: TODAY,
    });
    expect(rows.map((row) => row.animalId)).not.toContain('a-expired');
    expect(rows.find((row) => row.animalId === 'a-today')).toMatchObject({
      clearOnIso: '2026-12-27',
      clearOnLabel: 'Dec 27, 2026',
      daysRemaining: 0,
      missingClearDate: false,
    });
  });

  it('pins a missing clear date first with the loud warning, then sorts soonest to latest', () => {
    const rows = buildWithdrawalHoldPosterRows({
      animals,
      careLogs: logs,
      speciesName: 'Rabbit',
      todayIso: TODAY,
    });
    expect(rows.map((row) => row.animalId)).toEqual([
      'a-missing',
      'a-today',
      'a-soon',
      'a-late',
    ]);
    expect(rows[0]).toMatchObject({
      animalName: 'Elder',
      medication: 'Oxytetracycline',
      clearOnIso: '',
      clearOnLabel: WITHDRAWAL_HOLD_MISSING_DATE_LABEL,
      daysRemaining: null,
      missingClearDate: true,
      statusLabel: WITHDRAWAL_HOLD_MISSING_DATE_LABEL,
    });
  });

  it('treats a malformed clear date as missing and never drops the animal', () => {
    const rows = buildWithdrawalHoldPosterRows({
      animals: [makeAnimal('a-bad', 'Fern')],
      careLogs: [
        makeLog('l-bad', 'a-bad', {
          withdrawalDays: 0,
          withdrawalClearDateIso: '2026-13-40',
        }),
      ],
      speciesName: 'Rabbit',
      todayIso: TODAY,
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].missingClearDate).toBe(true);
    expect(rows[0].clearOnLabel).toBe(WITHDRAWAL_HOLD_MISSING_DATE_LABEL);
  });

  it('combines multiple active logs into one row with the latest clear date', () => {
    const rows = buildWithdrawalHoldPosterRows({
      animals: [makeAnimal('a-multi', 'Ginger')],
      careLogs: [
        makeLog('l-one', 'a-multi', {
          medicationName: 'Ivermectin',
          withdrawalClearDateIso: '2026-12-29',
        }),
        makeLog('l-two', 'a-multi', {
          medicationName: 'Penicillin',
          withdrawalClearDateIso: '2027-01-02',
        }),
      ],
      speciesName: 'Rabbit',
      todayIso: TODAY,
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].medication).toContain('Ivermectin');
    expect(rows[0].medication).toContain('Penicillin');
    expect(rows[0].clearOnIso).toBe('2027-01-02');
    expect(rows[0].daysRemaining).toBe(6);
  });
});

describe('withdrawal hold poster document', () => {
  const doc = buildWithdrawalHoldPosterHtml({
    animals,
    careLogs: logs,
    speciesName: 'Rabbit',
    workspaceName: 'Meadowbrook Rabbitry',
    todayIso: TODAY,
  });
  const printed = new DOMParser().parseFromString(doc.html, 'text/html');

  it('prints a large-print landscape black-and-white poster with time elements', () => {
    expect(doc.title).toBe('Withdrawal Hold Board — Rabbit');
    expect(doc.filename).toBe(
      'meadowbrook-rabbitry-rabbit-withdrawal-hold-board-2026-12-27.htm'
    );
    expect(printed.querySelector('meta[name="workspace-page-orientation"]')?.getAttribute('content')).toBe(
      'landscape'
    );
    expect(doc.html).toContain('@page { size: letter landscape;');
    expect(doc.html).toContain('font-size: 38px');
    expect(doc.html).toContain('#000000');
    expect(printed.querySelectorAll('.hold-row')).toHaveLength(3);
    expect(printed.querySelectorAll('.missing-row')).toHaveLength(1);
    expect(printed.querySelector('th:last-child')?.textContent).toBe('CLEAR ON');
    expect(printed.querySelector('.hold-row time')?.getAttribute('datetime')).toBe('2026-12-27');
    expect(doc.html).not.toContain('Amber');
  });

  it('prints the missing clear date as a bold warning at the top, never dropped', () => {
    const firstRow = printed.querySelector('.poster-table tbody tr');
    expect(firstRow?.classList.contains('missing-row')).toBe(true);
    expect(firstRow?.textContent).toContain('Elder');
    expect(firstRow?.querySelector('strong.missing-date')?.textContent).toBe(
      WITHDRAWAL_HOLD_MISSING_DATE_LABEL
    );
    expect(doc.missingDateCount).toBe(1);
    expect(doc.holdCount).toBe(4);
  });

  it('escapes names and medications in the printed poster', () => {
    const escaped = buildWithdrawalHoldPosterHtml({
      animals: [makeAnimal('a-xss', '<script>alert(1)</script>')],
      careLogs: [
        makeLog('l-xss', 'a-xss', {
          medicationName: '<b>Bad</b>',
          withdrawalClearDateIso: '2026-12-30',
        }),
      ],
      speciesName: 'Rabbit',
      workspaceName: '<Meadow>',
      todayIso: TODAY,
    });
    expect(escaped.html).not.toContain('<script>alert(1)</script>');
    expect(escaped.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(escaped.html).toContain('&lt;b&gt;Bad&lt;/b&gt;');
  });

  it('prints a clean empty-state poster with the as-of date', () => {
    const empty = buildWithdrawalHoldPosterHtml({
      animals,
      careLogs: [makeLog('l-expired', 'a-expired', { withdrawalClearDateIso: '2026-12-26' })],
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      todayIso: TODAY,
    });
    const emptyDoc = new DOMParser().parseFromString(empty.html, 'text/html');
    expect(empty.empty).toBe(true);
    expect(empty.holdCount).toBe(0);
    expect(emptyDoc.querySelector('.empty-message')?.textContent).toBe(
      'No active withdrawal holds as of Dec 27, 2026'
    );
    expect(emptyDoc.querySelector('.empty-message time')?.getAttribute('datetime')).toBe(TODAY);
    expect(emptyDoc.querySelector('.poster-table')).toBeNull();
  });
});
