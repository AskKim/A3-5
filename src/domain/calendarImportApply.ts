/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns a keeper's answer about each calendar row — use a herd animal, create the
 * animal the title names, or skip — into the pairings to save and the rows that stay behind, with the
 * reason each one stays.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar import decisions: titled rows and one answer per row in, pairings and a named skip list out.
 *
 * A row the matcher could not place is the stranded case: the breeding is in the keeper's calendar and
 * its animals are not in the herd, so nothing lands. The row keeps the names the title carried
 * (`sireQuery` / `damQuery`) and the species the code resolved to, which is everything the pairing
 * needs to name the animal to create.
 *
 * The rules, all testable without React or storage:
 *
 * - One row, one decision. `herd` needs two herd animals; `create` keeps whichever side already
 *   matched and names the other after the title; `skip` is reported, never dropped.
 * - A row with no species (an unassigned code, or a title that is not a pairing) and a row with no date
 *   can only be skipped — there is no species to create an animal under and no bred date to save.
 * - `create` first looks for the named animal in the herd, so a title that matches an existing record
 *   never adds a duplicate; a title that names the same animal on both sides is refused.
 * - The status comes from the title: `bred`, however it was dictated, means `Bred`.
 */
import type { Animal, BreedingRecord, BreedingStatus, SpeciesProfile } from './models';
import { addDaysIso, resolveSpeciesProfile } from './models';
import { resolveEffectiveSpeciesProfileForBreeding } from './taskMaster';
import {
  CALENDAR_IMPORT_UNREADABLE_DATE_REASON,
  calendarImportDayIso,
  calendarTitleBreedingStatus,
  isCalendarImportDateInWindow,
  isCalendarImportDateUnreadable,
  normalizeAnimalQueryKey,
  type CalendarImportDateWindow,
  type CalendarImportRow,
} from './calendarImportMatching';

/** The keeper's answer for one row. */
export type CalendarImportRowChoice = 'herd' | 'create' | 'skip';

/** One row's answer, with the herd picks that answer carries. */
export interface CalendarImportRowAnswer {
  choice: CalendarImportRowChoice;
  sireId?: string;
  damId?: string;
}

/** One side of a pairing: a herd animal, or a name the title carried that the save will create. */
interface CalendarImportSide {
  animalId: string;
  name: string;
  create: boolean;
}

/** A pairing ready to be written. */
interface CalendarImportPairing {
  eventId: string;
  speciesName: string;
  /** The date the entry carried, which is the due date when `dateKind` is `due`. */
  entryDateIso: string;
  dateKind: 'bred' | 'due';
  /** The bred date to save: the entry's own date, or the due date worked back by the gestation. */
  bredDateIso: string;
  status: BreedingStatus;
  sire: CalendarImportSide;
  dam: CalendarImportSide;
}

/** A row that will not be written, and the plain reason it stays behind. */
interface CalendarImportSkippedRow {
  eventId: string;
  summary: string;
  reason: string;
}

interface CalendarImportPlan {
  pairings: CalendarImportPairing[];
  skipped: CalendarImportSkippedRow[];
}

/**
 * A breeding already saved with the same species, sire, dam and bred date. The review offers the
 * likely match to the keeper instead of writing another breeding or skipping it in silence.
 */
export function findExistingBreeding(
  breedings: BreedingRecord[],
  pairing: Pick<CalendarImportPairing, 'speciesName' | 'bredDateIso' | 'sire' | 'dam'>
): BreedingRecord | undefined {
  const sameSide = (aId: string, aName: string, bId: string, bName: string) => {
    const key = normalizeAnimalQueryKey(aName);
    return Boolean((aId && bId && aId === bId) || (key && key === normalizeAnimalQueryKey(bName)));
  };
  return breedings.find(
    (b) =>
      b.species === pairing.speciesName &&
      b.bredDateIso === pairing.bredDateIso &&
      sameSide(pairing.sire.animalId, pairing.sire.name, b.sireId, b.sireName) &&
      sameSide(pairing.dam.animalId, pairing.dam.name, b.damId, b.damName)
  );
}

/** The skip reason for a Bred/Due pair that describes the same mating twice. */
export const CALENDAR_IMPORT_DUPLICATE_REASON =
  'Same pairing and bred date as an earlier calendar entry — not added twice.';

/**
 * The answer a row starts on, so the review is usable without touching every row:
 *
 * - a matched row already has its two animals, so it starts on `herd`;
 * - an unmatched row with no resolved animal on either side starts on `create`, which is the stranded
 *   case this work exists for;
 * - an unmatched row that resolved one side starts on `herd`, because the other side is a suggestion
 *   the keeper has not confirmed — a suggestion nobody confirmed must not become a record;
 * - a row with no species, or one that is not a pairing, starts on `skip` and is reported.
 */
export function defaultCalendarImportChoice(row: CalendarImportRow): CalendarImportRowChoice {
  if (row.status === 'matched') return 'herd';
  if (row.skipKind === 'unknown-parent') return 'skip';
  if (!row.speciesName) return 'skip';
  return row.sireId || row.damId ? 'herd' : 'create';
}

/** A herd animal by id, only when it belongs to the row's species and is not archived. */
function herdAnimal(animals: Animal[], speciesName: string, id: string): Animal | null {
  if (!id) return null;
  const found = animals.find((animal) => animal.id === id);
  if (!found || found.archived) return null;
  return found.species === speciesName ? found : null;
}

/** A herd animal the title already names, so a `create` answer never adds a duplicate. */
function namedHerdAnimal(animals: Animal[], speciesName: string, query: string): Animal | null {
  const key = normalizeAnimalQueryKey(query);
  if (!key) return null;
  return (
    animals.find(
      (animal) =>
        animal.species === speciesName &&
        !animal.archived &&
        (normalizeAnimalQueryKey(animal.name) === key ||
          normalizeAnimalQueryKey(animal.tattoo) === key)
    ) ?? null
  );
}

/**
 * Resolves every row to a pairing or a named skip. The order is the calendar's, so the keeper reads
 * the saved pairings and the skips in the order they wrote them.
 */
export function resolveCalendarImportPlan(params: {
  rows: CalendarImportRow[];
  answers?: Record<string, CalendarImportRowAnswer> | undefined;
  animals: Animal[];
  /** The species profiles, so a `Due` entry can be worked back by that species' gestation. */
  speciesProfiles?: SpeciesProfile[] | undefined;
  /** The same inclusive window the matcher used, enforced again so no outside row can apply. */
  dateWindow?: CalendarImportDateWindow | undefined;
}): CalendarImportPlan {
  const plan: CalendarImportPlan = { pairings: [], skipped: [] };
  // A Bred entry and its matching Due entry (or a repeated title on the same day) describe one
  // pairing. The pairing key includes the bred date, so a true later rebreeding still lands.
  const seenPairings = new Set<string>();

  for (const row of params.rows) {
    const recordSkippedRow = (reason: string) =>
      plan.skipped.push({ eventId: row.eventId, summary: row.summary, reason });

    if (isCalendarImportDateUnreadable(row.dateIso)) {
      recordSkippedRow(CALENDAR_IMPORT_UNREADABLE_DATE_REASON);
      continue;
    }
    const entryDateIso = calendarImportDayIso(row.dateIso);
    if (params.dateWindow && !isCalendarImportDateInWindow(entryDateIso, params.dateWindow)) {
      recordSkippedRow('Outside the date window. Widen it or skip it.');
      continue;
    }
    if (!row.speciesName) {
      recordSkippedRow(
        row.status === 'unparsed'
          ? row.skipKind === 'missing-title'
            ? 'No title, so nothing can be saved. Fix it or skip it.'
            : 'Not a pairing, so nothing can be saved. Fix it or skip it.'
          : row.speciesCode
            ? `Code ${row.speciesCode} has no species. Assign one or skip it.`
            : row.note || 'Species unclear. Pick a species or skip it.'
      );
      continue;
    }
    if (!entryDateIso) {
      recordSkippedRow('No date to save. Add a date or skip it.');
      continue;
    }

    const answer = params.answers?.[row.eventId];
    const choice = answer?.choice ?? defaultCalendarImportChoice(row);
    if (choice === 'skip') {
      recordSkippedRow(
        row.skipKind === 'unknown-parent'
          ? 'The title names an unknown parent (?), so there is no animal to create. Choose both animals from your herd to save it.'
          : 'Skipped by you.'
      );
      continue;
    }
    if (row.skipKind === 'unknown-parent' && choice === 'create') {
      recordSkippedRow('The title names an unknown parent (?), so there is no animal to create.');
      continue;
    }

    let sire = herdAnimal(params.animals, row.speciesName, answer?.sireId || row.sireId);
    let dam = herdAnimal(params.animals, row.speciesName, answer?.damId || row.damId);

    if (choice === 'herd') {
      if (!sire || !dam) {
        recordSkippedRow('Choose both animals from your herd to save this pairing.');
        continue;
      }
    } else {
      if (!sire) sire = namedHerdAnimal(params.animals, row.speciesName, row.sireQuery);
      if (!dam) dam = namedHerdAnimal(params.animals, row.speciesName, row.damQuery);
      if (!sire && !row.sireQuery.trim()) {
        recordSkippedRow('The title names no sire, so there is no animal to create.');
        continue;
      }
      if (!dam && !row.damQuery.trim()) {
        recordSkippedRow('The title names no dam, so there is no animal to create.');
        continue;
      }
    }

    const sireName = (sire?.name || row.sireQuery).trim();
    const damName = (dam?.name || row.damQuery).trim();
    // A pairing needs two different animals: the same record on both sides, or the same name on both
    // sides of a create, would save a pairing with itself.
    if (
      (sire && dam && sire.id === dam.id) ||
      (!sire && !dam && normalizeAnimalQueryKey(sireName) === normalizeAnimalQueryKey(damName))
    ) {
      recordSkippedRow('The title names the same animal as both parents.');
      continue;
    }

    // A `Due` entry states the due date, so the bred date is the entry's date minus the effective
    // gestation — the same dam-first breed profile the Breeding page uses when it saves the pairing.
    const gestationDays = resolveEffectiveSpeciesProfileForBreeding(
      resolveSpeciesProfile(row.speciesName, params.speciesProfiles ?? []),
      dam,
      sire
    ).profile.gestationDays;
    const bredDateIso =
      row.dateKind === 'due' ? addDaysIso(entryDateIso, -gestationDays) : entryDateIso;

    const pairingKey = [
      row.speciesName,
      sire ? `id:${sire.id}` : `name:${normalizeAnimalQueryKey(sireName)}`,
      dam ? `id:${dam.id}` : `name:${normalizeAnimalQueryKey(damName)}`,
      bredDateIso,
    ].join('|');
    if (seenPairings.has(pairingKey)) {
      recordSkippedRow(CALENDAR_IMPORT_DUPLICATE_REASON);
      continue;
    }
    seenPairings.add(pairingKey);

    plan.pairings.push({
      eventId: row.eventId,
      speciesName: row.speciesName,
      entryDateIso,
      dateKind: row.dateKind,
      bredDateIso,
      status: calendarTitleBreedingStatus(row.summary),
      sire: { animalId: sire?.id || '', name: sireName, create: !sire },
      dam: { animalId: dam?.id || '', name: damName, create: !dam },
    });
  }

  return plan;
}
