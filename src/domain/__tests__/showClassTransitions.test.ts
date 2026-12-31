/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/showClassTransitions.ts` (WO-110).
 */
import { describe, expect, it } from 'vitest';
import { makeAnimal } from './testFixtures';
import {
  computeShowClassTransitions,
  getUpcomingShowClassTransitions,
} from '../showClassTransitions';

describe('showClassTransitions (WO-110)', () => {
  it('returns transitions for a normal set, sorted by date', () => {
    const animals = [
      makeAnimal('a1', { name: 'Buck', birthDateIso: '2026-01-12', sex: 'Male' }),
      makeAnimal('a2', { name: 'Doe', birthDateIso: '2026-02-01', sex: 'Female' }),
    ];
    const result = getUpcomingShowClassTransitions(animals, '2026-01-01', 365);
    expect(result.length).toBeGreaterThan(0);
    // sorted by date
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].date <= result[i].date).toBe(true);
    }
    expect(result.some((t) => t.animalId === 'a1')).toBe(true);
    expect(result[0].message).toContain('ages out of');
  });

  it('includes a transition that falls today', () => {
    const animals = [makeAnimal('t1', { name: 'Buck', birthDateIso: '2026-01-12', sex: 'Male' })];
    const result = getUpcomingShowClassTransitions(animals, '2026-07-12', 0);
    expect(result.length).toBe(1);
    expect(result[0].date).toBe('2026-07-12');
    expect(result[0].message).toBe('Buck ages out of Junior on 2026-07-12');
  });

  it('excludes transitions already in the past', () => {
    const animals = [makeAnimal('p1', { name: 'Buck', birthDateIso: '2025-01-12', sex: 'Male' })];
    const result = getUpcomingShowClassTransitions(animals, '2026-07-12', 30);
    // the 6-month transition is long past; only future within window remain (8-month also past)
    expect(result.every((t) => t.date >= '2026-07-12')).toBe(true);
  });

  it('returns empty for an animal with no birth date', () => {
    const animals = [makeAnimal('n1', { name: 'Buck', birthDateIso: '', sex: 'Male' })];
    const result = getUpcomingShowClassTransitions(animals, '2026-07-12', 30);
    expect(result).toEqual([]);
  });

  it('returns empty for a bad date string', () => {
    const animals = [makeAnimal('b1', { name: 'Buck', birthDateIso: 'not-a-date', sex: 'Male' })];
    const result = getUpcomingShowClassTransitions(animals, '2026-07-12', 30);
    expect(result).toEqual([]);
  });

  it('returns empty for an empty list', () => {
    const result = getUpcomingShowClassTransitions([], '2026-07-12', 30);
    expect(result).toEqual([]);
  });

  it('never throws on malformed input', () => {
    expect(() => getUpcomingShowClassTransitions(null as unknown, '2026-07-12', 30)).not.toThrow();
    expect(() => getUpcomingShowClassTransitions(undefined as unknown, 'bad', 'x' as unknown)).not.toThrow();
  });

  it('computes per-animal transition dates', () => {
    const dates = computeShowClassTransitions('2026-01-12', 'Male');
    expect(Array.isArray(dates)).toBe(true);
    expect(dates).toContain('2026-07-12');
    expect(dates.juniorOutDate).toBe('2026-07-12');
  });
});
