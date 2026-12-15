/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the sample calendar the import review can be tried with — real names from
 * your own herd, one deliberately misspelt, one with an unknown code, so every path is walkable.
 * It never builds a sample that cannot match: with no species code, or no animal to match against, it
 * builds nothing and says what to do first.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A generated `.ics` instead of a checked-in fixture, because the point of the sample is to walk the
 * whole review with *this* workspace: a match, a near miss, an unassigned code and a title that is not
 * a pairing. The species code comes from settings exactly as the real import reads it; dates are
 * relative to the day it is opened, names are escaped to RFC 5545 rules, and lines stay short enough
 * not to need folding.
 *
 * Two states cannot match anything, so they are refused rather than papered over: no species code is
 * assigned (`'no-species-code'` — the old `SAM` fallback produced a calendar that matched nothing),
 * and the herd holds no animal of the species that owns the code (`'no-animals'` — the old fallback
 * used placeholder names). `blocked` names the state and `calendarImportSampleGuidance` is the one
 * place its keeper-facing sentence lives, so the review dialog and the Settings panel cannot drift.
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
  /** Empty when the sample cannot be built; `blocked` then says what is missing. */
  ics: string;
  /** Four entries by construction: matched, near miss, unknown code, not a pairing. Zero when blocked. */
  entryCount: number;
  speciesName: string;
  code: string;
  /** True when the four entries carry the keeper's own animal names. */
  usesHerdNames: boolean;
  /** The state that stopped the sample being built, or absent when it was built. */
  blocked?: CalendarImportSampleBlockedReason;
}

/** The two states in which no sample can match anything, so none is built. */
export type CalendarImportSampleBlockedReason = 'no-species-code' | 'no-animals';

/**
 * The keeper-facing sentence for a blocked sample: what is missing and where to set it. One source so
 * the review dialog and the Settings panel say the same thing.
 */
export function calendarImportSampleGuidance(reason?: CalendarImportSampleBlockedReason): string {
  if (reason === 'no-species-code') {
    return 'Assign a species code first. Open the species page and type the code beside the species name — 2 or 3 letters, like RAB. The sample cannot match a calendar title without it.';
  }
  if (reason === 'no-animals') {
    return 'Add an animal first. The sample is built from your own herd, and no animal in this species can be matched yet. Open the Herd page and add one.';
  }
  return '';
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
  const blockedSample = (
    blocked: CalendarImportSampleBlockedReason,
    speciesName = ''
  ): CalendarImportSample => ({ ics: '', entryCount: 0, speciesName, code: '', usesHerdNames: false, blocked });

  const usableSpecies = input.speciesProfiles.filter((profile) => profile.name.trim());
  const species = usableSpecies.find((profile) => speciesCodeFor(settings, profile.name));
  if (!species) return blockedSample('no-species-code');

  const speciesName = species.name;
  const code = speciesCodeFor(settings, speciesName);
  const herd = input.animals.filter(
    (animal) => animal.species === speciesName && !animal.archived && animal.name.trim()
  );
  if (herd.length === 0) return blockedSample('no-animals', speciesName);

  const male = herd.find((animal) => animal.sex === 'Male');
  const female = herd.find((animal) => animal.sex === 'Female');
  const fallback = herd.filter((animal) => animal !== male && animal !== female);
  const sireName = male?.name || fallback[0]?.name || female?.name || 'Example Sire';
  const damName = female?.name || fallback[1]?.name || fallback[0]?.name || male?.name || 'Example Dam';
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
    usesHerdNames: true,
  };
}
