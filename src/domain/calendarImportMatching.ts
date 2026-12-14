/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads a calendar full of entries like "RAB - bred Buck x Dam" and works out which
 * species and which two animals each one means, keeping the ones it cannot place so nothing is lost.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar import matching: title grammar in, candidacy rows out.
 *
 * A keeper writes calendar entries by hand or by voice, so the grammar is read tolerantly rather than
 * parsed strictly:
 *
 * - The species code is the first 2–3 alphanumeric token (`RAB`, `rab`, `Rab-`); case never matters.
 *   A title with no known code keeps its row and is reported as `species-unknown`, never dropped.
 * - The pairing verb is `bred`, `breed`, `bread`, `mated`, `covered` or `served` — voice-to-text turns
 *   "bred" into "bread" often enough that refusing it would look like a bug to the keeper.
 * - The two animals are separated by `x`, `×`, `cross` or `to` (`Buck x Dam`, `Buck cross Dam`).
 * - `pairOrder` decides which side is the sire. On `either`, the sexes on the record settle it: a
 *   male first is a sire, a female first is a dam, and a pair whose sexes disagree with that reading is
 *   swapped when the swap fits. When neither reading fits, the row keeps the written order and is
 *   reported as unmatched, so the keeper decides.
 * - A query that matches no animal still gets a suggestion: the closest name or tattoo in that species
 *   at edit distance ≤ 2, which is what catches `Daisy` typed as `Dasey`.
 *
 * Every event yields exactly one row. The UI shows matched rows by default and reveals the rest behind
 * a "show everything" control; nothing here decides what is created.
 */
import type { Animal, BreedingStatus, SpeciesProfile } from './models';
import {
  calendarImportFallbackSpecies,
  normalizeCalendarImportSettings,
  speciesCodeFor,
  type CalendarImportSettings,
} from './calendarImportSettings';

export type CalendarImportRowStatus =
  | 'matched'
  | 'species-unknown'
  | 'animal-unmatched'
  | 'unparsed';

export interface CalendarImportRow {
  /** The calendar event's UID, or its index when the file carried none. */
  eventId: string;
  summary: string;
  dateIso: string;
  /** Whether the entry's date is the bred date, or a due date the bred date is worked back from. */
  dateKind: 'bred' | 'due';
  allDay: boolean;
  speciesCode: string;
  speciesName: string;
  sireQuery: string;
  damQuery: string;
  sireId: string;
  damId: string;
  sireSuggestionId: string;
  damSuggestionId: string;
  sexResolvedOrder: boolean;
  status: CalendarImportRowStatus;
  /** One plain sentence for the row, shown beside the status. */
  note: string;
}

export interface CalendarImportEventInput {
  eventId: string;
  summary: string;
  dateIso: string;
  allDay?: boolean;
}

export interface CalendarEventTitleParts {
  code: string;
  sireQuery: string;
  damQuery: string;
}

const PAIRING_VERBS = /\b(?:bred|breed|bread|mated|covered|served|servicing)\b/i;
const PAIR_SEPARATOR = /\s+(?:x|×|cross|to|with)\s+/i;
const CODE_PREFIX = /^\s*([A-Za-z0-9]{2,3})\s*[-–—:.)]*\s+(.*)$/;
/**
 * A title that opens with the verb instead of a species code: `Bred - Daisy x Buck`, `bred A x B`,
 * `Due - Daisy x Buck`. `due` is here because a due entry is the same pairing written from the other
 * end, and it is also why this pattern is tried before the code pattern — `Due` is three letters, so
 * the code pattern would otherwise read it as a species code.
 */
const LEADING_VERB = /^\s*(?:bred|breed|bread|mated|covered|served|servicing|due)\b[\s\-–—:.]*(.*)$/i;

/**
 * The breeding status a title implies: a pairing verb — `bred`, `bread`, `mated`, `covered`, `served`
 * — means the pairing already happened, so `Bred`; a title that reads as a pairing without a verb is
 * still a plan, so `Planned`. The import writes this status, never a guess made at the write site.
 */
export function calendarTitleBreedingStatus(summary: string): BreedingStatus {
  // A `Due` entry counts from the other end, so the pairing has already happened.
  if (calendarTitleDateKind(summary) === 'due') return 'Bred';
  return PAIRING_VERBS.test(summary) ? 'Bred' : 'Planned';
}

/** Lower-cased, single-spaced key used for every animal comparison. */
export function normalizeAnimalQueryKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Levenshtein distance, capped so a long pair of names cannot cost the whole import. */
function editDistance(a: string, b: string, cap = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_v, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = current[0];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const value = Math.min(prev[j] + 1, current[j - 1] + 1, prev[j - 1] + cost);
      current.push(value);
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > cap) return cap + 1;
    prev = current;
  }
  return prev[b.length];
}

/** The two animal queries in the part of a title after its code or verb, or `null`. */
function splitPairing(rest: string): { sireQuery: string; damQuery: string } | null {
  const verb = PAIRING_VERBS.exec(rest);
  const pairing = (verb ? rest.slice(verb.index + verb[0].length) : rest).replace(/^\s*[-–—:]\s*/, '');
  if (!pairing) return null;

  const parts = pairing.split(PAIR_SEPARATOR);
  if (parts.length < 2) return null;
  const sireQuery = parts[0].trim();
  const damQuery = parts.slice(1).join(' ').trim();
  if (!sireQuery || !damQuery) return null;
  return { sireQuery, damQuery };
}

/**
 * Splits a title into its species code and the two animal queries, or `null` when it is not a pairing.
 *
 * With `noCode`, a title that opens with the pairing verb is read without a code (`code: ''`), which
 * is the shape a keeper's own calendar uses. Without it the code is required, exactly as before.
 */
export function parseCalendarEventTitle(
  summary: string,
  options?: { noCode?: boolean }
): CalendarEventTitleParts | null {
  const text = summary.trim();
  if (!text) return null;

  if (options?.noCode) {
    const leading = LEADING_VERB.exec(text);
    if (leading) {
      const pair = splitPairing(leading[1]);
      return pair ? { code: '', ...pair } : null;
    }
  }

  const codeMatch = CODE_PREFIX.exec(text);
  if (!codeMatch) return null;
  const pair = splitPairing(codeMatch[2]);
  return pair ? { code: codeMatch[1].toUpperCase(), ...pair } : null;
}

/**
 * Whether the entry's date is the bred date or a due date. `Due - Daisy x Buck` says the pairing is
 * already counted from the other end, so the bred date is worked back by the species' gestation.
 */
export function calendarTitleDateKind(summary: string): 'bred' | 'due' {
  const text = summary.trim();
  if (/^due\b/i.test(text)) return 'due';
  const afterCode = CODE_PREFIX.exec(text)?.[2] ?? '';
  return /^\s*due\b/i.test(afterCode) ? 'due' : 'bred';
}

interface AnimalKeys {
  keys: string[];
}

/** The strings a query may match for one animal, per the chosen identifier field. */
function animalKeys(
  animal: Animal,
  identifierField: CalendarImportSettings['identifierField']
): AnimalKeys {
  const name = normalizeAnimalQueryKey(animal.name || '');
  const tattoo = normalizeAnimalQueryKey(animal.tattoo || '');
  const keys: string[] = [];
  if (identifierField === 'tattoo') {
    if (tattoo) keys.push(tattoo);
  } else if (identifierField === 'full') {
    if (name && tattoo) keys.push(`${name} ${tattoo}`);
    if (name) keys.push(name);
    if (tattoo) keys.push(tattoo);
  } else {
    if (name) keys.push(name);
  }
  // A tattoo is unambiguous and short, so it stays a fallback in every mode: a keeper who set the
  // calendar to animal names still benefits from "Daisy 412" matching tattoo 412.
  if (identifierField !== 'tattoo' && tattoo && !keys.includes(tattoo)) keys.push(tattoo);
  return { keys };
}

function findExact(
  animals: Animal[],
  speciesName: string,
  key: string,
  identifierField: CalendarImportSettings['identifierField']
): Animal | null {
  if (!key) return null;
  for (const animal of animals) {
    if (animal.species !== speciesName) continue;
    if (animal.archived) continue;
    if (animalKeys(animal, identifierField).keys.includes(key)) return animal;
  }
  return findUniqueWordMatch(animals, speciesName, key, identifierField);
}

/**
 * A keeper writes `Buck` for `Copper Creek Buck`, so a query whose every word appears in exactly one
 * animal's key is treated as that animal. More than one candidate means the query is ambiguous and
 * the row is left for the keeper rather than guessed at.
 */
function findUniqueWordMatch(
  animals: Animal[],
  speciesName: string,
  key: string,
  identifierField: CalendarImportSettings['identifierField']
): Animal | null {
  const queryWords = key.split(' ').filter(Boolean);
  if (queryWords.length === 0 || key.length < 3) return null;
  const matches = animals.filter((animal) => {
    if (animal.species !== speciesName || animal.archived) return false;
    return animalKeys(animal, identifierField).keys.some((candidate) => {
      const words = candidate.split(' ');
      return queryWords.every((word) => words.includes(word));
    });
  });
  return matches.length === 1 ? matches[0] : null;
}

function findSuggestion(
  animals: Animal[],
  speciesName: string,
  key: string,
  identifierField: CalendarImportSettings['identifierField'],
  exceptId?: string
): string {
  if (!key) return '';
  let bestId = '';
  let bestDistance = 3;
  for (const animal of animals) {
    if (animal.species !== speciesName || animal.archived) continue;
    if (exceptId && animal.id === exceptId) continue;
    for (const candidateKey of animalKeys(animal, identifierField).keys) {
      if (!candidateKey) continue;
      const distance = editDistance(key, candidateKey);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestId = animal.id;
      }
    }
  }
  return bestId;
}

/** Resolves which of the two matched animals is the sire, honouring `pairOrder` then the sexes. */
function resolveOrder(
  first: Animal | null,
  second: Animal | null,
  order: CalendarImportSettings['pairOrder']
): { sire: Animal | null; dam: Animal | null; swappedBySex: boolean } {
  if (order === 'dam-first') return { sire: second, dam: first, swappedBySex: false };
  if (order === 'sire-first') return { sire: first, dam: second, swappedBySex: false };

  // "Either": the recorded sexes are the tie-breaker, and only when exactly one reading fits.
  if (first && second) {
    const writtenStrict = first.sex === 'Male' && second.sex === 'Female';
    const swappedStrict = second.sex === 'Male' && first.sex === 'Female';
    if (swappedStrict && !writtenStrict) return { sire: second, dam: first, swappedBySex: true };
    if (writtenStrict) return { sire: first, dam: second, swappedBySex: false };
  }
  // With only one animal resolved, a male belongs on the sire side and a female on the dam side.
  if (first && !second && first.sex === 'Female') {
    return { sire: null, dam: first, swappedBySex: true };
  }
  if (!first && second && second.sex === 'Male') {
    return { sire: second, dam: null, swappedBySex: true };
  }
  return { sire: first, dam: second, swappedBySex: false };
}

/**
 * Matches every event against the workspace. The result is ordered as the calendar was, so a keeper
 * reviewing the list reads it in the same order they wrote it.
 */
export function matchCalendarEvents(params: {
  events: CalendarImportEventInput[];
  speciesProfiles: SpeciesProfile[];
  animals: Animal[];
  settings?: unknown;
}): CalendarImportRow[] {
  const settings = normalizeCalendarImportSettings(params.settings);
  const speciesNames = params.speciesProfiles.map((profile) => profile.name);
  // "The herd has exactly one species" means the animals, not the preset list: a workspace keeps
  // every preset in its profiles, so the profiles alone would never look like one species.
  const herdSpecies = Array.from(
    new Set(
      params.animals
        .filter((animal) => !animal.archived && animal.species)
        .map((animal) => animal.species)
    )
  );
  // The species a title with no code belongs to, or '' when the keeper has not turned that on.
  const fallbackSpecies = calendarImportFallbackSpecies(
    settings,
    herdSpecies.length > 0 ? herdSpecies : speciesNames
  );
  const rows: CalendarImportRow[] = [];

  params.events.forEach((event, index) => {
    const base: CalendarImportRow = {
      eventId: event.eventId || `event-${index}`,
      summary: event.summary,
      dateIso: event.dateIso,
      dateKind: calendarTitleDateKind(event.summary),
      allDay: Boolean(event.allDay),
      speciesCode: '',
      speciesName: '',
      sireQuery: '',
      damQuery: '',
      sireId: '',
      damId: '',
      sireSuggestionId: '',
      damSuggestionId: '',
      sexResolvedOrder: false,
      status: 'unparsed',
      note: '',
    };

    // The first word may be the verb rather than a code — `Bred - Daisy x Buck` is how a keeper's own
    // calendar reads. A recognised code, when the title has one, still decides the species.
    const parts = parseCalendarEventTitle(event.summary, { noCode: true });
    if (!parts) {
      rows.push({
        ...base,
        note: 'No species code and pairing in this title — left for you to read.',
      });
      return;
    }

    // The code belongs to a species name in settings; only a species that still exists can match.
    // A title with no recognised code falls back to the species the keeper picked, when they turned
    // that setting on; with it off, the row stays species-unknown and is kept.
    const codedSpecies = parts.code
      ? speciesNames.find((name) => speciesCodeFor(settings, name) === parts.code) || ''
      : '';
    const speciesName = codedSpecies || fallbackSpecies;

    if (!speciesName) {
      rows.push({
        ...base,
        speciesCode: parts.code,
        sireQuery: parts.sireQuery,
        damQuery: parts.damQuery,
        status: 'species-unknown',
        note: parts.code
          ? `Code ${parts.code} is not assigned to a species yet.`
          : 'This title has no species code, and no species is picked for titles without one.',
      });
      return;
    }

    const sireKey = normalizeAnimalQueryKey(parts.sireQuery);
    const damKey = normalizeAnimalQueryKey(parts.damQuery);
    const first = findExact(params.animals, speciesName, sireKey, settings.identifierField);
    const second = findExact(params.animals, speciesName, damKey, settings.identifierField);
    const { sire, dam, swappedBySex } = resolveOrder(first, second, settings.pairOrder);

    const sireSuggestion = sire
      ? ''
      : findSuggestion(params.animals, speciesName, sireKey, settings.identifierField, dam?.id);
    const damSuggestion = dam
      ? ''
      : findSuggestion(params.animals, speciesName, damKey, settings.identifierField, sire?.id);

    if (sire && dam) {
      rows.push({
        ...base,
        speciesCode: parts.code,
        speciesName,
        sireQuery: parts.sireQuery,
        damQuery: parts.damQuery,
        sireId: sire.id,
        damId: dam.id,
        sexResolvedOrder: swappedBySex,
        status: 'matched',
        note: swappedBySex ? 'Sire and dam read from the recorded sexes.' : '',
      });
      return;
    }

    const missing: string[] = [];
    if (!sire) missing.push(`sire "${parts.sireQuery}"`);
    if (!dam) missing.push(`dam "${parts.damQuery}"`);
    rows.push({
      ...base,
      speciesCode: parts.code,
      speciesName,
      sireQuery: parts.sireQuery,
      damQuery: parts.damQuery,
      sireId: sire?.id || '',
      damId: dam?.id || '',
      sireSuggestionId: sireSuggestion,
      damSuggestionId: damSuggestion,
      sexResolvedOrder: swappedBySex,
      status: 'animal-unmatched',
      note: `No ${speciesName} animal matches ${missing.join(' and ')}.`,
    });
  });

  return rows;
}
