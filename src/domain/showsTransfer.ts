/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Carries show events out as their own file and brings them back in.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One JSON transfer envelope for `ShowEvent` rows. The file names its own kind and version; the
 * planner reads rows through the shared backup show parser and reports rows read and rows added.
 */
import { buildEmptyFallbackSettings, isSameSpecies, nowIsoUtc, type Animal, type ShowEvent, SHOW_AWARD_OPTIONS } from './models';
import { slugifySegment } from './inputSanitization';
import { normalizeShowResults, mergeEnteredAnimalIdsWithResults } from './showResults';
import { parseWorkspaceBackupHerdRecords } from './workspaceBackupParsing';
import { todayDateIso } from './models';

export const SHOWS_TRANSFER_KIND = 'shows';
export const SHOWS_TRANSFER_VERSION = 1;

export interface ShowsTransferFile {
  kind: typeof SHOWS_TRANSFER_KIND;
  version: typeof SHOWS_TRANSFER_VERSION;
  exportedAtIso: string;
  shows: ShowEvent[];
}

export interface ShowsImportPlan {
  shows: ShowEvent[];
  rowsRead: number;
  rowsAdded: number;
  existing: number;
  notes: string[];
}

/** Dated filename for a show transfer file. */
export function buildShowsTransferFileName(
  workspaceName: string | undefined,
  speciesName?: string,
  dateSlug?: string
): string {
  const trimmed = (workspaceName || '').trim();
  const prefix = !trimmed || trimmed.toLowerCase() === 'my workspace' ? 'pedigree' : slugifySegment(trimmed, 'pedigree');
  const species = speciesName?.trim() ? `-${slugifySegment(speciesName, 'species')}` : '';
  return `${prefix}${species}-shows-v${SHOWS_TRANSFER_VERSION}-${dateSlug || todayDateIso()}.json`;
}

/** Serializes the shows for one species (or all) with their kind and version. */
export function exportShowsTransferJson(
  shows: ShowEvent[],
  options: { speciesName?: string; exportedAtIso?: string } = {}
): string {
  const species = options.speciesName?.trim();
  const rows = shows
    .filter((show) => !species || isSameSpecies(show.species, species))
    .map((show) => {
      const results = normalizeShowResults(show.results ?? [], { dropEmpty: false });
      const showWithoutRev = { ...show };
      delete showWithoutRev._rev;
      return {
        ...showWithoutRev,
        enteredAnimalIds: mergeEnteredAnimalIdsWithResults(show.enteredAnimalIds ?? [], results),
        ...(results.length > 0 ? { results } : { results: undefined }),
      };
    });
  const file: ShowsTransferFile = {
    kind: SHOWS_TRANSFER_KIND,
    version: SHOWS_TRANSFER_VERSION,
    exportedAtIso: options.exportedAtIso || nowIsoUtc(),
    shows: rows,
  };
  return JSON.stringify(file, null, 2);
}

/** Parses a show transfer file, refuses another kind/version, and plans new rows. */
export function planShowsTransferImport(
  rawText: string,
  existingShows: ShowEvent[],
  animals: Animal[],
  options: { nowIso?: string } = {}
): ShowsImportPlan {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Shows file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Shows file is not a valid JSON object.');
  }
  const envelope = parsed as Record<string, unknown>;
  if (envelope.kind !== SHOWS_TRANSFER_KIND) {
    throw new Error('This file is not a Shows export (missing kind "shows").');
  }
  if (envelope.version !== SHOWS_TRANSFER_VERSION) {
    throw new Error(`Shows file version ${String(envelope.version)} is not supported by this build.`);
  }
  if (!Array.isArray(envelope.shows)) {
    throw new Error('Shows file has no shows array.');
  }
  const rawShows = envelope.shows;
  const animalById = new Map(animals.map((animal) => [animal.id, animal]));
  const knownIds = new Set(existingShows.map((show) => show.id));
  const allowedAwards = new Set<string>(SHOW_AWARD_OPTIONS.map((opt) => opt.code));
  const notes: string[] = [];
  const noteSet = new Set<string>();
  const addNote = (note: string) => {
    if (!noteSet.has(note)) {
      noteSet.add(note);
      notes.push(note);
    }
  };
  const shows: ShowEvent[] = [];
  let existing = 0;
  for (const rawRow of rawShows) {
    if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
      addNote('Skipped: this row has no usable show name.');
      continue;
    }
    const row = rawRow as Record<string, unknown>;
    const rowName = typeof row.name === 'string' ? row.name.trim() : '';
    if (!rowName) {
      addNote('Skipped: this row has no usable show name.');
      continue;
    }
    const rawAwards = Array.isArray(row.results)
      ? (row.results as unknown[]).flatMap((r) =>
          r && typeof r === 'object' && !Array.isArray(r) && Array.isArray((r as Record<string, unknown>).awards)
            ? ((r as Record<string, unknown>).awards as unknown[]).filter((a): a is string => typeof a === 'string')
            : []
        )
      : [];
    const hasUnknownAward = rawAwards.some((a) => !allowedAwards.has(a.trim().toUpperCase()));
    const parsedShow = parseWorkspaceBackupHerdRecords(
      { shows: [row] },
      options.nowIso || nowIsoUtc(),
      animalById,
      buildEmptyFallbackSettings()
    ).shows[0];
    if (!parsedShow) {
      addNote('Skipped: this row has no usable show name.');
      continue;
    }
    if (knownIds.has(parsedShow.id)) {
      existing += 1;
      addNote('Already in this workspace, so it was skipped.');
      continue;
    }
    let missingAnimal = false;
    const knownAnimalIds = new Set(animals.map((a) => a.id));
    const keptResults = (parsedShow.results ?? []).filter((r) => {
      if (knownAnimalIds.has(r.animalId)) return true;
      missingAnimal = true;
      return false;
    });
    const keptEntered = parsedShow.enteredAnimalIds.filter((id) => {
      if (knownAnimalIds.has(id)) return true;
      missingAnimal = true;
      return false;
    });
    if (missingAnimal) {
      addNote('Some linked animals were not found, so their links were left empty.');
    }
    if (hasUnknownAward) {
      addNote('Awards not in the list were left out.');
    }
    const cleanedShow: ShowEvent = {
      ...parsedShow,
      enteredAnimalIds: mergeEnteredAnimalIdsWithResults(keptEntered, keptResults),
      results: keptResults.length > 0 ? keptResults : undefined,
    };
    knownIds.add(cleanedShow.id);
    shows.push(cleanedShow);
  }
  return {
    shows,
    rowsRead: rawShows.length,
    rowsAdded: shows.length,
    existing,
    notes,
  };
}
