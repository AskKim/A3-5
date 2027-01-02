/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The few settings a calendar import needs — what code each species answers to,
 * which of an animal's names the calendar text uses, and which way round a pairing is written.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar import settings and the species code they key on.
 *
 * A species code is the 2–3 letter or number token a keeper puts at the front of a calendar entry
 * (`RAB - bred Buck x Dam`) so the importer knows which species the entry belongs to before it tries
 * to match animals. Three rules hold here, all of them testable without React or storage:
 *
 * 1. A code is 2–3 characters of `A–Z` or `0–9`, stored uppercase. Case is never significant —
 *    `rab`, `Rab` and `RAB` are the same code — so comparison is always on the normalized form.
 * 2. One code maps to one species. `normalizeCalendarImportSettings` keeps the first claim in
 *    species-name order and drops later duplicates rather than letting two species share a prefix.
 * 3. Codes are keyed by species *name*, not id: every animal, breeding, task and care log already
 *    carries the species name, so matching reads the same string the rest of the app uses, and a
 *    workspace that renames a species simply re-assigns its code.
 *
 * Everything is additive and optional: an older workspace has no `calendarImport` block, and the
 * defaults (no codes, animal name, either order, no-code titles off) leave the importer with nothing
 * to match until the keeper sets it up.
 */

/** Which animal string the calendar entry is expected to contain. */
type CalendarImportIdentifierField = 'name' | 'tattoo' | 'full';

/** Which way round a pairing is written: `sire x dam`, `dam x sire`, or "try both". */
type CalendarImportPairOrder = 'either' | 'sire-first' | 'dam-first';

export interface CalendarImportSettings {
  /** Normalized species name -> 2–3 character code. One code per species, one species per code. */
  speciesCodes: Record<string, string>;
  identifierField: CalendarImportIdentifierField;
  pairOrder: CalendarImportPairOrder;
  /**
   * "My calendar titles have no species code" — off unless the keeper turns it on. When it is on, a
   * title with no recognized code belongs to `defaultSpeciesName` and its first word is the verb.
   */
  titlesHaveNoSpeciesCode: boolean;
  /** The species a title with no code belongs to, when `titlesHaveNoSpeciesCode` is on. */
  defaultSpeciesName: string;
}

export const DEFAULT_CALENDAR_IMPORT_SETTINGS: CalendarImportSettings = {
  speciesCodes: {},
  identifierField: 'name',
  pairOrder: 'either',
  titlesHaveNoSpeciesCode: false,
  defaultSpeciesName: '',
};

/** The pattern every code satisfies after normalisation. */
const SPECIES_CALENDAR_CODE_PATTERN = /^[A-Z0-9]{2,3}$/;

/**
 * Normalizes a typed code. Case, spaces and punctuation are dropped so `rab`, ` Rab ` and `R.A.B`
 * all become `RAB`; anything that is not 2–3 alphanumerics becomes `''`, which callers read as
 * "no code" rather than as a bad code to keep.
 */
export function normalizeSpeciesCalendarCode(raw: unknown): string {
  const cleaned = String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  return SPECIES_CALENDAR_CODE_PATTERN.test(cleaned) ? cleaned : '';
}

/** Trims a species name the way the settings map keys it. */
function normalizeSpeciesCodeKey(raw: unknown): string {
  return String(raw ?? '').trim();
}

/**
 * Reads the code assigned to a species name, or `''`. Comparison is case-insensitive on the species
 * name too, because imported v1 backups carried `rabbit` where newer workspaces store `Rabbit`.
 */
export function speciesCodeFor(
  settings: CalendarImportSettings,
  speciesName: string
): string {
  const wanted = normalizeSpeciesCodeKey(speciesName).toLowerCase();
  if (!wanted) return '';
  for (const [name, code] of Object.entries(settings.speciesCodes)) {
    if (normalizeSpeciesCodeKey(name).toLowerCase() === wanted) return code;
  }
  return '';
}

/** The species that already owns `code`, or `null`. Pass `exceptSpecies` to allow re-saving itself. */
export function speciesClaimingCode(
  settings: CalendarImportSettings,
  code: string,
  exceptSpecies?: string
): string | null {
  const wanted = normalizeSpeciesCalendarCode(code);
  if (!wanted) return null;
  const except = normalizeSpeciesCodeKey(exceptSpecies).toLowerCase();
  for (const [name, assigned] of Object.entries(settings.speciesCodes)) {
    if (assigned !== wanted) continue;
    if (except && normalizeSpeciesCodeKey(name).toLowerCase() === except) continue;
    return normalizeSpeciesCodeKey(name);
  }
  return null;
}

/**
 * Fills every import setting from defaults, rejecting invalid values and keeping the code map
 * one-to-one: the first species (in sorted order, so the result never depends on key insertion)
 * keeps a duplicated code and the later species loses it rather than silently sharing a prefix.
 */
export function normalizeCalendarImportSettings(raw?: unknown): CalendarImportSettings {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawCodes = obj.speciesCodes;
  const codes: Record<string, string> = {};
  const claimed = new Set<string>();

  if (rawCodes && typeof rawCodes === 'object') {
    const entries = Object.entries(rawCodes as Record<string, unknown>)
      .map(([name, code]) => [normalizeSpeciesCodeKey(name), normalizeSpeciesCalendarCode(code)])
      .filter(([name, code]) => Boolean(name) && Boolean(code))
      .sort((a, b) => a[0].localeCompare(b[0]));
    for (const [name, code] of entries) {
      if (claimed.has(code)) continue;
      claimed.add(code);
      codes[name] = code;
    }
  }

  const identifierField: CalendarImportIdentifierField =
    obj.identifierField === 'tattoo' || obj.identifierField === 'full'
      ? obj.identifierField
      : DEFAULT_CALENDAR_IMPORT_SETTINGS.identifierField;
  const pairOrder: CalendarImportPairOrder =
    obj.pairOrder === 'sire-first' || obj.pairOrder === 'dam-first'
      ? obj.pairOrder
      : DEFAULT_CALENDAR_IMPORT_SETTINGS.pairOrder;
  // Off unless the keeper turned it on: an older workspace, and every keeper who never asked for it,
  // keeps the species-code behavior they had.
  const titlesHaveNoSpeciesCode = obj.titlesHaveNoSpeciesCode === true;
  const defaultSpeciesName = normalizeSpeciesCodeKey(obj.defaultSpeciesName);

  return { speciesCodes: codes, identifierField, pairOrder, titlesHaveNoSpeciesCode, defaultSpeciesName };
}

/**
 * The species a title with no code belongs to. A workspace with exactly one species needs no code
 * and no toggle: an unprefixed title belongs to that species. In a multi-species workspace the
 * answer is the species the keeper picked, only while `titlesHaveNoSpeciesCode` is on, or `''`
 * when the setting is off or the pick names a species the workspace no longer has.
 */
export function calendarImportFallbackSpecies(
  settings: CalendarImportSettings,
  speciesNames: string[]
): string {
  if (speciesNames.length === 1) return speciesNames[0];
  if (!settings.titlesHaveNoSpeciesCode) return '';
  const wanted = settings.defaultSpeciesName.toLowerCase();
  if (wanted) {
    const picked = speciesNames.find(
      (name) => normalizeSpeciesCodeKey(name).toLowerCase() === wanted
    );
    if (picked) return picked;
  }
  return '';
}

/**
 * Moves a species' calendar-import code and no-code default from its old name to its new name.
 * Key matching is the same trimmed, case-insensitive match the readers use.
 */
export function renameSpeciesInCalendarImportSettings(
  settings: CalendarImportSettings,
  oldName: string,
  newName: string
): CalendarImportSettings {
  const oldKey = normalizeSpeciesCodeKey(oldName).toLowerCase();
  const cleanNew = normalizeSpeciesCodeKey(newName);
  if (!oldKey || !cleanNew) return settings;
  const speciesCodes: Record<string, string> = {};
  for (const [name, code] of Object.entries(settings.speciesCodes)) {
    const nextName = normalizeSpeciesCodeKey(name).toLowerCase() === oldKey ? cleanNew : name;
    speciesCodes[nextName] = code;
  }
  const defaultSpeciesName =
    normalizeSpeciesCodeKey(settings.defaultSpeciesName).toLowerCase() === oldKey
      ? cleanNew
      : settings.defaultSpeciesName;
  return normalizeCalendarImportSettings({ ...settings, speciesCodes, defaultSpeciesName });
}

/** Returns the map with one species' code set (or cleared), re-normalizing the whole block. */
export function withSpeciesCalendarCode(
  raw: unknown,
  speciesName: string,
  code: string
): CalendarImportSettings {
  const current = normalizeCalendarImportSettings(raw);
  const key = normalizeSpeciesCodeKey(speciesName);
  const cleaned = normalizeSpeciesCalendarCode(code);
  if (!key) return current;
  // A code another species already holds is a save we refuse, not a clear we apply: without this the
  // write deleted this species' entry first and normalization then dropped the duplicate, so a keeper
  // who typed a taken code lost the code they had — the data loss the hint warns about but never blocks.
  if (cleaned && speciesClaimingCode(current, cleaned, key)) return current;
  // The reader is case-insensitive on the species name (a v1 backup carries `rabbit` where the
  // editor saves `Rabbit`), so the writer has to be too: replacing only the exact spelling left the
  // old code in place on clear, and a duplicate spelling there loses the save to the sort order.
  const wanted = key.toLowerCase();
  const next: Record<string, string> = {};
  for (const [name, assigned] of Object.entries(current.speciesCodes)) {
    if (normalizeSpeciesCodeKey(name).toLowerCase() === wanted) continue;
    next[name] = assigned;
  }
  if (cleaned) next[key] = cleaned;
  return normalizeCalendarImportSettings({ ...current, speciesCodes: next });
}
