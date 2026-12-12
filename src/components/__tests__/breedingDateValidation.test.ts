/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Dates that cannot be true must be refused with one sentence a breeder can act on, and every writer
 * must ask the same one check. These tests fail if a sentence stops being produced, if the shared
 * check stops covering a case, or if a possible date starts being refused.
 */
import { describe, expect, it } from 'vitest';
import {
  BREEDING_DATE_MISSING_MESSAGE,
  DUE_BEFORE_BRED_MESSAGE,
  DUE_BEFORE_KINDLING_MESSAGE,
  KINDLING_BEFORE_BREEDING_MESSAGE,
  breedingDateImpossibility,
  dueBeforeBredError,
  dueDateImpossibility,
  isDueDatePossible,
  isIsoDateBefore,
  kindlingBeforeBreedingError,
} from '../../domain/models/breedingDateRules';

describe('breeding date rules', () => {
  it('refuses a kindling dated before the breeding, with the words the screen shows', () => {
    expect(kindlingBeforeBreedingError('2026-11-13', '2026-01-01')).toBe(
      'Kindling cannot come before the breeding date.'
    );
    expect(KINDLING_BEFORE_BREEDING_MESSAGE).toBe('Kindling cannot come before the breeding date.');
  });

  it('refuses a due date dated before the bred date, with the words the screen shows', () => {
    expect(dueBeforeBredError('2026-11-13', '2026-10-01')).toBe(
      'Due date cannot come before the bred date.'
    );
    expect(DUE_BEFORE_BRED_MESSAGE).toBe('Due date cannot come before the bred date.');
  });

  it('still allows a later date, the same day, and an empty one', () => {
    expect(kindlingBeforeBreedingError('2026-11-13', '2026-12-12')).toBeNull();
    expect(kindlingBeforeBreedingError('2026-11-13', '2026-11-13')).toBeNull();
    expect(kindlingBeforeBreedingError('2026-11-13', '')).toBeNull();
    expect(dueBeforeBredError('2026-11-13', '2026-12-14')).toBeNull();
    expect(isIsoDateBefore('2026-01-01', '2026-11-13')).toBe(true);
    expect(isIsoDateBefore('not-a-date', '2026-11-13')).toBe(false);
  });
});

describe('the one shared check every writer asks', () => {
  it('names a kindling before the breeding first, because the breeding date is the foundation', () => {
    expect(
      breedingDateImpossibility({
        bredIso: '2026-11-13',
        kindlingIso: '2026-01-01',
        dueIso: '2026-06-01',
      })
    ).toBe('Kindling cannot come before the breeding date.');
  });

  it('refuses a due date before the breeding, whoever typed or computed it', () => {
    expect(breedingDateImpossibility({ bredIso: '2026-11-13', dueIso: '2026-10-01' })).toBe(
      'Due date cannot come before the bred date.'
    );
    expect(dueDateImpossibility({ bredIso: '2026-11-13', dueIso: '2026-10-01' })).toBe(
      'Due date cannot come before the bred date.'
    );
    expect(isDueDatePossible({ bredIso: '2026-11-13', dueIso: '2026-10-01' })).toBe(false);
  });

  it('refuses a due date before a kindling already on the record', () => {
    expect(
      breedingDateImpossibility({
        bredIso: '2026-11-13',
        kindlingIso: '2026-12-12',
        dueIso: '2026-12-01',
      })
    ).toBe('Due date cannot come before the kindling.');
    expect(DUE_BEFORE_KINDLING_MESSAGE).toBe('Due date cannot come before the kindling.');
  });

  it('says the breeding date is missing when a due date has nothing to measure against', () => {
    expect(breedingDateImpossibility({ bredIso: '', dueIso: '2026-12-01' })).toBe(
      'Add the breeding date before a due date can be shown.'
    );
    expect(BREEDING_DATE_MISSING_MESSAGE).toBe(
      'Add the breeding date before a due date can be shown.'
    );
    // No due date is not a problem: a pairing simply has none yet.
    expect(breedingDateImpossibility({ bredIso: '2026-11-13', dueIso: '' })).toBeNull();
  });

  it('passes a real later due date, and a due date after the kindling it follows', () => {
    expect(
      breedingDateImpossibility({
        bredIso: '2026-11-13',
        kindlingIso: '2026-12-12',
        dueIso: '2026-12-14',
      })
    ).toBeNull();
    expect(isDueDatePossible({ bredIso: '2026-11-13', dueIso: '2026-12-14' })).toBe(true);
  });
});
