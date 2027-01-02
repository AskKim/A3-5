// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species code rules — two or three letters, any case, and never shared.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for `calendarImportSettings`: normalisation, one-code-per-species, and the mutation helper
 * the species editor saves through.
 */
import { describe, expect, it } from 'vitest';
import {
  calendarImportFallbackSpecies,
  DEFAULT_CALENDAR_IMPORT_SETTINGS,
  normalizeCalendarImportSettings,
  normalizeSpeciesCalendarCode,
  speciesClaimingCode,
  speciesCodeFor,
  withSpeciesCalendarCode,
} from '../calendarImportSettings';

describe('normalizeSpeciesCalendarCode', () => {
  it('upper-cases whatever case the keeper typed', () => {
    expect(normalizeSpeciesCalendarCode('rab')).toBe('RAB');
    expect(normalizeSpeciesCalendarCode('Rab')).toBe('RAB');
    expect(normalizeSpeciesCalendarCode(' R.A.B ')).toBe('RAB');
  });

  it('accepts digits and the 2–3 character window only', () => {
    expect(normalizeSpeciesCalendarCode('r2')).toBe('R2');
    expect(normalizeSpeciesCalendarCode('R')).toBe('');
    expect(normalizeSpeciesCalendarCode('RABB')).toBe('');
    expect(normalizeSpeciesCalendarCode('   ')).toBe('');
    expect(normalizeSpeciesCalendarCode(undefined)).toBe('');
  });
});

describe('normalizeCalendarImportSettings', () => {
  it('returns the documented defaults for an older workspace', () => {
    expect(normalizeCalendarImportSettings(undefined)).toEqual(DEFAULT_CALENDAR_IMPORT_SETTINGS);
  });

  it('never lets two species share one code', () => {
    const settings = normalizeCalendarImportSettings({
      speciesCodes: { Rabbit: 'rab', Goat: 'RAB', Poultry: 'RAB' },
    });
    expect(settings.speciesCodes).toEqual({ Goat: 'RAB' });
    expect(speciesCodeFor(settings, 'Rabbit')).toBe('');
  });

  it('drops invalid codes instead of storing them', () => {
    const settings = normalizeCalendarImportSettings({
      speciesCodes: { Rabbit: 'R', Goat: 'goat', Poultry: 'P2' },
    });
    expect(settings.speciesCodes).toEqual({ Poultry: 'P2' });
  });

  it('leaves the no-code setting off unless a workspace turned it on', () => {
    expect(normalizeCalendarImportSettings(undefined)).toMatchObject({
      titlesHaveNoSpeciesCode: false,
      defaultSpeciesName: '',
    });
    expect(
      normalizeCalendarImportSettings({ titlesHaveNoSpeciesCode: 'yes', defaultSpeciesName: '  ' })
    ).toMatchObject({ titlesHaveNoSpeciesCode: false, defaultSpeciesName: '' });
    expect(
      normalizeCalendarImportSettings({ titlesHaveNoSpeciesCode: true, defaultSpeciesName: ' Rabbit ' })
    ).toMatchObject({ titlesHaveNoSpeciesCode: true, defaultSpeciesName: 'Rabbit' });
  });

  it('keeps the identifier field and pair order it understands and defaults the rest', () => {
    expect(
      normalizeCalendarImportSettings({ identifierField: 'tattoo', pairOrder: 'dam-first' })
    ).toMatchObject({ identifierField: 'tattoo', pairOrder: 'dam-first' });
    expect(
      normalizeCalendarImportSettings({ identifierField: 'nickname', pairOrder: 'sideways' })
    ).toMatchObject({ identifierField: 'name', pairOrder: 'either' });
  });
});

describe('calendarImportFallbackSpecies', () => {
  const on = normalizeCalendarImportSettings({ titlesHaveNoSpeciesCode: true });

  it('uses the only species even while the setting is off (T2-04a)', () => {
    expect(calendarImportFallbackSpecies(normalizeCalendarImportSettings({}), ['Rabbit'])).toBe('Rabbit');
  });

  it('answers nothing in a multi-species workspace while the setting is off', () => {
    expect(
      calendarImportFallbackSpecies(normalizeCalendarImportSettings({}), ['Rabbit', 'Goat'])
    ).toBe('');
  });

  it('uses the species the keeper picked, whatever its case', () => {
    const picked = normalizeCalendarImportSettings({
      titlesHaveNoSpeciesCode: true,
      defaultSpeciesName: 'goat',
    });
    expect(calendarImportFallbackSpecies(picked, ['Rabbit', 'Goat'])).toBe('Goat');
  });

  it('answers nothing when the picked species is gone', () => {
    const picked = normalizeCalendarImportSettings({
      titlesHaveNoSpeciesCode: true,
      defaultSpeciesName: 'Goat',
    });
    expect(calendarImportFallbackSpecies(picked, ['Rabbit', 'Sheep'])).toBe('');
  });
});

describe('species code lookups', () => {
  const settings = normalizeCalendarImportSettings({ speciesCodes: { Rabbit: 'RAB' } });

  it('finds a code by species name regardless of case', () => {
    expect(speciesCodeFor(settings, 'rabbit')).toBe('RAB');
    expect(speciesCodeFor(settings, 'RABBIT')).toBe('RAB');
    expect(speciesCodeFor(settings, 'Goat')).toBe('');
  });

  it('names the species already holding a code, ignoring the one being re-saved', () => {
    expect(speciesClaimingCode(settings, 'rab')).toBe('Rabbit');
    expect(speciesClaimingCode(settings, 'rab', 'Rabbit')).toBeNull();
    expect(speciesClaimingCode(settings, '')).toBeNull();
  });

  it('clears a code stored under another spelling of the same species', () => {
    // A workspace restored from a v1 backup stores `rabbit` while the editor saves `Rabbit`; the
    // reader is case-insensitive, so a write that is not loses the save on clear.
    const lower = normalizeCalendarImportSettings({ speciesCodes: { rabbit: 'RAB' } });
    expect(withSpeciesCalendarCode(lower, 'Rabbit', '').speciesCodes).toEqual({});
    expect(withSpeciesCalendarCode(lower, 'Rabbit', 'GOA').speciesCodes).toEqual({ Rabbit: 'GOA' });
    expect(speciesCodeFor(withSpeciesCalendarCode(lower, 'Rabbit', 'GOA'), 'rabbit')).toBe('GOA');
  });

  it('sets and clears a code through the helper the editor saves with', () => {
    const withGoat = withSpeciesCalendarCode(settings, 'Goat', 'g1');
    expect(withGoat.speciesCodes).toEqual({ Goat: 'G1', Rabbit: 'RAB' });
    expect(withSpeciesCalendarCode(withGoat, 'Goat', '').speciesCodes).toEqual({ Rabbit: 'RAB' });
  });
  it('keeps the existing code when the new one belongs to another species', () => {
    // Saving a code the page already marks *Used by Goat* used to delete Rabbit's own code and then
    // refuse the new one, so the keeper lost a code they never asked to clear.
    const coded = normalizeCalendarImportSettings({ speciesCodes: { Rabbit: 'RAB', Goat: 'GOA' } });
    const kept = { Rabbit: 'RAB', Goat: 'GOA' };
    expect(withSpeciesCalendarCode(coded, 'Rabbit', 'GOA').speciesCodes).toEqual(kept);
    expect(withSpeciesCalendarCode(coded, 'Rabbit', 'goa').speciesCodes).toEqual(kept);
    expect(withSpeciesCalendarCode(coded, 'Sheep', 'GOA').speciesCodes).toEqual(kept);
    expect(speciesCodeFor(withSpeciesCalendarCode(coded, 'Rabbit', 'G1'), 'Rabbit')).toBe('G1');
  });

});
