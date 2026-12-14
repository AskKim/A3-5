// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calendar-title grammar — "RAB - bred Buck x Dam", however it was typed or
 * dictated — and everything the importer refuses to guess.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for `matchCalendarEvents`: the tolerant verb and separator set, species-code resolution,
 * the three identifier modes, the two pair orders and the sex tie-breaker, suggestions for near
 * misses, and the rule that no event is ever dropped.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyAnimal, PREDEFINED_SPECIES_PRESETS, type SpeciesProfile } from '../models';
import {
  calendarTitleBreedingStatus,
  matchCalendarEvents,
  parseCalendarEventTitle,
} from '../calendarImportMatching';

function species(name: string): SpeciesProfile {
  return { ...PREDEFINED_SPECIES_PRESETS[0], id: `species-${name}`, name } as SpeciesProfile;
}

const profiles = [species('Rabbit'), species('Goat')];

const buck = createEmptyAnimal({
  id: 'a-buck',
  name: 'Copper Creek Buck',
  species: 'Rabbit',
  sex: 'Male',
});
const doe = createEmptyAnimal({
  id: 'a-doe',
  name: 'Daisy',
  species: 'Rabbit',
  sex: 'Female',
});
const tattooBuck = { ...buck, id: 'a-buck-t', tattoo: 'B12' };
const tattooDoe = { ...doe, id: 'a-doe-t', tattoo: 'D34' };
const animals = [buck, doe, tattooBuck, tattooDoe];

const settings = {
  speciesCodes: { Rabbit: 'RAB', Goat: 'GOA' },
  identifierField: 'name' as const,
  pairOrder: 'either' as const,
};

function run(summary: string, overrides: Record<string, unknown> = {}) {
  const rows = matchCalendarEvents({
    events: [{ eventId: 'e1', summary, dateIso: '2026-12-03' }],
    speciesProfiles: profiles,
    animals,
    settings: { ...settings, ...overrides },
  });
  return rows[0];
}

describe('parseCalendarEventTitle', () => {
  it('reads the code, both animals and the verb however it was written', () => {
    expect(parseCalendarEventTitle('RAB - bred Buck x Dam')).toEqual({
      code: 'RAB',
      sireQuery: 'Buck',
      damQuery: 'Dam',
    });
    expect(parseCalendarEventTitle('rab - bread Buck × Dam')).toEqual({
      code: 'RAB',
      sireQuery: 'Buck',
      damQuery: 'Dam',
    });
    expect(parseCalendarEventTitle('RAB: Buck cross Dam')).toEqual({
      code: 'RAB',
      sireQuery: 'Buck',
      damQuery: 'Dam',
    });
  });

  it('refuses a title with no pairing to read', () => {
    expect(parseCalendarEventTitle('RAB - weigh the kits')).toBeNull();
    expect(parseCalendarEventTitle('Vet visit')).toBeNull();
    expect(parseCalendarEventTitle('')).toBeNull();
  });
});

describe('calendarTitleBreedingStatus', () => {
  it('says Bred when the title says it happened, however it was dictated', () => {
    expect(calendarTitleBreedingStatus('RAB - bred Buck x Dam')).toBe('Bred');
    expect(calendarTitleBreedingStatus('rab - bread Buck x Dam')).toBe('Bred');
    expect(calendarTitleBreedingStatus('RAB - covered Buck x Dam')).toBe('Bred');
    expect(calendarTitleBreedingStatus('Due - Buck x Dam')).toBe('Bred');
  });

  it('keeps a pairing written without a verb a plan, not a fact', () => {
    expect(calendarTitleBreedingStatus('RAB: Buck cross Dam')).toBe('Planned');
  });
});

describe('titles with no species code', () => {
  const noCode = {
    ...settings,
    titlesHaveNoSpeciesCode: true,
    defaultSpeciesName: 'Rabbit',
  };

  function runNoCode(
    summary: string,
    overrides: Record<string, unknown> = {},
    speciesProfiles: SpeciesProfile[] = profiles
  ) {
    const rows = matchCalendarEvents({
      events: [{ eventId: 'e1', summary, dateIso: '2026-12-03' }],
      speciesProfiles,
      animals,
      settings: { ...noCode, ...overrides },
    });
    return rows[0];
  }

  it('reads the first word as the pairing verb, however it was dictated', () => {
    for (const title of [
      'Bred - Copper Creek Buck x Daisy',
      'bred Copper Creek Buck x Daisy',
      'bread Copper Creek Buck x Daisy',
      'breed Copper Creek Buck x Daisy',
    ]) {
      const row = runNoCode(title);
      expect(row.status).toBe('matched');
      expect(row.speciesCode).toBe('');
      expect(row.speciesName).toBe('Rabbit');
      expect(row.sireId).toBe(buck.id);
      expect(row.damId).toBe(doe.id);
    }
  });

  it('pre-picks the only species in the herd', () => {
    const row = runNoCode(
      'Bred - Copper Creek Buck x Daisy',
      { defaultSpeciesName: '' },
      [species('Rabbit')]
    );
    expect(row.speciesName).toBe('Rabbit');
  });

  it('reads a Due title as a due date, not a bred date', () => {
    const due = runNoCode('Due - Copper Creek Buck x Daisy');
    expect(due.status).toBe('matched');
    expect(due.dateKind).toBe('due');
    expect(runNoCode('Bred - Copper Creek Buck x Daisy').dateKind).toBe('bred');
  });

  it('uses the picked species for an unassigned code too', () => {
    const row = runNoCode('ZZZ - bred Copper Creek Buck x Daisy');
    expect(row.status).toBe('matched');
    expect(row.speciesName).toBe('Rabbit');
  });

  it('keeps a no-code title species-unknown while the setting is off', () => {
    const rows = matchCalendarEvents({
      events: [{ eventId: 'e1', summary: 'Bred - Copper Creek Buck x Daisy', dateIso: '2026-12-03' }],
      speciesProfiles: profiles,
      animals,
      settings: { ...settings, titlesHaveNoSpeciesCode: false },
    });
    expect(rows[0].status).toBe('species-unknown');
    expect(rows[0].note).toContain('no species code');
    expect(rows[0].summary).toBe('Bred - Copper Creek Buck x Daisy');
  });
});

describe('matchCalendarEvents', () => {
  it('matches a pairing with the code in any case and "bred" misspelled', () => {
    const row = run('rab - bread Copper Creek Buck x Daisy');
    expect(row.status).toBe('matched');
    expect(row.speciesName).toBe('Rabbit');
    expect(row.sireId).toBe(buck.id);
    expect(row.damId).toBe(doe.id);
  });

  it('swaps the sides when only the sexes make sense the other way round', () => {
    const row = run('RAB - bred Daisy x Copper Creek Buck');
    expect(row.status).toBe('matched');
    expect(row.sireId).toBe(buck.id);
    expect(row.damId).toBe(doe.id);
    expect(row.sexResolvedOrder).toBe(true);
  });

  it('honours an explicit dam-first order even when the sexes agree with it', () => {
    const row = run('RAB - bred Copper Creek Buck x Daisy', { pairOrder: 'dam-first' });
    expect(row.sireId).toBe(doe.id);
    expect(row.damId).toBe(buck.id);
  });

  it('keeps an unmatched animal and suggests the closest name', () => {
    const row = run('RAB - bred Copper Creek Buck x Dasey');
    expect(row.status).toBe('animal-unmatched');
    expect(row.sireId).toBe(buck.id);
    expect(row.damId).toBe('');
    expect(row.damSuggestionId).toBe(doe.id);
    expect(row.note).toContain('dam "Dasey"');
  });

  it('reports an unassigned code without losing the entry', () => {
    const row = run('XYZ - bred A x B');
    expect(row.status).toBe('species-unknown');
    expect(row.speciesCode).toBe('XYZ');
    expect(row.note).toContain('not assigned');
  });

  it('reports a title it cannot read as unparsed rather than dropping it', () => {
    const row = run('RAB - weigh the kits');
    expect(row.status).toBe('unparsed');
    expect(row.summary).toBe('RAB - weigh the kits');
  });

  it('matches on tattoo when the keeper chose numbers', () => {
    const row = run('RAB - bred B12 x D34', { identifierField: 'tattoo' });
    expect(row.status).toBe('matched');
    expect(row.sireId).toBe('a-buck-t');
    expect(row.damId).toBe('a-doe-t');
  });

  it('will not match an archived animal', () => {
    const archived = [{ ...buck, archived: true }, doe];
    const rows = matchCalendarEvents({
      events: [{ eventId: 'e1', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '' }],
      speciesProfiles: profiles,
      animals: archived,
      settings,
    });
    expect(rows[0].status).toBe('animal-unmatched');
    expect(rows[0].sireId).toBe('');
  });

  it('never matches an animal from another species', () => {
    const goatBuck = createEmptyAnimal({
      id: 'g-buck',
      name: 'Copper Creek Buck',
      species: 'Goat',
      sex: 'Male',
    });
    const rows = matchCalendarEvents({
      events: [{ eventId: 'e1', summary: 'GOA - bred Copper Creek Buck x Daisy', dateIso: '' }],
      speciesProfiles: profiles,
      animals: [buck, doe, goatBuck],
      settings,
    });
    expect(rows[0].status).toBe('animal-unmatched');
    // A suggestion never crosses a species boundary: the Goat animal is not offered for a Rabbit row.
    expect(rows[0].sireSuggestionId).toBe('');
  });

  it('returns one row per event, in calendar order', () => {
    const rows = matchCalendarEvents({
      events: [
        { eventId: 'e1', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2026-12-03' },
        { eventId: 'e2', summary: 'Vet visit', dateIso: '2026-12-04' },
      ],
      speciesProfiles: profiles,
      animals,
      settings,
    });
    expect(rows.map((row) => row.eventId)).toEqual(['e1', 'e2']);
    expect(rows.map((row) => row.status)).toEqual(['matched', 'unparsed']);
  });
});
