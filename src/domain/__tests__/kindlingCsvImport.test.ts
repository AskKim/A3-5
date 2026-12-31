/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour tests for the kindling CSV import reader: parent matching, refusals, dates and counts.
 */

import { describe, expect, it } from 'vitest';
import { planKindlingImport } from '../importers/kindlingCsvImport';
import { makeAnimal } from './testFixtures';

const stamp = { nowIso: '2026-12-27T12:00:00.000Z', newId: () => 'kindling-1' };

const buck = makeAnimal('buck-1', { name: 'Apollo', tattoo: 'AP-1', sex: 'Male', species: 'Rabbit' });
const doe = makeAnimal('doe-1', { name: 'Willow', tattoo: 'WL-1', sex: 'Female', species: 'Rabbit' });
const goatDoe = makeAnimal('goat-1', { name: 'Nala', tattoo: 'NA-1', sex: 'Female', species: 'Goat' });

const HEADERS = [
  'species',
  'sire',
  'dam',
  'bred',
  'due',
  'kindled',
  'status',
  'live_born',
  'stillborn',
  'fostered',
  'weaned',
  'notes',
  'coi_percent',
  'weaned_date',
  'ultrasound_result',
  'ultrasound_fetal_count',
  'palpation_result',
  'palpation_date',
] as const;

function cell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function csv(...rows: Array<Partial<Record<(typeof HEADERS)[number], string>>>): string {
  return [
    HEADERS.join(','),
    ...rows.map((row) => HEADERS.map((header) => cell(row[header] ?? '')).join(',')),
  ].join('\n');
}

describe('planKindlingImport', () => {
  it('imports a full row by parent names with aliases, dates and counts', () => {
    const plan = planKindlingImport(
      csv({
        species: 'Rabbit',
        sire: 'Apollo',
        dam: 'Willow',
        bred: '2026-01-01',
        due: '2026-01-31',
        kindled: '2026-01-30',
        status: 'kindled',
        live_born: '7',
        stillborn: '1',
        fostered: '1',
        weaned: '0',
        notes: 'quiet litter',
        coi_percent: '12.5%',
        weaned_date: '2026-02-20',
        ultrasound_result: 'Positive',
        ultrasound_fetal_count: '7',
        palpation_result: 'Probably pregnant',
        palpation_date: '2026-01-20',
      }),
      [buck, doe],
      [],
      stamp
    );

    expect(plan.skipped).toEqual([]);
    expect(plan.existing).toBe(0);
    expect(plan.records).toHaveLength(1);
    expect(plan.records[0]).toMatchObject({
      id: 'kindling-1',
      species: 'Rabbit',
      sireId: 'buck-1',
      damId: 'doe-1',
      sireName: 'Apollo',
      damName: 'Willow',
      bredDateIso: '2026-01-01',
      expectedDueDateIso: '2026-01-31',
      actualBirthDateIso: '2026-01-30',
      status: 'Born',
      liveCount: 7,
      stillbornCount: 1,
      fosteredCount: 1,
      weanedCount: 0,
      notes: 'quiet litter',
      projectedCoiPercent: 12.5,
      weanedDateIso: '2026-02-20',
      ultrasoundResult: 'Positive',
      ultrasoundFetalCount: 7,
      palpationResult: 'Probably pregnant',
      palpationDateIso: '2026-01-20',
      offspringCreated: false,
      _rev: 1,
    });
  });

  it('maps palpated/kindled status aliases and matches parents by ear tag', () => {
    const plan = planKindlingImport(
      csv(
        { sire: 'AP-1', dam: 'WL-1', bred: '2026-02-01', kindled: '2026-03-03' },
        { sire: 'AP-1', dam: 'WL-1', bred: '2026-03-01', status: 'palpated' },
        { sire: 'AP-1', dam: 'WL-1', bred: '2026-04-01', status: 'Weaned' }
      ),
      [buck, doe],
      [],
      { nowIso: stamp.nowIso, newId: (() => { let n = 0; return () => `id-${++n}`; })() }
    );

    expect(plan.skipped).toEqual([]);
    expect(plan.records.map((row) => [row.sireId, row.damId, row.status])).toEqual([
      ['buck-1', 'doe-1', 'Born'],
      ['buck-1', 'doe-1', 'Palpated Positive'],
      ['buck-1', 'doe-1', 'Weaned'],
    ]);
  });

  it('counts an already recorded pairing on the same bred date as existing', () => {
    const plan = planKindlingImport(
      csv({ sire: 'Apollo', dam: 'Willow', bred: '2026-01-01', status: 'Planned' }),
      [buck, doe],
      [{ damId: 'doe-1', sireId: 'buck-1', bredDateIso: '2026-01-01' }],
      stamp
    );
    expect(plan.records).toEqual([]);
    expect(plan.existing).toBe(1);
  });

  it('refuses rows with wrong-sex, ambiguous, missing or mismatched parents', () => {
    const sameNameHerd = [
      makeAnimal('d1', { name: 'Twin', sex: 'Female', tattoo: 'T1' }),
      makeAnimal('d2', { name: 'Twin', sex: 'Female', tattoo: 'T2' }),
      makeAnimal('m1', { name: 'MaleTwin', sex: 'Male', tattoo: 'M1' }),
      makeAnimal('m2', { name: 'MaleTwin', sex: 'Male', tattoo: 'M2' }),
    ];
    const plan = planKindlingImport(
      csv(
        { sire: 'Willow', dam: 'Apollo', bred: '2026-01-01' },
        { sire: 'Ghost', dam: 'Willow', bred: '2026-01-01' },
        { sire: 'Apollo', dam: 'Ghost', bred: '2026-01-01' },
        { sire: 'MaleTwin', dam: 'Willow', bred: '2026-01-01' },
        { sire: 'Apollo', dam: 'Twin', bred: '2026-01-01' }
      ),
      [buck, doe, goatDoe, ...sameNameHerd],
      [],
      stamp
    );
    expect(plan.records).toEqual([]);
    const reasons = plan.skipped.map((row) => row.reason);
    expect(reasons).toContain('dam "Apollo" is recorded as Male, not Female');
    expect(reasons).toEqual(
      expect.arrayContaining([
        'sire "Ghost" is not in the herd',
        'dam "Ghost" is not in the herd',
        'sire "MaleTwin" matches more than one animal in the herd; use the ear tag',
        'dam "Twin" matches more than one animal in the herd; use the ear tag',
      ])
    );
  });

  it('refuses same-animal parents and cross-species mismatches', () => {
    const pat = makeAnimal('pat-1', { name: 'Pat', tattoo: 'PT-1', sex: 'Unknown', species: 'Rabbit' });
    const plan = planKindlingImport(
      csv(
        { sire: 'Pat', dam: 'Pat', bred: '2026-01-01' },
        { species: 'Goat', sire: 'Apollo', dam: 'Willow', bred: '2026-01-01' }
      ),
      [buck, doe, pat],
      [],
      stamp
    );
    expect(plan.records).toEqual([]);
    expect(plan.skipped.map((row) => row.reason)).toEqual([
      'sire and dam are the same animal',
      'row says species "Goat" but the parents are Rabbit',
    ]);
  });

  it('refuses bad dates, dates out of order, bad COI, bad counts, bad scan results and bad status', () => {
    const plan = planKindlingImport(
      csv(
        { sire: 'Apollo', dam: 'Willow', bred: 'not-a-date' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', due: '2026-01-01' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', kindled: '2026-01-01' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', due: '2026-02-01', weaned_date: 'bad' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', coi_percent: 'abc' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', coi_percent: '120' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', ultrasound_fetal_count: 'abc' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', ultrasound_result: 'Nope' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', palpation_result: 'Nope' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', live_born: '-3' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', weaned: '1000000' },
        { sire: 'Apollo', dam: 'Willow', bred: '2026-01-10', status: 'Mystery' }
      ),
      [buck, doe],
      [],
      stamp
    );
    expect(plan.records).toEqual([]);
    const reasons = plan.skipped.map((row) => row.reason);
    expect(reasons.some((reason) => reason.includes('bred date "not-a-date" could not be read'))).toBe(true);
    expect(reasons).toContain('due date is before the bred date');
    expect(reasons).toContain('kindled date is before the bred date');
    expect(reasons.some((reason) => reason.includes('weaned date "bad" could not be read'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('COI percent "abc"'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('COI percent "120"'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('ultrasound fetal count "abc"'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('ultrasound result "Nope"'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('palpation result "Nope"'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('live count "-3"'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('weaned count "1000000"'))).toBe(true);
    expect(reasons.some((reason) => reason.includes('status "Mystery"'))).toBe(true);
  });

  it('refuses an ultrasound projected due date before the bred date', () => {
    const headers = [...HEADERS, 'us_projected_due_date'];
    const values = headers.map((header) => {
      if (header === 'sire') return 'Apollo';
      if (header === 'dam') return 'Willow';
      if (header === 'bred') return '2026-01-10';
      if (header === 'us_projected_due_date') return '2026-01-01';
      return '';
    });
    const plan = planKindlingImport([headers.join(','), values.join(',')].join('\n'), [buck, doe], [], stamp);
    expect(plan.records).toEqual([]);
    expect(plan.skipped[0].reason).toBe('ultrasound projected due date is before the bred date');
  });

  it('handles quoted cells with commas, quotes and line breaks, and a BOM', () => {
    const raw =
      '\uFEFF' +
      csv({
        sire: 'Apollo',
        dam: 'Willow',
        bred: '2026-01-01',
        notes: 'first line\nsecond, "quoted" line',
      });
    const plan = planKindlingImport(raw, [buck, doe], [], stamp);
    expect(plan.skipped).toEqual([]);
    expect(plan.records[0].notes).toBe('first line\nsecond, "quoted" line');
  });

  it('returns nothing for an empty file and refuses a child born before its parent', () => {
    expect(planKindlingImport('', [buck, doe], [], stamp)).toMatchObject({
      records: [],
      existing: 0,
      skipped: [],
    });

    const young = makeAnimal('doe-young', {
      name: 'Pip',
      sex: 'Female',
      species: 'Rabbit',
      birthDateIso: '2026-06-01',
      tattoo: 'PP-1',
    });
    const plan = planKindlingImport(
      csv({ sire: 'Apollo', dam: 'Pip', bred: '2026-01-01', kindled: '2026-01-20' }),
      [buck, young],
      [],
      stamp
    );
    expect(plan.records).toEqual([]);
    expect(plan.skipped[0].reason).toMatch(/before/i);
  });

  it('flags records whose parent is sample-managed', () => {
    const sampleDoe = makeAnimal('seed-doe', {
      name: 'Sample Doe',
      sex: 'Female',
      species: 'Rabbit',
      status: 'Active',
    });
    const plan = planKindlingImport(
      csv({ sire: 'Apollo', dam: 'Sample Doe', bred: '2026-01-01' }),
      [buck, sampleDoe],
      [],
      { nowIso: stamp.nowIso, newId: () => 'kindling-sample' }
    );
    expect(plan.records).toHaveLength(1);
    expect(plan.sampleParentRecords).toBe(1);
    expect(plan.sampleParentRecordIds).toEqual(['kindling-sample']);
  });

  it('refuses a missing parent by default and offers a placeholder only when asked', () => {
    const rows = csv(
      { species: 'Rabbit', sire: 'Rocket', dam: 'Willow', bred: '2026-01-01' },
      { species: 'Rabbit', sire: 'Rocket', dam: 'Willow', bred: '2026-02-01' }
    );

    const plain = planKindlingImport(rows, [doe], [], stamp);
    expect(plain.records).toEqual([]);
    expect(plain.missingParentSkips).toBe(2);
    expect(plain.placeholderAnimals).toEqual([]);
    expect(plain.skipped.map((row) => row.reason)).toEqual([
      'sire "Rocket" is not in the herd',
      'sire "Rocket" is not in the herd',
    ]);

    let nextId = 0;
    const plan = planKindlingImport(
      rows,
      [doe],
      [],
      { nowIso: stamp.nowIso, newId: () => `new-${++nextId}` },
      { createPlaceholderParents: true }
    );
    expect(plan.missingParentSkips).toBe(0);
    expect(plan.placeholderAnimals).toHaveLength(1);
    const placeholder = plan.placeholderAnimals[0];
    expect(placeholder).toMatchObject({
      name: 'Rocket',
      sex: 'Male',
      species: 'Rabbit',
      needsAttention: true,
    });
    expect(placeholder.notes).toMatch(/litter spreadsheet/i);
    expect(plan.records).toHaveLength(2);
    expect(plan.records.every((record) => record.sireId === placeholder.id)).toBe(true);
    expect(plan.records.every((record) => record.damId === doe.id)).toBe(true);
  });

  it('will not invent a species when both parents are missing and the row names none', () => {
    const plan = planKindlingImport(
      csv({ sire: 'GhostBuck', dam: 'GhostDoe', bred: '2026-01-01' }),
      [],
      [],
      stamp,
      { createPlaceholderParents: true }
    );
    expect(plan.records).toEqual([]);
    expect(plan.placeholderAnimals).toEqual([]);
    expect(plan.skipped[0].reason).toBe(
      'row does not say the species and neither parent is in the herd'
    );
  });
});
