// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A keeper's calendar holds chores as well as pairings. These tests prove the
 * chores read cleanly, keep their species, name the animal they mention, and never come back as a
 * pairing or a duplicate.
 * PART 2 — FOR AI / DEVELOPERS: Guards for `matchCalendarTaskEvents`.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyAnimal, PREDEFINED_SPECIES_PRESETS, type SpeciesProfile } from '../models';
import { matchCalendarTaskEvents } from '../calendarImportMatching';

function species(name: string): SpeciesProfile {
  return { ...PREDEFINED_SPECIES_PRESETS[0], id: `species-${name}`, name } as SpeciesProfile;
}

const profiles = [species('Rabbit'), species('Goat')];
const briar = createEmptyAnimal({ id: 'a-briar', name: 'Briar', species: 'Rabbit', sex: 'Female' });
const buck = createEmptyAnimal({
  id: 'a-buck',
  name: 'Copper Creek Buck',
  species: 'Rabbit',
  sex: 'Male',
});
const settings = {
  speciesCodes: { Rabbit: 'RAB', Goat: 'GOA' },
  identifierField: 'name' as const,
  pairOrder: 'either' as const,
};

function read(summary: string, overrides: Record<string, unknown> = {}) {
  return matchCalendarTaskEvents({
    events: [{ eventId: 'e1', summary, dateIso: '2026-12-05' }],
    speciesProfiles: profiles,
    animals: [briar, buck],
    settings: { ...settings, ...overrides },
  })[0];
}

describe('T2-04c — dated calendar chores read as task rows', () => {
  it('reads a palpation check with a bracket tag and links the named animal', () => {
    const row = read('Palpation Check: Briar (× Marshal) [Rabbit]');
    expect(row.title).toBe('Palpation Check');
    expect(row.speciesName).toBe('Rabbit');
    expect(row.animalHint).toBe('Briar');
    expect(row.animalId).toBe('a-briar');
    expect(row.note).toBe('');
  });

  it('reads a species word or code as the prefix and strips it from the title', () => {
    for (const title of ['GOAT - Trim hooves', 'Goat - Trim hooves', 'GOA - Trim hooves']) {
      const row = read(title);
      expect(row.speciesName).toBe('Goat');
      expect(row.title).toBe('Trim hooves');
    }
  });

  it('assigns an unprefixed chore to the only species in the herd', () => {
    const row = read('Vet checkup');
    expect(row.speciesName).toBe('Rabbit');
    expect(row.title).toBe('Vet checkup');
  });

  it('asks for a species in a multi-species herd and never guesses Rabbit', () => {
    const goat = createEmptyAnimal({ id: 'a-goat', name: 'Nanny', species: 'Goat', sex: 'Female' });
    const row = matchCalendarTaskEvents({
      events: [{ eventId: 'e1', summary: 'Vet checkup', dateIso: '2026-12-05' }],
      speciesProfiles: profiles,
      animals: [briar, buck, goat],
      settings,
    })[0];
    expect(row.speciesName).toBe('');
    expect(row.note).toContain('no species');
  });

  it('starts a chore that is already saved on that day on Skip', () => {
    const rows = matchCalendarTaskEvents({
      events: [{ eventId: 'e1', summary: 'Vet checkup', dateIso: '2026-12-05' }],
      speciesProfiles: profiles,
      animals: [briar, buck],
      settings,
      existingTasks: [
        { id: 't1', title: 'vet checkup', dueDateIso: '2026-12-05', species: 'Rabbit' },
      ],
    });
    expect(rows[0].existingTaskId).toBe('t1');
  });

  it('keeps pairings, shows, kindling notes and pen labels out of the task list', () => {
    const rows = matchCalendarTaskEvents({
      events: [
        { eventId: 'e1', summary: 'RAB - bred Copper Creek Buck x Briar', dateIso: '2026-12-05' },
        { eventId: 'e2', summary: 'Rabbit Show - Anytown, ST', dateIso: '2026-12-05' },
        { eventId: 'e3', summary: 'T057 - Kindled (Jake)', dateIso: '2026-12-05' },
        { eventId: 'e4', summary: 'Box 3', dateIso: '2026-12-05' },
        { eventId: 'e5', summary: 'Vet checkup', dateIso: '2026-12-05' },
      ],
      speciesProfiles: profiles,
      animals: [briar, buck],
      settings,
    });
    expect(rows.map((row) => row.eventId)).toEqual(['e5']);
  });
});
