// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The built-in sample calendar — four entries, the keeper's own names, one deliberate
 * typo, one unknown code, and nothing that depends on the network. A workspace with no species code or
 * no animal gets a plain sentence instead of a calendar that cannot match.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for `buildCalendarImportSample`: it must be a valid .ics the reader can parse back, cover every
 * review path, use the assigned species code, escape text, and build nothing at all when no species code
 * is assigned or the herd holds no animal to match — the two states it used to paper over with `SAM`
 * and placeholder names, and the dead end a keeper hit on a fresh workspace.
 */
import { describe, expect, it, vi } from 'vitest';
import {
  buildCalendarImportSample,
  calendarImportSampleGuidance,
} from '../calendarImportSample';
import { createEmptyAnimal, type SpeciesProfile } from '../models';
import { setCoreClockSkewMs } from '../models/helpers';
import { makeSpeciesProfile } from './testFixtures';
import { parseIcsEvents } from '@features/ics-calendar';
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

  it('dates the sample from the clock-skew-adjusted local day, not the raw device clock', () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/Chicago';
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-15T02:00:00Z')); // Dec 14, 20:00 CST on the raw clock
      setCoreClockSkewMs(24 * 60 * 60 * 1000); // the app's adjusted local day is Dec 15
      const sample = buildCalendarImportSample({
        speciesProfiles: [rabbit],
        animals: [buck, doe],
        settings,
      });
      expect(parseIcsEvents(sample.ics).map((event) => event.startIso)).toEqual([
        '2026-12-18',
        '2026-12-25',
        '2026-12-31',
        '2027-01-02',
      ]);
    } finally {
      vi.useRealTimers();
      setCoreClockSkewMs(0);
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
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

  it('builds no sample when no species code is assigned, and says where to set one', () => {
    // The defaults carry no code. The old `SAM` fallback matched nothing, so the review opened on
    // "0 matched" with no reason. Now no sample is built and the sentence names the species page.
    const sample = buildCalendarImportSample({
      speciesProfiles: [rabbit],
      animals: [buck, doe],
      settings: { speciesCodes: {}, identifierField: 'name', pairOrder: 'either' },
    });
    expect(sample.blocked).toBe('no-species-code');
    expect(sample.ics).toBe('');
    expect(sample.entryCount).toBe(0);
    expect(sample.code).toBe('');
    expect(parseIcsEvents(sample.ics)).toHaveLength(0);
    expect(calendarImportSampleGuidance(sample.blocked)).toContain('species page');
    expect(calendarImportSampleGuidance(sample.blocked)).toContain('beside the species name');
  });

  it('builds no sample when the herd has no animal to match against', () => {
    const sample = buildCalendarImportSample({
      speciesProfiles: [rabbit],
      animals: [],
      settings,
    });
    expect(sample.blocked).toBe('no-animals');
    expect(sample.speciesName).toBe('Rabbit');
    expect(sample.ics).toBe('');
    expect(sample.entryCount).toBe(0);
    expect(parseIcsEvents(sample.ics)).toHaveLength(0);
    expect(calendarImportSampleGuidance(sample.blocked)).toContain('Add an animal first');
  });

  it('names the missing code before the missing animals', () => {
    const sample = buildCalendarImportSample({ speciesProfiles: [], animals: [] });
    expect(sample.blocked).toBe('no-species-code');
    expect(sample.entryCount).toBe(0);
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
    const goatDoe = createEmptyAnimal({
      id: 'a-goat-doe',
      name: 'Willow',
      species: 'Goat',
      sex: 'Female',
    });
    const sample = buildCalendarImportSample({
      speciesProfiles: [rabbit, goat],
      animals: [buck, doe, goatDoe],
      settings: { ...settings, speciesCodes: { Goat: 'GOA' } },
    });
    expect(sample.speciesName).toBe('Goat');
    expect(sample.code).toBe('GOA');
  });

  it('blocks the coded species rather than borrowing another species\u2019 animals', () => {
    const goat: SpeciesProfile = makeSpeciesProfile('Goat');
    const sample = buildCalendarImportSample({
      speciesProfiles: [rabbit, goat],
      animals: [buck, doe],
      settings: { ...settings, speciesCodes: { Goat: 'GOA' } },
    });
    expect(sample.speciesName).toBe('Goat');
    expect(sample.blocked).toBe('no-animals');
    expect(sample.ics).toBe('');
  });
});
