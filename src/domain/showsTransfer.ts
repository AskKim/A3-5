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
import { buildEmptyFallbackSettings, isSameSpecies, nowIsoUtc, type Animal, type ShowEvent } from './models';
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
      return {
        ...show,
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
  const rawShows = Array.isArray(envelope.shows) ? envelope.shows : [];
  const animalById = new Map(animals.map((animal) => [animal.id, animal]));
  const parsedShows = parseWorkspaceBackupHerdRecords(
    { shows: rawShows },
    options.nowIso || nowIsoUtc(),
    animalById,
    buildEmptyFallbackSettings()
  ).shows;
  const knownIds = new Set(existingShows.map((show) => show.id));
  const shows: ShowEvent[] = [];
  for (const show of parsedShows) {
    if (knownIds.has(show.id)) continue;
    knownIds.add(show.id);
    shows.push(show);
  }
  return {
    shows,
    rowsRead: rawShows.length,
    rowsAdded: shows.length,
    existing: rawShows.length - shows.length,
  };
}
