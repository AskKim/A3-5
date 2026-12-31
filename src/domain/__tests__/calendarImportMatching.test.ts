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
  calendarImportDateWindowPreset,
  calendarTitleBreedingStatus,
  countCalendarImportEventsLeftOut,
  isCalendarImportDateInWindow,
  matchCalendarEvents,
  parseCalendarEventTitle,
} from '../calendarImportMatching';
import { defaultCalendarImportChoice } from '../calendarImportApply';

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

  it('reads an unprefixed Bred or Due title, and refuses one with extra words around x', () => {
    expect(parseCalendarEventTitle('Bred - Daisy x Buck')).toEqual({
      code: '',
      sireQuery: 'Daisy',
      damQuery: 'Buck',
    });
    expect(parseCalendarEventTitle('due -  Daisy   X   Buck')).toEqual({
      code: '',
      sireQuery: 'Daisy',
      damQuery: 'Buck',
    });
    // Without a prefix only one standalone x between two names counts; cross/to/with does not.
    expect(parseCalendarEventTitle('Bred - Daisy cross Buck')).toBeNull();
    expect(parseCalendarEventTitle('Bred - Daisy x Buck x extra')).toBeNull();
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
    expect(calendarTitleBreedingStatus('RAB - mated Buck x Dam')).toBe('Bred');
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

  it('settles a no-code title from the herd even while the setting is off', () => {
    // Kim's ruling of 2026-12-14 (CAL-UNPREFIXED-1): an unprefixed Bred line works without the
    // setting when both names agree on one species; a name that matches nothing stays skipped.
    const rows = matchCalendarEvents({
      events: [
        { eventId: 'e1', summary: 'Bred - Copper Creek Buck x Daisy', dateIso: '2026-12-03' },
        { eventId: 'e2', summary: 'Bred - Copper Creek Buck x Dasey', dateIso: '2026-12-04' },
      ],
      speciesProfiles: profiles,
      animals,
      settings: { ...settings, titlesHaveNoSpeciesCode: false },
    });
    expect(rows[0].status).toBe('matched');
    expect(rows[0].speciesName).toBe('Rabbit');
    expect(rows[0].summary).toBe('Bred - Copper Creek Buck x Daisy');
    expect(rows[1].status).toBe('animal-unmatched');
    expect(rows[1].speciesName).toBe('Rabbit');
    expect(rows[1].note).toContain('Dasey');
  });
});

describe('CAL-UNPREFIXED-1 — Kim\u2019s own Bred and Due titles with no species prefix', () => {
  const goatDoe = createEmptyAnimal({
    id: 'g-doe',
    name: 'Willow',
    species: 'Goat',
    sex: 'Female',
  });
  const goatDaisy = createEmptyAnimal({
    id: 'g-daisy',
    name: 'Daisy',
    species: 'Goat',
    sex: 'Female',
  });

  function runDefault(
    summary: string,
    herd = animals,
    overrides: Record<string, unknown> = {}
  ) {
    const rows = matchCalendarEvents({
      events: [{ eventId: 'e1', summary, dateIso: '2026-12-03' }],
      speciesProfiles: profiles,
      animals: herd,
      settings: { ...settings, titlesHaveNoSpeciesCode: false, ...overrides },
    });
    return rows[0];
  }

  it('reads Bred and Due without a prefix, settling the species from the two animals', () => {
    const bred = runDefault('Bred - Copper Creek Buck x Daisy');
    expect(bred.status).toBe('matched');
    expect(bred.speciesCode).toBe('');
    expect(bred.speciesName).toBe('Rabbit');
    expect(bred.sireId).toBe(buck.id);
    expect(bred.damId).toBe(doe.id);
    expect(bred.dateKind).toBe('bred');

    const lower = runDefault('bred -  Copper Creek Buck   x   Daisy');
    expect(lower.status).toBe('matched');
    expect(lower.sireId).toBe(buck.id);
    expect(lower.damId).toBe(doe.id);

    const upper = runDefault('BRED - Copper Creek Buck X Daisy');
    expect(upper.status).toBe('matched');
    expect(upper.speciesName).toBe('Rabbit');

    const due = runDefault('Due - Copper Creek Buck x Daisy');
    expect(due.status).toBe('matched');
    expect(due.speciesName).toBe('Rabbit');
    expect(due.dateKind).toBe('due');
    expect(calendarTitleBreedingStatus('Due - Copper Creek Buck x Daisy')).toBe('Bred');
  });

  it('settles the species from the one name that matches and leaves the other for the keeper', () => {
    const row = runDefault('Bred - Copper Creek Buck x Dasey');
    expect(row.status).toBe('animal-unmatched');
    expect(row.speciesName).toBe('Rabbit');
    expect(row.skipKind).toBe('animals-not-in-herd');
    expect(row.note).toContain('Dasey');
    expect(defaultCalendarImportChoice(row)).toBe('herd');
  });

  it('keeps a no-prefix title skipped when neither name matches and no fallback species is chosen', () => {
    const row = runDefault('Bred - Brand New A x Brand New B');
    expect(row.status).toBe('species-unknown');
    expect(row.speciesName).toBe('');
    expect(row.skipKind).toBe('species-not-settled');
    expect(defaultCalendarImportChoice(row)).toBe('skip');
  });

  it('keeps a no-prefix title skipped when its names belong to two species', () => {
    const row = runDefault('Bred - Copper Creek Buck x Willow', [...animals, goatDoe]);
    expect(row.status).toBe('species-unknown');
    expect(row.skipKind).toBe('two-species');
    expect(row.note).toContain('Rabbit');
    expect(row.note).toContain('Goat');

    const sharedName = runDefault('Due - Daisy x Copper Creek Buck', [...animals, goatDaisy]);
    expect(sharedName.status).toBe('species-unknown');
    expect(sharedName.skipKind).toBe('two-species');
    expect(sharedName.note).toContain('more than one species');
  });

  it('keeps Kim\u2019s non-pairing calendar titles skipped, not imported as tasks', () => {
    for (const title of [
      'T057 - Kindled (Jake)',
      'Rabbit Show - Anytown, ST',
      'Show - Sampleton, ST (Double)',
    ]) {
      const row = runDefault(title);
      expect(row.status).toBe('unparsed');
      expect(row.skipKind).toBe('not-a-pairing');
    }
  });
});

describe('CAL-UNPREFIXED-1 — real-export title shapes with stand-in names', () => {
  const standInBuck = createEmptyAnimal({
    id: 's-buck',
    name: 'Clover #2',
    species: 'Rabbit',
    sex: 'Male',
  });
  const standInDoe = createEmptyAnimal({
    id: 's-doe',
    name: 'Bright Star 3',
    species: 'Rabbit',
    sex: 'Female',
  });
  const herd = [standInBuck, standInDoe];
  const standInSettings = { ...settings, titlesHaveNoSpeciesCode: false };

  function runStandIn(summary: string, overrideHerd = herd) {
    return matchCalendarEvents({
      events: [{ eventId: 'e1', summary, dateIso: '2026-12-03' }],
      speciesProfiles: profiles,
      animals: overrideHerd,
      settings: standInSettings,
    })[0];
  }

  it('reads mixed-case prefixes, a capital X and punctuation in the names', () => {
    for (const [summary, dateKind] of [
      ['bReD - Clover #2 x Bright Star 3', 'bred'],
      ['dUe - Clover #2 X Bright Star 3', 'due'],
    ] as const) {
      const row = runStandIn(summary);
      expect(row.status).toBe('matched');
      expect(row.sireId).toBe(standInBuck.id);
      expect(row.damId).toBe(standInDoe.id);
      expect(row.dateKind).toBe(dateKind);
    }
  });

  it('reads a Bred or Due pairing behind a date prefix', () => {
    expect(parseCalendarEventTitle('11/22 Bred - Clover #2 x Bright Star 3')).toEqual({
      code: '',
      sireQuery: 'Clover #2',
      damQuery: 'Bright Star 3',
    });
    const row = runStandIn('11/22 Bred - Clover #2 x Bright Star 3');
    expect(row.status).toBe('matched');
    expect(row.sireId).toBe(standInBuck.id);
    expect(row.damId).toBe(standInDoe.id);
    expect(row.dateKind).toBe('bred');
  });

  it('reads a pairing behind a leading note that says when to breed', () => {
    expect(parseCalendarEventTitle('(Hope To Breed Today) Clover #2 x Bright Star 3')).toEqual({
      code: '',
      sireQuery: 'Clover #2',
      damQuery: 'Bright Star 3',
    });
    const row = runStandIn('(Hope To Breed Today) Clover #2 x Bright Star 3');
    expect(row.status).toBe('matched');
    expect(row.sireId).toBe(standInBuck.id);
    expect(row.damId).toBe(standInDoe.id);
  });

  it('settles the species from the one name that matches when a date-prefixed title is missing the other', () => {
    const row = runStandIn('11/22 Bred - Clover #2 x Missing Name');
    expect(row.status).toBe('animal-unmatched');
    expect(row.speciesName).toBe('Rabbit');
    expect(row.note).toContain('Missing Name');
    expect(defaultCalendarImportChoice(row)).toBe('herd');
  });

  it('does not read a Box label as a species code or a pairing', () => {
    expect(parseCalendarEventTitle('Box - Clover #2 x Bright Star 3')).toBeNull();
    const row = runStandIn('Box - Clover #2 x Bright Star 3');
    expect(row.status).toBe('unparsed');
    expect(row.skipKind).toBe('not-a-pairing');
  });
});

describe('CAL-BRED-DUE-1 — Kim’s old-style Bred/Due titles and missing animals', () => {
  const fallback = {
    ...settings,
    titlesHaveNoSpeciesCode: true,
    defaultSpeciesName: 'Rabbit',
  };
  function runTitle(summary: string, overrides: Record<string, unknown> = {}) {
    return matchCalendarEvents({
      events: [{ eventId: 'e1', summary, dateIso: '2026-12-03' }],
      speciesProfiles: profiles,
      animals: [],
      settings: { ...fallback, ...overrides },
    })[0];
  }

  it('reads dam - Bred/Due (sire) titles into the right parents', () => {
    expect(parseCalendarEventTitle('Paprika - Bred (T817)')).toEqual({
      code: '',
      sireQuery: 'T817',
      damQuery: 'Paprika',
      parentsInRoleOrder: true,
    });
    expect(parseCalendarEventTitle('T033 - Due (Jake)')).toEqual({
      code: '',
      sireQuery: 'Jake',
      damQuery: 'T033',
      parentsInRoleOrder: true,
    });
    expect(runTitle('Paprika - Bred (T817)').dateKind).toBe('bred');
    expect(runTitle('T033 - Due (Jake)').dateKind).toBe('due');
    expect(calendarTitleBreedingStatus('T033 - Due (Jake)')).toBe('Bred');
  });

  it('reads Bred - dam (sire) and a no-dash doe bred (sire) title', () => {
    expect(parseCalendarEventTitle('Bred - K768 (Cooper)')).toEqual({
      code: '',
      sireQuery: 'Cooper',
      damQuery: 'K768',
      parentsInRoleOrder: true,
    });
    expect(parseCalendarEventTitle('Due - K768 ( Cooper)')).toEqual({
      code: '',
      sireQuery: 'Cooper',
      damQuery: 'K768',
      parentsInRoleOrder: true,
    });
    expect(parseCalendarEventTitle('Klindt doe bred (K711)')).toEqual({
      code: '',
      sireQuery: 'K711',
      damQuery: 'Klindt doe',
      parentsInRoleOrder: true,
    });
    expect(runTitle('Due - K768 ( Cooper)').dateKind).toBe('due');
  });

  it('keeps a Kindled title out of the pairing rows', () => {
    expect(parseCalendarEventTitle('T057 - Kindled (Jake)')).toBeNull();
    const row = runTitle('T057 - Kindled (Jake)');
    expect(row.status).toBe('unparsed');
    expect(row.skipKind).toBe('not-a-pairing');
  });

  it('makes a missing-animal row with a settled species ready to create, in dam-first order', () => {
    const bred = runTitle('Bred - B271 x B478');
    expect(bred.status).toBe('animal-unmatched');
    expect(bred.speciesName).toBe('Rabbit');
    expect(bred.sireQuery).toBe('B478');
    expect(bred.damQuery).toBe('B271');
    expect(defaultCalendarImportChoice(bred)).toBe('create');

    const due = runTitle('Due - B271 x B478');
    expect(due.dateKind).toBe('due');
    expect(due.status).toBe('animal-unmatched');
    expect(due.speciesName).toBe('Rabbit');
    expect(due.sireQuery).toBe('B478');
    expect(due.damQuery).toBe('B271');
    expect(defaultCalendarImportChoice(due)).toBe('create');

    const oldStyle = runTitle('Paprika - Bred (T817)');
    expect(oldStyle.status).toBe('animal-unmatched');
    expect(oldStyle.speciesName).toBe('Rabbit');
    expect(oldStyle.sireQuery).toBe('T817');
    expect(oldStyle.damQuery).toBe('Paprika');
    expect(defaultCalendarImportChoice(oldStyle)).toBe('create');
  });

  it('never offers to create an animal for a ? placeholder parent', () => {
    for (const title of ['Bred - ? Doe x B478', 'Bred -? Doe x B478', 'Bred - B405 x ?']) {
      const row = runTitle(title);
      expect(row.status).toBe('animal-unmatched');
      expect(row.skipKind).toBe('unknown-parent');
      expect(row.note).toContain('unknown parent');
      expect(defaultCalendarImportChoice(row)).toBe('skip');
    }
  });
});

describe('calendar import date window', () => {
  it('builds the default 4-month back / 3-month ahead and the wider 12-month back / 3-month ahead windows', () => {
    expect(calendarImportDateWindowPreset('recent', '2026-12-16')).toEqual({
      fromIso: '2026-08-16',
      toIso: '2027-03-16',
    });
    expect(calendarImportDateWindowPreset('wider', '2026-12-16')).toEqual({
      fromIso: '2025-12-16',
      toIso: '2027-03-16',
    });
  });

  it('keeps entries on both edges and inside, leaves out outside and no-date entries, and counts them', () => {
    const dateWindow = { fromIso: '2026-08-16', toIso: '2027-03-16' };
    const events = [
      { eventId: 'before', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2026-08-15' },
      { eventId: 'from-edge', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2026-08-16' },
      { eventId: 'inside', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2026-12-16' },
      { eventId: 'to-edge', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2027-03-16' },
      { eventId: 'after', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '2027-03-17' },
      { eventId: 'no-date', summary: 'RAB - bred Copper Creek Buck x Daisy', dateIso: '' },
    ];
    const rows = matchCalendarEvents({
      events,
      speciesProfiles: profiles,
      animals,
      settings,
      dateWindow,
    });
    expect(rows.map((row) => row.eventId)).toEqual(['from-edge', 'inside', 'to-edge']);
    expect(countCalendarImportEventsLeftOut(events, dateWindow)).toBe(3);
  });

  // Cheap unit check for CALENDAR-PICKER-COPY-1, from the archived finding page.
  // Fetched Google entries carry an
  // ISO date-time (2026-12-04T09:30:00Z); the day-window check once rejected the whole string and
  // the dialog said "The date window left out 1 entry." This catches that in the domain suite,
  // without a render.
  it('keeps fetched Google ISO date-time entries in the day window and still drops outside entries', () => {
    const dateWindow = { fromIso: '2026-08-16', toIso: '2027-03-16' };
    expect(isCalendarImportDateInWindow('2026-12-04T09:30:00Z', dateWindow)).toBe(true);
    expect(isCalendarImportDateInWindow('2026-08-16T00:00:00Z', dateWindow)).toBe(true);
    expect(isCalendarImportDateInWindow('2027-03-16T23:59:59Z', dateWindow)).toBe(true);
    expect(isCalendarImportDateInWindow('2026-08-15T23:59:59Z', dateWindow)).toBe(false);
    expect(isCalendarImportDateInWindow('2027-03-17T00:00:00Z', dateWindow)).toBe(false);

    const events = [
      {
        eventId: 'fetched',
        summary: 'RAB - bred Copper Creek Buck x Daisy',
        dateIso: '2026-12-04T09:30:00Z',
      },
      {
        eventId: 'outside',
        summary: 'RAB - bred Copper Creek Buck x Daisy',
        dateIso: '2026-08-15T23:59:59Z',
      },
    ];
    const rows = matchCalendarEvents({
      events,
      speciesProfiles: profiles,
      animals,
      settings,
      dateWindow,
    });
    expect(rows.map((row) => row.eventId)).toEqual(['fetched']);
    expect(countCalendarImportEventsLeftOut(events, dateWindow)).toBe(1);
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
    expect(row.note).toContain('has no species');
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

describe('T2-04b — every pairing format reads reliably', () => {
  it('reads all four shapes with and without a species prefix, x or ×, and extra spaces', () => {
    // 1. code + verb + x/×
    for (const title of [
      'RAB - bred Copper Creek Buck x Daisy',
      'rab - bread Copper Creek Buck × Daisy',
      'Rab-bred   Copper Creek Buck  x  Daisy',
      'RAB: BRED Copper Creek Buck x Daisy',
    ]) {
      const row = run(title);
      expect(row.status).toBe('matched');
      expect(row.sireId).toBe('a-buck');
      expect(row.damId).toBe('a-doe');
    }
    // 2. verb first, sire first
    for (const title of [
      'Bred - Copper Creek Buck x Daisy',
      'bred - Copper Creek Buck × Daisy',
      'Bred - Copper Creek Buck x Daisy',
    ]) {
      const row = run(title);
      expect(row.status).toBe('matched');
      expect(row.sireId).toBe('a-buck');
      expect(row.damId).toBe('a-doe');
    }
    // 3. Due with the sire in parentheses, and Due with x
    for (const title of [
      'Due - Daisy (Copper Creek Buck)',
      'Due - Daisy x Copper Creek Buck',
      'due - Daisy × Copper Creek Buck',
    ]) {
      const row = run(title);
      expect(row.status).toBe('matched');
      expect(row.dateKind).toBe('due');
      expect(row.sireId).toBe('a-buck');
      expect(row.damId).toBe('a-doe');
    }
    // 4. ear ID first, Due, sire in parentheses
    const doe033 = createEmptyAnimal({
      id: 'a-t033',
      name: 'T033',
      species: 'Rabbit',
      sex: 'Female',
    });
    const rows = matchCalendarEvents({
      events: [{ eventId: 'e1', summary: 'T033 - Due (Copper Creek Buck)', dateIso: '2026-12-04' }],
      speciesProfiles: profiles,
      animals: [...animals, doe033],
      settings,
    });
    expect(rows[0].status).toBe('matched');
    expect(rows[0].dateKind).toBe('due');
    expect(rows[0].sireId).toBe('a-buck');
    expect(rows[0].damId).toBe('a-t033');
  });

  it('keeps pair order and identifier field rules in every written order', () => {
    const reversed = run('RAB - bred Daisy x Copper Creek Buck');
    expect(reversed.status).toBe('matched');
    expect(reversed.sireId).toBe('a-buck');
    expect(reversed.damId).toBe('a-doe');
    expect(reversed.sexResolvedOrder).toBe(true);

    const damFirst = run('RAB - bred Copper Creek Buck x Daisy', { pairOrder: 'dam-first' });
    expect(damFirst.sireId).toBe('a-doe');
    expect(damFirst.damId).toBe('a-buck');

    const tattoo = run('RAB - bred B12 x D34', { identifierField: 'tattoo' });
    expect(tattoo.status).toBe('matched');
    expect(tattoo.sireId).toBe('a-buck-t');
    expect(tattoo.damId).toBe('a-doe-t');
  });
});
