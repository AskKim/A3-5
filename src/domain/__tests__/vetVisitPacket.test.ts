/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { formatWeight, type CareLog } from '../models';
import {
  buildVetVisitPacket,
  buildVetVisitPacketFileName,
  renderVetVisitPacketHtml,
} from '../vetVisitPacket';
import { makeAnimal } from './testFixtures';

const TS = '2026-12-01T00:00:00.000Z';

function makeLog(animalId: string, overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'log-1',
    species: 'Rabbit',
    animalId,
    dateIso: '2026-12-20',
    type: 'Health / Vet',
    title: 'Health / Vet',
    weightGrams: 0,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

describe('Veterinary Visit Packet builder', () => {
  it('keeps an active withdrawal hold older than 14 days and prints its dose details', () => {
    const animal = makeAnimal('vet-old-hold', { name: 'Hazel' });
    const oldLog = makeLog(animal.id, {
      id: 'old-hold',
      dateIso: '2026-01-01',
      medicationName: 'Ivermectin',
      dosage: '1 mL',
      administrationRoute: 'Oral',
      withdrawalDays: 7,
      withdrawalClearDateIso: '2026-12-31',
    });
    const packet = buildVetVisitPacket(animal, [], [oldLog], '2026-12-27');
    expect(packet.activeWithdrawals).toHaveLength(1);
    expect(packet.activeWithdrawals[0]).toMatchObject({
      medication: 'Ivermectin',
      dosage: '1 mL',
      route: 'Oral',
      clearDateIso: '2026-12-31',
      daysRemaining: 4,
    });
    expect(packet.careNotes).toHaveLength(0);

    const html = renderVetVisitPacketHtml(packet);
    expect(html).toContain('Ivermectin');
    expect(html).toContain('Dec 31, 2026');
    expect(html).toContain('Active Medication Withdrawals');
  });

  it('uses a UTC 14-day cutoff for care notes and drops future dates', () => {
    const animal = makeAnimal('vet-window', { name: 'Willow' });
    const logs = [
      makeLog(animal.id, { id: 'too-old', dateIso: '2026-12-13', type: 'Journal Note', title: 'Too old' }),
      makeLog(animal.id, { id: 'day-13', dateIso: '2026-12-14', type: 'Journal Note', title: 'Day 13' }),
      makeLog(animal.id, { id: 'today', dateIso: '2026-12-27', type: 'Journal Note', title: 'Today' }),
      makeLog(animal.id, { id: 'future', dateIso: '2026-12-28', type: 'Journal Note', title: 'Future' }),
    ];
    const packet = buildVetVisitPacket(animal, [], logs, '2026-12-27');
    expect(packet.careNotes.map((entry) => entry.id)).toEqual(['today', 'day-13']);
  });

  it('keeps the newest six weights and prints Not recorded for sparse animals', () => {
    const animal = makeAnimal('vet-weights', { name: 'Clover' });
    const weights = Array.from({ length: 8 }, (_, index) =>
      makeLog(animal.id, {
        id: `w-${index + 1}`,
        dateIso: `2026-12-0${index + 1}`,
        type: 'Weight Check',
        title: 'Weight Check',
        weightGrams: 1000 + index * 100,
      })
    ).reverse();
    const packet = buildVetVisitPacket(animal, weights, weights, '2026-12-27');
    expect(packet.recentWeights).toHaveLength(6);
    expect(packet.recentWeights[0].dateIso).toBe('2026-12-08');
    expect(packet.recentWeights[5].dateIso).toBe('2026-12-03');

    const sparse = makeAnimal('vet-sparse', {
      name: '',
      tattoo: '',
      species: '',
      breed: '',
      variety: '',
      sex: 'Unknown',
      birthDateIso: '',
      weightGrams: 0,
      breederName: '',
      ownerName: '',
      status: 'Active',
    });
    const sparsePacket = buildVetVisitPacket(sparse, [], [], '2026-12-27');
    expect(sparsePacket.recentWeights).toEqual([]);
    expect(sparsePacket.activeWithdrawals).toEqual([]);
    expect(sparsePacket.careNotes).toEqual([]);
    expect(sparsePacket.signalment.name).toBe('Not recorded');
    expect(sparsePacket.signalment.age).toBe('Not recorded');
    expect(sparsePacket.signalment.weight).toBe('Not recorded');
    expect(sparsePacket.signalment.bodyConditionScore).toBe('Not recorded');
    const html = renderVetVisitPacketHtml(sparsePacket);
    expect(html).toContain('Not recorded');
    expect(html).toContain('Owner Notes for the Vet');
  });

  it('prints the latest body condition score and marks missing doses honestly', () => {
    const animal = makeAnimal('vet-bcs', { name: 'Bramble' });
    const logs = [
      makeLog(animal.id, {
        id: 'bcs-old',
        dateIso: '2026-11-01',
        type: 'Health Score / BCS',
        title: 'BCS check',
        bodyConditionScore: 4,
        bodyConditionScale: 5,
      }),
      makeLog(animal.id, {
        id: 'bcs-new',
        dateIso: '2026-12-20',
        type: 'Health Score / BCS',
        title: 'BCS check',
        bodyConditionScore: 6,
        bodyConditionScale: 9,
      }),
      makeLog(animal.id, {
        id: 'hold-no-dose',
        dateIso: '2026-12-21',
        medicationName: 'Penicillin',
        withdrawalDays: 10,
        withdrawalClearDateIso: '2026-12-31',
      }),
    ];
    const packet = buildVetVisitPacket(animal, [], logs, '2026-12-27');
    expect(packet.signalment.bodyConditionScore).toBe('6 / 9');
    expect(packet.activeWithdrawals[0].dosage).toBe('Not recorded');
    expect(packet.activeWithdrawals[0].route).toBe('Not recorded');
  });

  it('escapes user text in every rendered field and note', () => {
    const animal = makeAnimal('vet-escape', {
      name: '<script>alert("name")</script>',
      tattoo: '<b>TAG</b>',
      breederName: 'A & B <Farm>',
      ownerName: 'Owner "Quotes"',
    });
    const log = makeLog(animal.id, {
      id: 'escape-log',
      dateIso: '2026-12-20',
      type: 'Journal Note',
      title: '<i>Note title</i>',
      notes: '<img src=x onerror=alert(1)>',
      medicationName: '<em>Med</em>',
      withdrawalDays: 5,
      withdrawalClearDateIso: '2026-12-31',
    });
    const packet = buildVetVisitPacket(animal, [], [log], '2026-12-27');
    const html = renderVetVisitPacketHtml(packet);
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<em>Med</em>');
    expect(html).toContain('&lt;script&gt;alert');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('A &amp; B &lt;Farm&gt;');
    expect(html).not.toContain('<b>TAG</b>');
  });

  it('builds a safe file name from the tattoo or name', () => {
    expect(buildVetVisitPacketFileName(makeAnimal('id-1', { tattoo: 'NZR 104', name: 'Hazel' }))).toBe(
      'vet-visit-packet-nzr-104.htm'
    );
    expect(buildVetVisitPacketFileName(makeAnimal('id-2', { tattoo: '', name: '' }))).toBe(
      'vet-visit-packet-id-2.htm'
    );
    expect(buildVetVisitPacketFileName(makeAnimal('', { tattoo: '', name: '' }))).toBe(
      'vet-visit-packet-animal.htm'
    );
  });

  it('formats age in days, months and years and marks a future birth date as Not recorded', () => {
    const at = (birthDateIso: string) =>
      buildVetVisitPacket(makeAnimal('vet-age', { birthDateIso }), [], [], '2026-12-27').signalment
        .age;

    expect(at('2026-12-26')).toBe('1 day');
    expect(at('2026-12-25')).toBe('2 days');
    expect(at('2026-11-27')).toBe('30 days');
    expect(at('2026-11-26')).toBe('1 mo');
    expect(at('2025-12-27')).toBe('1 yr');
    expect(at('2024-10-28')).toBe('2 yrs 1 mo');
    expect(at('2026-12-28')).toBe('Not recorded');
  });

  it('summarizes each care type honestly, including missing doses and generic vet titles', () => {
    const animal = makeAnimal('vet-summary', { name: 'Hazel' });
    const logs = [
      makeLog(animal.id, {
        id: 'med',
        dateIso: '2026-12-20',
        medicationName: 'Ivermectin',
        dosage: '1 mL',
        administrationRoute: 'Oral',
      }),
      makeLog(animal.id, {
        id: 'generic-title',
        dateIso: '2026-12-19',
        title: 'Health / Vet',
      }),
      makeLog(animal.id, {
        id: 'titled-vet',
        dateIso: '2026-12-18',
        title: 'Nail Trim',
      }),
      makeLog(animal.id, {
        id: 'weight',
        dateIso: '2026-12-17',
        type: 'Weight Check',
        title: 'Weight Check',
        weightGrams: 4000,
      }),
      makeLog(animal.id, {
        id: 'bcs',
        dateIso: '2026-12-16',
        type: 'Health Score / BCS',
        title: 'BCS check',
        bodyConditionScore: 5,
        bodyConditionScale: 9,
      }),
      makeLog(animal.id, {
        id: 'journal',
        dateIso: '2026-12-15',
        type: 'Journal Note',
        title: 'Changed hay',
      }),
      makeLog(animal.id, {
        id: 'blank',
        dateIso: '2026-12-14',
        type: 'Journal Note',
        title: '   ',
      }),
    ];
    const packet = buildVetVisitPacket(animal, [], logs, '2026-12-27');
    const summary = new Map(packet.careNotes.map((entry) => [entry.id, entry.summary]));

    expect(summary.get('med')).toBe('Ivermectin · 1 mL · via Oral');
    expect(summary.get('generic-title')).toBe('Medication');
    expect(summary.get('titled-vet')).toBe('Nail Trim');
    expect(summary.get('weight')).toBe('8.8 lbs');
    expect(summary.get('bcs')).toBe('BCS 5 / 9');
    expect(summary.get('journal')).toBe('Changed hay');
    expect(summary.get('blank')).toBe('Not recorded');
  });

  it('ignores care logs from other animals and keeps the logged animal\'s own entries', () => {
    const animal = makeAnimal('vet-own', { name: 'Hazel' });
    const logs = [
      makeLog('other-animal', { id: 'foreign', dateIso: '2026-12-20', title: 'Foreign note' }),
      makeLog(animal.id, { id: 'own', dateIso: '2026-12-20', title: 'Own note' }),
    ];
    const packet = buildVetVisitPacket(animal, [], logs, '2026-12-27');

    expect(packet.careNotes.map((entry) => entry.id)).toEqual(['own']);
  });

  it('falls back to care entries for weights, drops invalid weights, and breaks date ties by id', () => {
    const animal = makeAnimal('vet-weight-source', { name: 'Hazel', weightGrams: 3500 });
    const careEntries = [
      makeLog(animal.id, {
        id: 'w-b',
        dateIso: '2026-12-20',
        type: 'Weight Check',
        weightGrams: 4100,
      }),
      makeLog(animal.id, {
        id: 'w-a',
        dateIso: '2026-12-20',
        type: 'Weight Check',
        weightGrams: 4200,
      }),
      makeLog(animal.id, { id: 'zero', dateIso: '2026-12-21', weightGrams: 0 }),
      makeLog(animal.id, { id: 'bad-date', dateIso: 'not-a-date', weightGrams: 4300 }),
    ];

    const packet = buildVetVisitPacket(animal, [], careEntries, '2026-12-27');

    expect(packet.recentWeights.map((entry) => entry.id)).toEqual(['w-a', 'w-b']);
    expect(packet.signalment.weight).toBe(formatWeight(4200, 'lbs'));

    const usesAnimalWeight = buildVetVisitPacket(animal, [], [], '2026-12-27');
    expect(usesAnimalWeight.signalment.weight).toBe(formatWeight(3500, 'lbs'));
  });

  it('drops withdrawal holds that clear today or already cleared, and sorts by clear date', () => {
    const animal = makeAnimal('vet-holds', { name: 'Hazel' });
    const logs = [
      makeLog(animal.id, {
        id: 'clears-today',
        medicationName: 'Penicillin',
        withdrawalClearDateIso: '2026-12-27',
      }),
      makeLog(animal.id, {
        id: 'already-clear',
        medicationName: 'Penicillin',
        withdrawalClearDateIso: '2026-12-26',
      }),
      makeLog(animal.id, {
        id: 'later',
        dateIso: '2026-12-10',
        medicationName: 'Ivermectin',
        withdrawalClearDateIso: '2026-12-31',
      }),
      makeLog(animal.id, {
        id: 'sooner',
        dateIso: '2026-12-20',
        medicationName: 'Penicillin',
        withdrawalClearDateIso: '2026-12-29',
      }),
    ];
    const packet = buildVetVisitPacket(animal, [], logs, '2026-12-27');

    expect(packet.activeWithdrawals.map((entry) => entry.id)).toEqual(['sooner', 'later']);
    expect(packet.activeWithdrawals[0]).toMatchObject({
      clearDateIso: '2026-12-29',
      clearDate: 'Dec 29, 2026',
      daysRemaining: 2,
    });
  });

  it('joins breed and variety, keeps a missing birth date blank, and ignores a non-positive BCS', () => {
    const withBreed = makeAnimal('vet-signalment', {
      breed: 'New Zealand',
      variety: 'Red',
      birthDateIso: 'not-a-date',
      weightGrams: 0,
    });
    const packet = buildVetVisitPacket(withBreed, [], [], '2026-12-27');

    expect(packet.signalment.breedVariety).toBe('New Zealand / Red');
    expect(packet.signalment.birthDateIso).toBe('');
    expect(packet.signalment.birthDate).toBe('Not recorded');
    expect(packet.signalment.age).toBe('Not recorded');

    const noBreed = makeAnimal('vet-no-breed', { breed: '', variety: '' });
    const noBreedPacket = buildVetVisitPacket(noBreed, [], [], '2026-12-27');
    expect(noBreedPacket.signalment.breedVariety).toBe('Not recorded');

    const bcsLog = makeLog(noBreed.id, {
      id: 'bad-bcs',
      dateIso: '2026-12-20',
      type: 'Health Score / BCS',
      title: 'BCS check',
      bodyConditionScore: 0,
    });
    const badBcsPacket = buildVetVisitPacket(noBreed, [], [bcsLog], '2026-12-27');
    expect(badBcsPacket.signalment.bodyConditionScore).toBe('Not recorded');
    expect(badBcsPacket.careNotes[0].summary).toBe('BCS Not recorded');
  });

  it('defaults an unreadable BCS scale to 5 and falls back to today when the date is invalid', () => {
    const animal = makeAnimal('vet-scale', { name: 'Hazel' });
    const log = makeLog(animal.id, {
      id: 'bcs-five',
      dateIso: '2026-12-20',
      type: 'Health Score / BCS',
      title: 'BCS check',
      bodyConditionScore: 3,
    });
    const packet = buildVetVisitPacket(animal, [], [log], 'not-a-date');

    expect(packet.generatedDateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(packet.signalment.bodyConditionScore).toBe('3 / 5');
  });

  it('renders the workspace name, empty withdrawal sentence, and per-field Not recorded values', () => {
    const animal = makeAnimal('vet-render', {
      name: 'Hazel',
      tattoo: '',
      breed: '',
      variety: '',
      breederName: '',
      ownerName: '',
      status: '' as never,
      birthDateIso: '',
      weightGrams: 0,
    });
    const packet = buildVetVisitPacket(animal, [], [], '2026-12-27');
    const html = renderVetVisitPacketHtml(packet, { workspaceName: 'Maple Farm' });

    expect(html).toContain('<strong>Maple Farm</strong>');
    expect(html).toContain('None active as of Dec 27, 2026.');
    expect(html).toContain('<th scope="row">ID / Tattoo</th><td>Not recorded</td>');
    expect(html).toContain('<th scope="row">Status</th><td>Not recorded</td>');
    expect(html).toContain('Recent Weights (Up to 6)');
  });
});

