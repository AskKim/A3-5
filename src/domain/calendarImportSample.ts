/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the sample calendar the import review can be tried with — real names from
 * your own herd, one deliberately misspelt, one with an unknown code, so every path is walkable.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A generated `.ics` instead of a checked-in fixture, because the point of the sample is to walk the
 * whole review with *this* workspace: a match, a near miss, an unassigned code and a title that is not
 * a pairing. With an empty herd the sample falls back to placeholder names, so the review still opens
 * and every row still has a picker.
 *
 * The species code comes from settings exactly as the real import reads it; when no code is assigned
 * the sample uses `SAM` so the "not assigned to a species yet" row is still reachable. Names are
 * escaped to RFC 5545 rules, dates are relative to the day it is opened, and lines stay short enough
 * not to need folding.
 */
import type { Animal, SpeciesProfile } from './models';
import {
  normalizeCalendarImportSettings,
  speciesCodeFor,
} from './calendarImportSettings';

export interface CalendarImportSampleInput {
  speciesProfiles: SpeciesProfile[];
  animals: Animal[];
  settings?: unknown;
}

export interface CalendarImportSample {
  ics: string;
  /** Four entries by construction: matched, near miss, unknown code, not a pairing. */
  entryCount: number;
  speciesName: string;
  code: string;
  /** False when the herd had no suitable animals and the sample used placeholder names. */
  usesHerdNames: boolean;
}

/** RFC 5545 text escape: backslash, semicolon, comma and newline. */
function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** A believable near miss: two neighbouring letters swapped, or a trailing letter if too short. */
function misspellOnce(name: string): string {
  const text = name.trim();
  if (text.length >= 4) {
    const at = Math.floor(text.length / 2);
    return `${text.slice(0, at)}${text[at + 1]}${text[at]}${text.slice(at + 2)}`;
  }
  if (text.length > 0) return `${text}x`;
  return 'Example Doe';
}

function addDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}${month}${day}`;
}

/**
 * Builds the sample calendar. Four events, in the order a keeper would read them: the pairing that
 * matches, the dictated one that does not, one from another species' code, and a plain appointment.
 */
export function buildCalendarImportSample(input: CalendarImportSampleInput): CalendarImportSample {
  const settings = normalizeCalendarImportSettings(input.settings);
  const usableSpecies = input.speciesProfiles.filter((profile) => profile.name.trim());
  const withCode = usableSpecies.find((profile) => speciesCodeFor(settings, profile.name));
  const species = withCode || usableSpecies[0];
  const speciesName = species?.name || 'Rabbit';
  const code = (species && speciesCodeFor(settings, species.name)) || 'SAM';

  const herd = input.animals.filter(
    (animal) => animal.species === speciesName && !animal.archived && animal.name.trim()
  );
  const male = herd.find((animal) => animal.sex === 'Male');
  const female = herd.find((animal) => animal.sex === 'Female');
  const fallback = herd.filter((animal) => animal !== male && animal !== female);
  const sireName = male?.name || fallback[0]?.name || 'Example Sire';
  const damName = female?.name || fallback[1]?.name || fallback[0]?.name || 'Example Dam';
  const usesHerdNames = Boolean(male || female || herd.length > 0);
  const typo = misspellOnce(damName);

  const events: Array<{ uid: string; summary: string; date: string }> = [
    { uid: 'sample-match', summary: `${code} - bred ${sireName} x ${damName}`, date: addDaysIso(3) },
    { uid: 'sample-near-miss', summary: `${code} - bread ${sireName} x ${typo}`, date: addDaysIso(10) },
    { uid: 'sample-unknown-code', summary: `ZZZ - bred ${sireName} x ${damName}`, date: addDaysIso(16) },
    { uid: 'sample-not-a-pairing', summary: 'Vet visit - notes from the calendar', date: addDaysIso(18) },
  ];

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Free Pedigree Project//Calendar import sample//EN',
    ...events.flatMap((event) => [
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `SUMMARY:${escapeIcsText(event.summary)}`,
      `DTSTART;VALUE=DATE:${event.date}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ];

  return {
    ics: lines.join('\r\n'),
    entryCount: events.length,
    speciesName,
    code,
    usesHerdNames,
  };
}
