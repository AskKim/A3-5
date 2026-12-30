/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import type { CareLog } from '../models';
import { makeAnimal } from './testFixtures';
import {
  evaluateShowEntryPreflight,
  isShowEntryReady,
} from '../showEntryCheck';

const TS = '2026-12-01T00:00:00.000Z';

function makeLog(animalId: string, overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'log-1',
    species: 'Rabbit',
    animalId,
    dateIso: '2026-12-20',
    type: 'Weight Check',
    title: 'Weight Check',
    weightGrams: 4000,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

describe('WO-88 showEntryCheck', () => {
  it('returns no blockers for a clean entered string', () => {
    const animal = makeAnimal('a1', { tattoo: 'E1', variety: 'Red', sex: 'Female', weightGrams: 4000 });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a1'],
      careLogs: [makeLog('a1')],
      todayIso: '2026-12-27',
    });
    expect(result.hasBlockers).toBe(false);
    expect(result.blockers).toHaveLength(0);
    expect(result.readyCount).toBe(1);
    expect(result.totalCount).toBe(1);
    expect(isShowEntryReady(result)).toBe(true);
  });

  it('flags missing ear #, variety and sex', () => {
    const animal = makeAnimal('a2', { tattoo: '', variety: '', sex: 'Unknown', weightGrams: 0 });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a2'],
      careLogs: [],
      todayIso: '2026-12-27',
    });
    const reasons = result.blockers.map((b) => b.reason);
    expect(reasons).toContain('missing-ear-number');
    expect(reasons).toContain('missing-variety');
    expect(reasons).toContain('missing-sex');
    expect(reasons).toContain('no-recent-weight');
    expect(result.readyCount).toBe(0);
  });

  it('flags an active withdrawal hold', () => {
    const animal = makeAnimal('a3', { tattoo: 'E3', variety: 'Blue', sex: 'Male', weightGrams: 4000 });
    const holdLog = makeLog('a3', {
      id: 'hold',
      type: 'Health / Vet',
      weightGrams: 0,
      medicationName: 'Ivermectin',
      withdrawalDays: 10,
      withdrawalClearDateIso: '2026-12-31',
      dateIso: '2026-12-20',
    });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a3'],
      careLogs: [holdLog],
      todayIso: '2026-12-27',
      showDateIso: '2026-12-28',
    });
    expect(result.blockers.some((b) => b.reason === 'active-withdrawal-hold')).toBe(true);
  });

  it('does not flag a cleared withdrawal (clear date on or before reference)', () => {
    const animal = makeAnimal('a4', { tattoo: 'E4', variety: 'Blue', sex: 'Male', weightGrams: 4000 });
    const clearedLog = makeLog('a4', {
      id: 'cleared',
      type: 'Health / Vet',
      weightGrams: 0,
      medicationName: 'Ivermectin',
      withdrawalDays: 1,
      withdrawalClearDateIso: '2026-12-20',
      dateIso: '2026-12-10',
    });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a4'],
      careLogs: [clearedLog],
      todayIso: '2026-12-27',
    });
    expect(result.blockers.some((b) => b.reason === 'active-withdrawal-hold')).toBe(false);
  });

  it('flags no recent weight when the only weight log is older than the window', () => {
    const animal = makeAnimal('a5', { tattoo: 'E5', variety: 'Red', sex: 'Female', weightGrams: 0 });
    const oldLog = makeLog('a5', {
      id: 'old-w',
      dateIso: '2025-01-01',
      weightGrams: 4000,
    });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a5'],
      careLogs: [oldLog],
      todayIso: '2026-12-27',
      recentWeightWindowDays: 180,
    });
    expect(result.blockers.some((b) => b.reason === 'no-recent-weight')).toBe(true);
  });

  it('accepts a recent weight log within the window', () => {
    const animal = makeAnimal('a6', { tattoo: 'E6', variety: 'Red', sex: 'Female', weightGrams: 0 });
    const recentLog = makeLog('a6', {
      id: 'recent-w',
      dateIso: '2026-12-20',
      weightGrams: 4000,
    });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a6'],
      careLogs: [recentLog],
      todayIso: '2026-12-27',
    });
    expect(result.blockers.some((b) => b.reason === 'no-recent-weight')).toBe(false);
  });

  it('ignores future-dated weight logs', () => {
    const animal = makeAnimal('a7', { tattoo: 'E7', variety: 'Red', sex: 'Female', weightGrams: 0 });
    const futureLog = makeLog('a7', {
      id: 'future-w',
      dateIso: '2027-01-01',
      weightGrams: 4000,
    });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a7'],
      careLogs: [futureLog],
      todayIso: '2026-12-27',
    });
    expect(result.blockers.some((b) => b.reason === 'no-recent-weight')).toBe(true);
  });

  it('is empty-state safe: no animals, no ids, invalid inputs', () => {
    const result = evaluateShowEntryPreflight({
      animals: [],
      enteredAnimalIds: [],
      careLogs: [],
      todayIso: 'not-a-date',
    });
    expect(result.blockers).toEqual([]);
    expect(result.totalCount).toBe(0);
    expect(result.readyCount).toBe(0);
    expect(result.hasBlockers).toBe(false);

    const result2 = evaluateShowEntryPreflight(null as unknown as Parameters<typeof evaluateShowEntryPreflight>[0]);
    expect(result2.blockers).toEqual([]);
  });

  it('dedups entered ids and skips unknown animals', () => {
    const animal = makeAnimal('a8', { tattoo: 'E8', variety: 'Red', sex: 'Female', weightGrams: 4000 });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a8', 'a8', 'missing-id'],
      careLogs: [makeLog('a8')],
      todayIso: '2026-12-27',
    });
    expect(result.totalCount).toBe(1);
  });

  it('uses show date as reference when provided for recent weight', () => {
    const animal = makeAnimal('a9', { tattoo: 'E9', variety: 'Red', sex: 'Female', weightGrams: 0 });
    const log = makeLog('a9', { id: 'w', dateIso: '2026-11-01', weightGrams: 4000 });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a9'],
      careLogs: [log],
      todayIso: '2026-12-27',
      showDateIso: '2026-11-15',
      recentWeightWindowDays: 30,
    });
    // log is 14 days before show date -> within 30 days
    expect(result.blockers.some((b) => b.reason === 'no-recent-weight')).toBe(false);
  });

  it('emits one blocker per condition per animal', () => {
    const animal = makeAnimal('a10', { tattoo: '', variety: '', sex: 'Unknown', weightGrams: 0 });
    const result = evaluateShowEntryPreflight({
      animals: [animal],
      enteredAnimalIds: ['a10'],
      careLogs: [],
      todayIso: '2026-12-27',
    });
    const forAnimal = result.blockers.filter((b) => b.animalId === 'a10');
    expect(forAnimal.length).toBe(4);
  });
});
