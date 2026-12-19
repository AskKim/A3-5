import { describe, expect, it } from 'vitest';
import {
  GC_ELIGIBLE_NEEDS_SHOW_MESSAGE,
  GRAND_CHAMPION_NEEDS_SHOW_MESSAGE,
  duplicateTattooMessage,
  futureBirthDateMessage,
  grandChampionEntryMessage,
  missingIdentityMessage,
  showLegsEntryMessage,
} from '../../../domain/models/animalEditorGuards';
import { recordDateRefusalMessage } from '../../../domain/models/helpers';

/**
 * The four refusals the owner set on 2026-12-12 after a breeder could save a birth date in 2030.
 * Each test fails if its rule comes back to silence.
 */
describe('the animal form refuses what a rabbit cannot be', () => {
  it('refuses a birth date in the future, and says so next to the field', () => {
    expect(futureBirthDateMessage('2030-01-01', '2026-12-12')).toBe(
      'Birth date cannot be in the future.'
    );
    expect(futureBirthDateMessage('2026-12-12', '2026-12-12')).toBeNull();
    expect(futureBirthDateMessage('2026-01-01', '2026-12-12')).toBeNull();
    expect(futureBirthDateMessage('', '2026-12-12')).toBeNull();
  });

  it('refuses a care or Bench date before the animal birth date or after today, and keeps good dates', () => {
    expect(recordDateRefusalMessage('2026-05-01', '2026-06-01', '2026-12-19')).toBe(
      "That date is before this animal's birth date of 2026-06-01. Pick a later date."
    );
    expect(recordDateRefusalMessage('2026-12-20', '2026-06-01', '2026-12-19')).toBe(
      'That date is after today. Pick a past date.'
    );
    expect(recordDateRefusalMessage('2026-06-01', '2026-06-01', '2026-12-19')).toBeNull();
    expect(recordDateRefusalMessage('2026-12-19', '2026-06-01', '2026-12-19')).toBeNull();
    expect(recordDateRefusalMessage('', '2026-06-01', '2026-12-19')).toBeNull();
  });

  it('names the blank fields instead of a silent no-op', () => {
    expect(missingIdentityMessage('', '')).toBe(
      'Enter a name for this animal before saving. An ear tattoo is optional and can be added later.'
    );
    expect(missingIdentityMessage('   ', 'T-1')).toBe('Enter a name for this animal before saving.');
    expect(missingIdentityMessage('Copper Creek Ruby Rose', '')).toBeNull();
  });

  it('warns about a duplicate tattoo and names the animal wearing it', () => {
    expect(duplicateTattooMessage('NZR-201', 'Copper Creek Firestorm')).toBe(
      'Tattoo NZR-201 is already used by Copper Creek Firestorm. Save anyway?'
    );
    expect(duplicateTattooMessage('  T-9  ', '')).toBe(
      'Tattoo T-9 is already used by another animal. Save anyway?'
    );
  });

  it('keeps the duplicate a warning, not a wall, so a reused number still saves', () => {
    const message = duplicateTattooMessage('NZR-201', 'Copper Creek Firestorm');
    expect(message).toMatch(/Save anyway\?$/);
    expect(message).not.toMatch(/cannot|must not/i);
  });

  it('refuses a Grand Champion number with no recorded show and judge', () => {
    expect(grandChampionEntryMessage('GC-20418', false)).toBe(
      'Record a show with a judge before adding a Grand Champion number.'
    );
    expect(GRAND_CHAMPION_NEEDS_SHOW_MESSAGE).toBe(
      'Record a show with a judge before adding a Grand Champion number.'
    );
    expect(grandChampionEntryMessage('GC-20418', true)).toBeNull();
    expect(grandChampionEntryMessage('', false)).toBeNull();
  });

  it('refuses a GC Eligible leg count with no recorded show and judge', () => {
    expect(showLegsEntryMessage('3', false)).toBe(
      'Record a show with a judge before claiming GC Eligible.'
    );
    expect(GC_ELIGIBLE_NEEDS_SHOW_MESSAGE).toBe(
      'Record a show with a judge before claiming GC Eligible.'
    );
    expect(showLegsEntryMessage('2', false)).toBeNull();
    expect(showLegsEntryMessage('3', true)).toBeNull();
    expect(showLegsEntryMessage('', false)).toBeNull();
  });
});
