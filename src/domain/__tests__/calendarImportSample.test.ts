// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The built-in sample calendar — four entries, the keeper's own names, one deliberate
 * typo, one unknown code, and nothing that depends on the network.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for `buildCalendarImportSample`: it must be a valid .ics the reader can parse back, cover every
 * review path, use the assigned species code, escape text, and still produce a walkable file when the
 * herd is empty.
 */
import { describe, expect, it } from 'vitest';
import { buildCalendarImportSample } from '../calendarImportSample';
import { createEmptyAnimal, type SpeciesProfile } from '../models';
import { makeSpeciesProfile } from './testFixtures';
import { parseIcsEvents } from '../../features/ics-calendar/icsReader';
import { matchCalendarEvents } from '../calendarImportMatching';

const rabbit: SpeciesProfile = makeSpeciesProfile('Rabbit');

const buck = createEmptyAnimal({
  id: 'a-buck',
  name: 'Copper Creek Buck',
  species: 'Rabbit',
  sex: 'Male',
});
const doe = createEmptyAnimal({ id: 'a-doe', name: 'Daisy', species: 'Rabbit', sex: 'Female' });

const settings = {
  speciesCodes: { Rabbit: 'RAB' },
  identifierField: 'name' as const,
  pairOrder: 'either' as const,
};

describe('buildCalendarImportSample', () => {
  it('builds a parseable calendar with four entries', () => {
    const sample = buildCalendarImportSample({
      speciesProfiles: [rabbit],
      animals: [buck, doe],
      settings,
    });
    expect(sample.entryCount).toBe(4);
    expect(sample.code).toBe('RAB');
    expect(sample.speciesName).toBe('Rabbit');
    expect(sample.usesHerdNames).toBe(true);
    expect(parseIcsEvents(sample.ics)).toHaveLength(4);
  });

  it('covers a match, a near miss, an unknown code and a non-pairing', () => {
    const sample = buildCalendarImportSample({
      speciesProfiles: [rabbit],
      animals: [buck, doe],
      settings,
    });
    const events = parseIcsEvents(sample.ics).map((event, index) => ({
      eventId: event.uid || `e-${index}`,
      summary: event.summary,
      dateIso: event.startIso,
    }));
    const rows = matchCalendarEvents({
      events,
      speciesProfiles: [rabbit],
      animals: [buck, doe],
      settings,
    });
    expect(rows.map((row) => row.status)).toEqual([
      'matched',
      'animal-unmatched',
      'species-unknown',
      'unparsed',
    ]);
    expect(rows[1].damSuggestionId).toBe(doe.id);
  });

  it('falls back to SAM and placeholder names when nothing is set up', () => {
    const sample = buildCalendarImportSample({ speciesProfiles: [], animals: [] });
    expect(sample.code).toBe('SAM');
    expect(sample.usesHerdNames).toBe(false);
    expect(sample.ics).toContain('Example Sire');
    expect(parseIcsEvents(sample.ics)).toHaveLength(4);
  });

  it('escapes a name that carries a comma or semicolon', () => {
    const commaBuck = { ...buck, id: 'a-comma', name: 'Copper, Creek; Buck' };
    const sample = buildCalendarImportSample({
      speciesProfiles: [rabbit],
      animals: [commaBuck, doe],
      settings,
    });
    expect(sample.ics).toContain('Copper\\, Creek\\; Buck');
    expect(parseIcsEvents(sample.ics)[0].summary).toContain('Copper, Creek; Buck');
  });

  it('uses the code assigned to the species that has one', () => {
    const goat: SpeciesProfile = makeSpeciesProfile('Goat');
    const sample = buildCalendarImportSample({
      speciesProfiles: [rabbit, goat],
      animals: [buck, doe],
      settings: { ...settings, speciesCodes: { Goat: 'GOA' } },
    });
    expect(sample.speciesName).toBe('Goat');
    expect(sample.code).toBe('GOA');
  });
});
