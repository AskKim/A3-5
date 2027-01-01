/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads a calendar full of entries like "RAB - bred Buck x Dam" or Kim's own
 * "Bred - Buck x Dam" and works out which species and which two animals each one means, keeping the
 * ones it cannot place so nothing is lost.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar import matching: title grammar in, candidacy rows out.
 *
 * A keeper writes calendar entries by hand or by voice, so the grammar is read tolerantly rather than
 * parsed strictly:
 *
 * - With a species prefix, the first 2–3 alphanumeric token is the code (`RAB`, `rab`, `Rab-`); case
 *   never matters. A title with no known code keeps its row and is reported as `species-unknown`,
 *   never dropped.
 * - Without a species prefix (CAL-UNPREFIXED-1), the first word is the pairing verb — `Bred - a x b`,
 *   `bred - a x b`, `Due - a x b` — and the species is settled by the animals themselves: both names
 *   must match animals of one species in the herd. A name that matches nothing, or a pair that
 *   reaches two species, stays skipped with a reason the keeper can read.
 * - The pairing verb is `bred`, `breed`, `bread`, `mated`, `covered` or `served` — voice-to-text turns
 *   "bred" into "bread" often enough that refusing it would look like a bug to the keeper.
 * - With a code, the two animals are separated by `x`, `×`, `cross` or `to` (`Buck x Dam`, `Buck cross
 *   Dam`). Without a code, only a standalone `x` (any case, any run of spaces around it, or `×`)
 *   between exactly two names counts, so ordinary free text is not read as a pairing.
 * - `pairOrder` decides which side is the sire. On `either`, the sexes on the record settle it: a
 *   male first is a sire, a female first is a dam, and a pair whose sexes disagree with that reading is
 *   swapped when the swap fits. When neither reading fits, the row keeps the written order and is
 *   reported as unmatched, so the keeper decides.
 * - A query that matches no animal still gets a suggestion when a species is known: the closest name
 *   or tattoo in that species at edit distance ≤ 2, which is what catches `Daisy` typed as `Dasey`.
 *
 * Every event yields exactly one row. The UI shows matched rows by default and reveals the rest behind
 * a "show everything" control; nothing here decides what is created.
 */
import type { Animal, BreedingStatus, SpeciesProfile } from './models';
import { calendarDateWindowPreset, parseIsoDateParts } from './models';
import { todayDateIso } from './models';
import { SLUG_NON_ALNUM_PATTERN } from './inputSanitization';
import {
  calendarImportFallbackSpecies,
  normalizeCalendarImportSettings,
  speciesCodeFor,
  type CalendarImportSettings,
} from './calendarImportSettings';

type CalendarImportRowStatus =
  | 'matched'
  | 'species-unknown'
  | 'animal-unmatched'
  | 'unparsed';

/** The plain kind of skip, so a file with no pairings can say why each kind stayed behind. */
type CalendarImportSkipKind =
  | 'not-a-pairing'
  | 'missing-title'
  | 'unreadable-date'
  | 'species-not-settled'
  | 'two-species'
  | 'code-unassigned'
  | 'animals-not-in-herd'
  | 'unknown-parent';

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
  /** Why a skipped row stayed behind, or absent when it matched. */
  skipKind?: CalendarImportSkipKind;
  /** One plain sentence for the row, shown beside the status. */
  note: string;
}

export interface CalendarImportEventInput {
  eventId: string;
  summary: string;
  dateIso: string;
  allDay?: boolean;
  /** Plain reason an entry cannot be read at all (a calendar entry with no title); it still gets a row. */
  skipReason?: string;
}

/** The inclusive calendar-day window an import brings into the review. */
export interface CalendarImportDateWindow {
  fromIso: string;
  toIso: string;
}

type CalendarImportDateWindowPreset = 'recent' | 'wider';

/**
 * The keeper's calendar day for an entry date.
 *
 * A plain `YYYY-MM-DD` is already a day. A floating date-time (`2026-12-03T09:00:00`) states local
 * wall-clock time, so its written day is the keeper's day. A date-time with `Z` or an offset is a
 * real instant, so it is read in the keeper's own timezone — the same local-day rule `todayDateIso`
 * uses — before the day is taken. A breeding date is stored as `YYYY-MM-DD`, never a timestamp.
 */
export function calendarImportDayIso(dateIso: string): string {
  const value = (dateIso || '').trim();
  const match =
    /^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(value);
  if (!match) return value;
  const day = match[1];
  const zone = match[2];
  if (!zone) return day;
  const instant = new Date(value);
  if (Number.isNaN(instant.getTime())) return day;
  const year = instant.getFullYear();
  const month = String(instant.getMonth() + 1).padStart(2, '0');
  const date = String(instant.getDate()).padStart(2, '0');
  return `${year}-${month}-${date}`;
}

/** The plain reason an entry with an unreadable date stays skipped. */
export const CALENDAR_IMPORT_UNREADABLE_DATE_REASON =
  'Date could not be read, so nothing can be saved. Fix it or skip it.';

/**
 * True when an entry carries a date value that is not a real calendar day (for example
 * `2026-12-32`). An entry with no date at all is not unreadable here; it stays with the date
 * window's left-out count.
 */
export function isCalendarImportDateUnreadable(dateIso: string): boolean {
  const raw = (dateIso || '').trim();
  if (!raw) return false;
  return parseIsoDateParts(calendarImportDayIso(raw)) === null;
}

/** The recent default (4 back, 3 ahead) and the wider preset (12 back, 3 ahead). */
export function calendarImportDateWindowPreset(
  preset: CalendarImportDateWindowPreset,
  referenceIso: string = todayDateIso()
): CalendarImportDateWindow {
  return calendarDateWindowPreset(preset, referenceIso);
}

/** Counts entries that carry a non-empty date that is not a real calendar day. */
/** True only for a valid dated entry inside both inclusive window edges. */
export function isCalendarImportDateInWindow(
  dateIso: string,
  dateWindow: CalendarImportDateWindow
): boolean {
  // Fetched Google entries and timed .ics events carry an ISO date-time; the window is by the
  // keeper's calendar day, the same day the pairing will save.
  const dayIso = calendarImportDayIso(dateIso);
  if (!parseIsoDateParts(dayIso)) return false;
  if (dateWindow.fromIso && dayIso < dateWindow.fromIso) return false;
  if (dateWindow.toIso && dayIso > dateWindow.toIso) return false;
  return true;
}

/** Counts the entries the window left out, including entries with no date, never an unreadable date. */
export function countCalendarImportEventsLeftOut(
  events: readonly CalendarImportEventInput[],
  dateWindow: CalendarImportDateWindow
): number {
  return events.filter(
    (event) =>
      !isCalendarImportDateUnreadable(event.dateIso) &&
      !isCalendarImportDateInWindow(event.dateIso, dateWindow)
  ).length;
}

interface CalendarEventTitleParts {
  code: string;
  sireQuery: string;
  damQuery: string;
  /** True when the title names each parent by role (`Dam - Bred (Sire)`), so order settings must not swap them. */
  parentsInRoleOrder?: boolean;
}

const PAIRING_VERBS = /\b(?:bred|breed|bread|mated|covered|served|servicing)\b/i;
const PAIR_SEPARATOR = /\s+(?:x|×|cross|to|with)\s+/i;
/** Without a species code only a standalone x between two names counts (CAL-UNPREFIXED-1). */
const UNPREFIXED_PAIR_SEPARATOR = /\s+[x×]\s+/i;
const CODE_PREFIX = /^\s*([A-Za-z0-9]{2,3})\s*(?:[-–—:.)]+\s*|\s+)(.*)$/;
/**
 * A title that opens with the verb instead of a species code: `Bred - Daisy x Buck`, `bred A x B`,
 * `Due - Daisy x Buck`. `due` is here because a due entry is the same pairing written from the other
 * end, and it is also why this pattern is tried before the code pattern — `Due` is three letters, so
 * the code pattern would otherwise read it as a species code.
 */
const LEADING_VERB = /^\s*(bred|breed|bread|mated|covered|served|servicing|due)\b[\s\-–—:.]*(.*)$/i;
/** A date or short note before the pairing verb: `11/22 Bred - Daisy x Buck`. */
const PREFIXED_VERB = /^.+?\b(bred|breed|bread|mated|covered|served|servicing|due)\b\s*[-–—]+\s*(.*)$/i;
/** A parenthetical note before the two names: `(Hope To Breed Today) Daisy x Buck`. */
const PAREN_NOTE_VERB = /^\s*\([^)]*\b(bred|breed|bread|mated|covered|served|servicing|due)\b[^)]*\)\s*(.*)$/i;
/** `Box` labels a pen or alarm in a keeper's calendar; it is never a species code or a pairing. */
const BOX_LABEL = /^\s*box\b/i;
/** `Bred - K768 (Cooper)` / `Due - K768 (Cooper)`: the verb first, then dam, with the sire in parentheses. */
const LEADING_VERB_PAREN = /^\s*(bred|due)\b[\s\-–—:.]*(.+?)\s*\(\s*([^()]+?)\s*\)\s*$/i;
/** `Paprika - Bred (T817)`, `T033 - Due (Jake)` or `Klindt doe bred (K711)`: dam first, sire in parentheses. */
const PAREN_ROLE_PAIR = /^(.+?)\s*(?:[-–—:]\s*)?\b(bred|due)\b\s*\(\s*([^()]+?)\s*\)\s*$/i;
const PAIR_SPLIT_ANY = /\s+[x×]\s+/i;

/**
 * Reads the parenthetical Bred/Due shapes Kim's calendar uses. The outer name is the dam and the
 * parenthetical name is the sire, in every shape (`Dam - Bred (Sire)`, `Bred - Dam (Sire)`,
 * `Dam bred (Sire)`). The roles are fixed by the shape, so they are returned explicitly.
 */
function parseParentheticalPairing(
  text: string
): { verb: string; sireQuery: string; damQuery: string } | null {
  if (BOX_LABEL.test(text)) return null;
  const verbFirst = LEADING_VERB_PAREN.exec(text);
  if (verbFirst) {
    const damQuery = verbFirst[2].trim();
    const sireQuery = verbFirst[3].trim();
    // `Bred - A x B (note)` is not the parenthetical shape.
    if (!damQuery || !sireQuery || PAIR_SPLIT_ANY.test(damQuery)) return null;
    return { verb: verbFirst[1], sireQuery, damQuery };
  }
  const rolePair = PAREN_ROLE_PAIR.exec(text);
  if (rolePair) {
    const damQuery = rolePair[1].trim();
    const sireQuery = rolePair[3].trim();
    if (!damQuery || !sireQuery) return null;
    return { verb: rolePair[2], sireQuery, damQuery };
  }
  return null;
}

/**
 * The pairing verb and the text after it when a title opens with a verb, with a date or short note
 * before it, or with a parenthetical note that names breeding. Returns null for a Box label.
 */
function unprefixedVerb(text: string): { verb: string; rest: string } | null {
  if (BOX_LABEL.test(text)) return null;
  for (const pattern of [LEADING_VERB, PREFIXED_VERB, PAREN_NOTE_VERB]) {
    const match = pattern.exec(text);
    if (match) return { verb: match[1], rest: match[2] };
  }
  return null;
}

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
    .replace(SLUG_NON_ALNUM_PATTERN, ' ')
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
function splitPairing(
  rest: string,
  unprefixed = false
): { sireQuery: string; damQuery: string } | null {
  const verb = PAIRING_VERBS.exec(rest);
  const pairing = (verb ? rest.slice(verb.index + verb[0].length) : rest).replace(/^\s*[-–—:]\s*/, '');
  if (!pairing) return null;

  const parts = pairing.split(unprefixed ? UNPREFIXED_PAIR_SEPARATOR : PAIR_SEPARATOR);
  if (parts.length < 2) return null;
  // A no-prefix title is free text: exactly two names around one standalone x, no trailing sentence.
  if (unprefixed && parts.length !== 2) return null;
  const sireQuery = parts[0].trim();
  const damQuery = (unprefixed ? parts[1] : parts.slice(1).join(' ')).trim();
  if (!sireQuery || !damQuery) return null;
  return { sireQuery, damQuery };
}

/**
 * Splits a title into its species code and the two animal queries, or `null` when it is not a pairing.
 *
 * A title that opens with the pairing verb is read without a code (`code: ''`), which is the shape a
 * keeper's own calendar uses (`Bred - Daisy x Buck`, `Due - Daisy x Buck`). Otherwise the species
 * code is required, exactly as before. `options.noCode` is kept for callers that already pass it.
 */
export function parseCalendarEventTitle(
  summary: string,
  _options?: { noCode?: boolean }
): CalendarEventTitleParts | null {
  const text = summary.trim();
  if (!text) return null;

  if (BOX_LABEL.test(text)) return null;

  const parenPair = parseParentheticalPairing(text);
  if (parenPair) {
    return {
      code: '',
      sireQuery: parenPair.sireQuery,
      damQuery: parenPair.damQuery,
      parentsInRoleOrder: true,
    };
  }

  const leading = LEADING_VERB.exec(text);
  if (leading) {
    const pair = splitPairing(leading[2], true);
    return pair ? { code: '', ...pair } : null;
  }

  const codeMatch = CODE_PREFIX.exec(text);
  if (codeMatch) {
    const pair = splitPairing(codeMatch[2]);
    return pair ? { code: codeMatch[1].toUpperCase(), ...pair } : null;
  }

  const prefixed = unprefixedVerb(text);
  if (prefixed) {
    const pair = splitPairing(prefixed.rest, true);
    return pair ? { code: '', ...pair } : null;
  }
  return null;
}

/**
 * Whether the entry's date is the bred date or a due date. `Due - Daisy x Buck` says the pairing is
 * already counted from the other end, so the bred date is worked back by the species' gestation.
 */
function calendarTitleDateKind(summary: string): 'bred' | 'due' {
  const text = summary.trim();
  if (/^due\b/i.test(text)) return 'due';
  const parenPair = parseParentheticalPairing(text);
  if (parenPair) return parenPair.verb.toLowerCase() === 'due' ? 'due' : 'bred';
  const opening = unprefixedVerb(text);
  if (opening) return opening.verb.toLowerCase() === 'due' ? 'due' : 'bred';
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

/** Every species in the herd whose animals match one query, keyed by species name. */
function findMatchesBySpecies(
  animals: Animal[],
  speciesNames: string[],
  key: string,
  identifierField: CalendarImportSettings['identifierField']
): Map<string, Animal> {
  const matches = new Map<string, Animal>();
  if (!key) return matches;
  for (const speciesName of speciesNames) {
    const match = findExact(animals, speciesName, key, identifierField);
    if (match) matches.set(speciesName, match);
  }
  return matches;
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
  order: CalendarImportSettings['pairOrder'],
  unsettledOrder: 'sire-first' | 'dam-first' = 'sire-first'
): {
  sire: Animal | null;
  dam: Animal | null;
  swappedBySex: boolean;
  sireSide: 'first' | 'second';
  damSide: 'first' | 'second';
} {
  if (order === 'dam-first') {
    return { sire: second, dam: first, swappedBySex: false, sireSide: 'second', damSide: 'first' };
  }
  if (order === 'sire-first') {
    return { sire: first, dam: second, swappedBySex: false, sireSide: 'first', damSide: 'second' };
  }

  // "Either": the recorded sexes are the tie-breaker, and only when exactly one reading fits.
  if (first && second) {
    const writtenStrict = first.sex === 'Male' && second.sex === 'Female';
    const swappedStrict = second.sex === 'Male' && first.sex === 'Female';
    if (swappedStrict && !writtenStrict) {
      return { sire: second, dam: first, swappedBySex: true, sireSide: 'second', damSide: 'first' };
    }
    if (writtenStrict) {
      return { sire: first, dam: second, swappedBySex: false, sireSide: 'first', damSide: 'second' };
    }
  }
  // With only one animal resolved, a male belongs on the sire side and a female on the dam side.
  if (first && !second && first.sex === 'Female') {
    return { sire: null, dam: first, swappedBySex: true, sireSide: 'second', damSide: 'first' };
  }
  if (!first && second && second.sex === 'Male') {
    return { sire: second, dam: null, swappedBySex: true, sireSide: 'second', damSide: 'first' };
  }
  if (first && !second && first.sex === 'Male') {
    return { sire: first, dam: null, swappedBySex: false, sireSide: 'first', damSide: 'second' };
  }
  if (!first && second && second.sex === 'Female') {
    return { sire: null, dam: second, swappedBySex: false, sireSide: 'first', damSide: 'second' };
  }
  if (unsettledOrder === 'dam-first') {
    return { sire: second, dam: first, swappedBySex: false, sireSide: 'second', damSide: 'first' };
  }
  return { sire: first, dam: second, swappedBySex: false, sireSide: 'first', damSide: 'second' };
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
  dateWindow?: CalendarImportDateWindow;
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
    const dayIso = calendarImportDayIso(event.dateIso);
    const dateUnreadable = isCalendarImportDateUnreadable(event.dateIso);
    if (
      !dateUnreadable &&
      params.dateWindow &&
      !isCalendarImportDateInWindow(dayIso, params.dateWindow)
    ) {
      return;
    }
    const base: CalendarImportRow = {
      eventId: event.eventId || `event-${index}`,
      summary: event.summary,
      dateIso: dayIso,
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

    if (dateUnreadable) {
      rows.push({
        ...base,
        status: 'unparsed',
        skipKind: 'unreadable-date',
        note: CALENDAR_IMPORT_UNREADABLE_DATE_REASON,
      });
      return;
    }

    if (event.skipReason) {
      rows.push({
        ...base,
        status: 'unparsed',
        skipKind: 'missing-title',
        note: event.skipReason,
      });
      return;
    }

    // The first word may be the verb rather than a code — `Bred - Daisy x Buck` is how a keeper's own
    // calendar reads. A recognized code, when the title has one, still decides the species.
    const parts = parseCalendarEventTitle(event.summary);
    if (!parts) {
      rows.push({
        ...base,
        skipKind: 'not-a-pairing',
        note: 'No species code and pairing in this title — left for you to read.',
      });
      return;
    }

    const sireKey = normalizeAnimalQueryKey(parts.sireQuery);
    const damKey = normalizeAnimalQueryKey(parts.damQuery);
    let speciesName = '';

    if (parts.code) {
      // The code belongs to a species name in settings; only a species that still exists can match.
      // An unassigned code falls back to the no-code picker when the keeper turned that setting on,
      // exactly as before.
      const codedSpecies =
        speciesNames.find((name) => speciesCodeFor(settings, name) === parts.code) || '';
      speciesName = codedSpecies || fallbackSpecies;
      if (!speciesName) {
        rows.push({
          ...base,
          speciesCode: parts.code,
          sireQuery: parts.sireQuery,
          damQuery: parts.damQuery,
          status: 'species-unknown',
          skipKind: 'code-unassigned',
          note: `Code ${parts.code} has no species. Assign one or skip it.`,
        });
        return;
      }
    } else {
      // CAL-UNPREFIXED-1: with no prefix, settle the species from the animals themselves. When one
      // name matches the herd and the other is missing, the matched side still settles the species
      // so the keeper can create the missing animal. Only an unknown pair with no fallback picker
      // stays skipped, and a pair that reaches two species is reported plainly.
      const sireSpecies = Array.from(
        findMatchesBySpecies(params.animals, herdSpecies, sireKey, settings.identifierField).keys()
      );
      const damSpecies = Array.from(
        findMatchesBySpecies(params.animals, herdSpecies, damKey, settings.identifierField).keys()
      );
      const sireMultiple = sireSpecies.length > 1;
      const damMultiple = damSpecies.length > 1;
      const allSpecies = new Set([...sireSpecies, ...damSpecies]);
      if (sireMultiple || damMultiple || allSpecies.size > 1) {
        const note =
          sireMultiple || damMultiple
            ? `"${sireMultiple ? parts.sireQuery : parts.damQuery}" matches animals in more than one species (${(
                sireMultiple ? sireSpecies : damSpecies
              ).join(', ')}), so the species cannot be read from the title. Add a species code at the start.`
            : `"${parts.sireQuery}" matches ${sireSpecies[0]} and "${parts.damQuery}" matches ${damSpecies[0]}, so the species cannot be read from the title. Add a species code at the start.`;
        rows.push({
          ...base,
          sireQuery: parts.sireQuery,
          damQuery: parts.damQuery,
          status: 'species-unknown',
          skipKind: 'two-species',
          note,
        });
        return;
      }
      if (allSpecies.size === 1) {
        speciesName = [...allSpecies][0];
      } else if (fallbackSpecies) {
        // Only the explicit old picker can supply a species when neither name is in the herd.
        speciesName = fallbackSpecies;
      } else {
        const missingNames: string[] = [];
        if (sireSpecies.length === 0) missingNames.push(`"${parts.sireQuery}"`);
        if (damSpecies.length === 0) missingNames.push(`"${parts.damQuery}"`);
        const note =
          missingNames.length >= 2
            ? `Neither ${missingNames[0]} nor ${missingNames[1]} matches an animal in your herd, so the species cannot be read from the title. Add a species code at the start.`
            : `${missingNames[0]} matches no animal in your herd, so the species cannot be read from the title. Add a species code at the start.`;
        rows.push({
          ...base,
          sireQuery: parts.sireQuery,
          damQuery: parts.damQuery,
          status: 'species-unknown',
          skipKind: 'species-not-settled',
          note,
        });
        return;
      }
    }

    const first = findExact(params.animals, speciesName, sireKey, settings.identifierField);
    const second = findExact(params.animals, speciesName, damKey, settings.identifierField);
    const roleFixed = Boolean(parts.parentsInRoleOrder);
    const orderForPair = roleFixed ? 'sire-first' : settings.pairOrder;
    // Kim's unprefixed `Bred - Dam x Sire` lines write the dam first. When neither animal is known
    // and the keeper left the setting on "Either", keep her written order rather than guessing sire-first.
    const unsettledOrder = !parts.code && !roleFixed ? 'dam-first' : 'sire-first';
    const { sire, dam, swappedBySex, sireSide, damSide } = resolveOrder(
      first,
      second,
      orderForPair,
      unsettledOrder
    );
    const sireQuery = sireSide === 'first' ? parts.sireQuery : parts.damQuery;
    const damQuery = damSide === 'first' ? parts.sireQuery : parts.damQuery;
    const unknownParent = /\?/.test(parts.sireQuery) || /\?/.test(parts.damQuery);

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
        sireQuery,
        damQuery,
        sireId: sire.id,
        damId: dam.id,
        sexResolvedOrder: swappedBySex,
        status: 'matched',
        note: swappedBySex ? 'Sire and dam read from the recorded sexes.' : '',
      });
      return;
    }

    const missing: string[] = [];
    if (!sire) missing.push(`sire "${sireQuery}"`);
    if (!dam) missing.push(`dam "${damQuery}"`);
    rows.push({
      ...base,
      speciesCode: parts.code,
      speciesName,
      sireQuery,
      damQuery,
      sireId: sire?.id || '',
      damId: dam?.id || '',
      sireSuggestionId: sireSuggestion,
      damSuggestionId: damSuggestion,
      sexResolvedOrder: swappedBySex,
      status: 'animal-unmatched',
      skipKind: unknownParent ? 'unknown-parent' : 'animals-not-in-herd',
      note: unknownParent
        ? `No ${speciesName} animal matches ${missing.join(' and ')}. The title names an unknown parent (?), so it stays skipped until you choose the real animal.`
        : `No ${speciesName} animal matches ${missing.join(' and ')}.`,
    });
  });

  return rows;
}


/**
 * A dated calendar entry that is a chore rather than a pairing, e.g.
 * `Palpation Check: Briar (× Marshal) [Rabbit]` or `GOAT - Trim hooves`.
 *
 * It is a candidate only: the review decides whether it becomes a task, and nothing is written here.
 */
export interface CalendarImportTaskRow {
  eventId: string;
  summary: string;
  dateIso: string;
  /** The title with the species prefix, the bracket tag and the pairing note removed. */
  title: string;
  speciesCode: string;
  /** The species the title settles on, or `''` when the keeper must pick one. */
  speciesName: string;
  /** The animal name or tattoo the title names, or `''`. */
  animalHint: string;
  /** The herd animal the hint matches in that species, or `''`. */
  animalId: string;
  /** A saved task on the same day and title, which makes this row start on Skip. */
  existingTaskId: string;
  /** Why the row needs the keeper, or `''` when it is ready. */
  note: string;
}

/** A trailing `[Rabbit]` tag, which names the species for a chore entry. */
const TRAILING_SPECIES_TAG = /\s*\[([^\]]{1,40})\]\s*$/;

/**
 * Entries that stay out of the task list: shows, kindling records and pen labels are notes, and a
 * pairing title that the matcher already refused must not come back as a chore.
 */
const NOT_A_TASK = /^\s*(?:show\b|box\b|kindled\b|kindling\b|bred\b|due\b)/i;

/** `Palpation Check: Briar (× Marshal)` splits into the chore and the animal it names. */
const TASK_ANIMAL_HINT = /^(.+?)\s*[:\-–—]\s*([^:()]+?)\s*(?:\([^)]*\))?\s*$/;

/**
 * Reads the dated chores out of a calendar. The pairing matcher keeps its own rows; this one only
 * reads titles that are not pairings, so a calendar with both reads into two honest lists.
 */
/** Drops a trailing `[Rabbit]` or `(Rabbit)` tag that names a known species. */
function withoutTrailingSpeciesTag(text: string, speciesNames: string[]): string {
  const trimmed = text.trim();
  const match = /\s*(?:\[([^\]]{1,40})\]|\(([^)]{1,40})\))\s*$/.exec(trimmed);
  if (!match) return trimmed;
  const tag = (match[1] || match[2] || '').trim().toLowerCase();
  if (!speciesNames.some((name) => name.toLowerCase() === tag)) return trimmed;
  return trimmed.slice(0, match.index).trim();
}

export function matchCalendarTaskEvents(params: {
  events: CalendarImportEventInput[];
  speciesProfiles: SpeciesProfile[];
  animals: Animal[];
  settings?: unknown;
  dateWindow?: CalendarImportDateWindow;
  /** Saved tasks, so a chore already on that day starts on Skip. */
  existingTasks?: Array<{ id: string; title: string; dueDateIso: string; species: string }>;
}): CalendarImportTaskRow[] {
  const settings = normalizeCalendarImportSettings(params.settings);
  const speciesNames = params.speciesProfiles.map((profile) => profile.name);
  const herdSpecies = Array.from(
    new Set(
      params.animals
        .filter((animal) => !animal.archived && animal.species)
        .map((animal) => animal.species)
    )
  );
  const fallbackSpecies = calendarImportFallbackSpecies(
    settings,
    herdSpecies.length > 0 ? herdSpecies : speciesNames
  );
  const existingTasks = params.existingTasks ?? [];
  const rows: CalendarImportTaskRow[] = [];

  params.events.forEach((event, index) => {
    const dayIso = calendarImportDayIso(event.dateIso);
    if (isCalendarImportDateUnreadable(event.dateIso)) return;
    if (params.dateWindow && !isCalendarImportDateInWindow(dayIso, params.dateWindow)) return;
    const summary = (event.summary || '').trim();
    if (!summary || event.skipReason) return;
    // A pairing is the other list's business.
    if (parseCalendarEventTitle(summary)) return;

    const tagMatch = TRAILING_SPECIES_TAG.exec(summary);
    const tagName = tagMatch ? tagMatch[1].trim() : '';
    const withoutTag = tagMatch ? summary.slice(0, tagMatch.index) : summary;
    if (NOT_A_TASK.test(withoutTag)) return;
    // `Rabbit Show - Anytown` and `T057 - Kindled (Jake)` are notes about a show or a kindling, not
    // chores the keeper keeps in the task list.
    if (/\bshows?\b/i.test(withoutTag) || /\bkindled?\b/i.test(withoutTag)) return;

    const codeMatch = CODE_PREFIX.exec(withoutTag);
    let code = '';
    let rest = withoutTag;
    if (codeMatch) {
      const assigned = speciesNames.some(
        (name) => speciesCodeFor(settings, name) === codeMatch[1].toUpperCase()
      );
      if (assigned) {
        code = codeMatch[1].toUpperCase();
        rest = codeMatch[2].trim();
      }
    }

    // A species name can also open the title (`GOAT - Trim hooves`, `Goat - Trim hooves`).
    if (!code && !tagName) {
      const firstWord = rest.split(/[\s\-–—:]+/)[0] || '';
      const namedSpecies = speciesNames.find(
        (name) => name.toLowerCase() === firstWord.toLowerCase()
      );
      if (namedSpecies) {
        code = speciesCodeFor(settings, namedSpecies);
        rest = rest.slice(firstWord.length).replace(/^\s*[-–—:.]*\s*/, '');
      }
    }

    const taggedSpecies = tagName
      ? speciesNames.find((name) => name.toLowerCase() === tagName.toLowerCase()) || ''
      : '';
    let speciesName = '';
    if (code) {
      speciesName = speciesNames.find((name) => speciesCodeFor(settings, name) === code) || '';
    } else if (taggedSpecies) {
      speciesName = taggedSpecies;
    } else if (fallbackSpecies) {
      speciesName = fallbackSpecies;
    }
    if (!speciesName && herdSpecies.length === 1) speciesName = herdSpecies[0];

    const hintMatch = TASK_ANIMAL_HINT.exec(rest);
    const title = (hintMatch ? hintMatch[1] : rest).trim();
    const animalHint = hintMatch ? hintMatch[2].trim() : '';
    if (!title) return;

    const animal = animalHint
      ? findExact(
          params.animals,
          speciesName,
          normalizeAnimalQueryKey(animalHint),
          settings.identifierField
        )
      : null;
    // An exported task comes back as `<saved title> [Rabbit]`, or with the animal appended when the
    // saved title did not name one. Compare the saved title against both the short chore title and
    // the full title without the species tag, so a task exported and imported again starts on Skip
    // instead of being offered as a duplicate.
    const rowTitleKeys = new Set([
      normalizeAnimalQueryKey(title),
      normalizeAnimalQueryKey(withoutTag),
    ]);
    const existing = existingTasks.find(
      (task) =>
        task.dueDateIso === dayIso &&
        rowTitleKeys.has(
          normalizeAnimalQueryKey(withoutTrailingSpeciesTag(task.title, speciesNames))
        ) &&
        (!speciesName || task.species === speciesName)
    );

    rows.push({
      eventId: event.eventId || `event-${index}`,
      summary,
      dateIso: dayIso,
      title,
      speciesCode: code,
      speciesName,
      animalHint,
      animalId: animal?.id || '',
      existingTaskId: existing?.id || '',
      note: !speciesName
        ? 'This chore has no species yet. Pick one or skip it.'
        : animalHint && !animal
          ? `"${animalHint}" matches no ${speciesName} animal, so the task stays unlinked.`
          : existing
            ? 'This task is already saved on that day — starts on Skip.'
            : '',
    });
  });

  return rows;
}
