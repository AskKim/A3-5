/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/showTableCard.ts` (WO-106).
 */
import { describe, expect, it } from 'vitest';
import { buildShowTableCard, type ShowTableEntryInput } from '../showTableCard';

function entry(overrides: Partial<ShowTableEntryInput> = {}): ShowTableEntryInput {
  return {
    animal: {
      earNumber: 'E-12',
      variety: 'Himalayan',
      sex: 'Doe',
      weightGrams: 4536,
      birthDateIso: '2026-01-01',
    },
    result: {
      classPlacement: '1st Sr. Doe',
      awards: ['BOB'],
      legsEarned: 1,
    },
    showDateIso: '2026-05-01',
    ...overrides,
  };
}

describe('buildShowTableCard', () => {
  it('builds the full card text with ear number, class, variety, sex, weight and placement', () => {
    const card = buildShowTableCard(entry());
    expect(card.earNumber).toBe('E-12');
    expect(card.className).toBe('Sr. Doe');
    expect(card.variety).toBe('Himalayan');
    expect(card.sex).toBe('Doe');
    expect(card.weightText).toBe('10 lb 0 oz');
    expect(card.placementState).toBe('bob');
    expect(card.placementLabel).toBe('Best of Breed (BOB)');
    expect(card.placementSymbol).toContain('BOB');
    expect(card.ageDays).toBe(120);
    expect(card.hasAnimal).toBe(true);
  });

  it('leaves the weight blank when the entry has no weight', () => {
    const card = buildShowTableCard(
      entry({ animal: { ...entry().animal, weightGrams: 0 } })
    );
    expect(card.weightText).toBe('');
    expect(card.earNumber).toBe('E-12');
  });

  it('leaves the class blank when the entry has no class', () => {
    const card = buildShowTableCard(entry({ result: { classPlacement: '', awards: [], legsEarned: 0 } }));
    expect(card.className).toBe('');
    expect(card.placementState).toBe('none');
    expect(card.placementLabel).toBe('No placement');
  });

  it('leaves the ear number blank when the entry has no ear number', () => {
    const card = buildShowTableCard(entry({ animal: { ...entry().animal, earNumber: '' } }));
    expect(card.earNumber).toBe('');
    expect(card.variety).toBe('Himalayan');
  });

  it('maps an unknown placement value to none and invents nothing', () => {
    const card = buildShowTableCard(
      entry({ result: { classPlacement: 'Honorable Mention', awards: [], legsEarned: 0 } })
    );
    expect(card.placementState).toBe('none');
    expect(card.className).toBe('');
  });

  it('ignores a bad date and keeps the card safe', () => {
    const card = buildShowTableCard(entry({ showDateIso: '2026-02-30' }));
    expect(card.ageDays).toBeNull();
    expect(card.earNumber).toBe('E-12');
    expect(card.placementState).toBe('bob');
  });

  it('handles a missing entry and a 2nd place with a leg', () => {
    expect(buildShowTableCard(null).placementState).toBe('none');
    const card = buildShowTableCard(
      entry({ result: { classPlacement: '2nd Jr. Buck', awards: [], legsEarned: 1 } })
    );
    expect(card.placementState).toBe('2nd');
    expect(card.className).toBe('Jr. Buck');
  });
});
