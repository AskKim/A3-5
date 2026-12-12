/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Two dates that cannot be true must be refused with one sentence a breeder can act on. These tests
 * fail if either sentence stops being produced, or if a possible date starts being refused.
 */
import { describe, expect, it } from 'vitest';
import {
  DUE_BEFORE_BRED_MESSAGE,
  KINDLING_BEFORE_BREEDING_MESSAGE,
  dueBeforeBredError,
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
