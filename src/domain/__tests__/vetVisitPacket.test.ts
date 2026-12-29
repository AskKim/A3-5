/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import type { CareLog } from '../models';
import {
  buildVetVisitPacket,
  buildVetVisitPacketFileName,
  renderVetVisitPacketHtml,
} from '@askkim/care-log/vetVisitPacket';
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
  });
});
