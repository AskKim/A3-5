import { describe, expect, it } from 'vitest';
import {
  duplicateTattooMessage,
  futureBirthDateMessage,
  missingIdentityMessage,
} from '../../../domain/models/animalEditorGuards';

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
});
