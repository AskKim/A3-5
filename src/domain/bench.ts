/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The logic behind the fast entry screen: it queues the next animal so chores can be logged in a run down the cages.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript "Bench" Fast Sequential Batch Entry Engine (`src/domain/bench.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) calls.
 *
 * Builds species-isolated, cage-row-walkable sequential chore queues and converts
 * rapid cage-side inputs (weights, body condition scores, nail trims, cage moves)
 * into clean `CareLog` records and `Animal` updates ready for atomic persistence.
 */

import { isCageOccupyingAnimal, normalizeCageLabelKey } from './alerts';
import { foldSearchText } from './inputSanitization';
import {
  BodyConditionScale,
  NEW_BODY_CONDITION_SCALE,
  resolveBodyConditionScale,
} from './bodyConditionScale';
import {
  Animal,
  CageLocation,
  CareLog,
  generateUuid,
  isSameSpecies,
  nowIsoUtc,
  todayDateIso,
  YMD_DATE,
} from './models';
import { bumpRecordRevision } from './syncOutbox';

export type BenchFocusMode = 'all' | 'weight' | 'bcs' | 'nail_trim' | 'cage_move';

export type BenchStatusFilter = 'housing' | 'active_only' | 'junior_only';

export const BENCH_SECTION_ALL = '__ALL__';
export const BENCH_SECTION_UNASSIGNED = '__UNASSIGNED__';

/**
 * Standard 1–9 Body Condition Score quick-tap presets (1 = thin, 5 = ideal, 9 = obese).
 */
export const BENCH_BCS_PRESETS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

interface BenchRowItem {
  animal: Animal;
  cage: CageLocation | null;
  cageLabel: string;
  sectionLabel: string;
  hasAssignedCage: boolean;
  latestBcs: number;
  latestBcsScale: BodyConditionScale;
  latestBcsDateIso: string;
  latestNailTrimDateIso: string;
}

interface BenchFilterOptions {
  speciesName: string;
  sectionFilter?: string;
  statusFilter?: BenchStatusFilter;
  searchQuery?: string;
  /** Exact breed text to walk only, or `''` for every breed. View only: no record changes. */
  breedFilter?: string;
  /**
   * When true the Cages module is hidden: stored `cageLocation` values are kept on the records but
   * ignored for queuing, section filtering, searching and sorting, so the walk runs the non-cage
   * lane (name/tattoo order) over the same animals.
   */
  ignoreCages?: boolean;
}

export interface BenchBatchEntryDraft {
  animalId: string;
  dateIso?: string;
  /** Weight measurement in integer grams; omit or <= 0 to skip logging weight. */
  weightGrams?: number;
  /** Body Condition Score on the 1–9 scale; omit or <= 0 to skip logging BCS. */
  bodyConditionScore?: number;
  /** True when nail trim / hoof grooming was performed. */
  nailTrimDone?: boolean;
  /** Optional custom title override for nail trim log. */
  nailTrimTitle?: string;
  /** Target cage/pen label (`""` unassigns); undefined leaves cage unchanged. */
  targetCageLocation?: string;
  /** Optional note attached to logged care entries. */
  notes?: string;
}

interface BenchCommitPlan {
  careLogs: CareLog[];
  updatedAnimal: Animal | null;
  summaryParts: string[];
  hasChanges: boolean;
}

/**
 * Extracts distinct non-empty physical cage row / section names for a single species,
 * sorted naturally so row buttons match workspace layout (`Row A`, `Row B`, `Pasture 1`, etc.).
 */
export function extractSpeciesCageSections(
  cages: readonly CageLocation[],
  speciesName: string
): string[] {
  const seen = new Map<string, string>();
  for (const cage of cages) {
    if (!isSameSpecies(cage.species, speciesName)) continue;
    const clean = (cage.section || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, clean);
    }
  }
  return Array.from(seen.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  );
}

/**
 * Builds the sequential Bench walkthrough queue for a species, filtered by
 * cage row/section, housing status, and search text, and sorted naturally down the row.
 */
export function buildBenchQueue(params: {
  animals: readonly Animal[];
  cages: readonly CageLocation[];
  careLogs: readonly CareLog[];
  options: BenchFilterOptions;
}): BenchRowItem[] {
  const { animals, cages, careLogs, options } = params;
  const speciesName = options.speciesName;
  const sectionFilter = options.sectionFilter || BENCH_SECTION_ALL;
  const statusFilter = options.statusFilter || 'housing';
  const query = foldSearchText(options.searchQuery);
  const breedKey = (options.breedFilter || '').trim().toLowerCase();
  const ignoreCages = Boolean(options.ignoreCages);

  // Map species cages by normalized label
  const cageByLabelKey = new Map<string, CageLocation>();
  for (const cage of cages) {
    if (!isSameSpecies(cage.species, speciesName)) continue;
    const key = normalizeCageLabelKey(cage.label);
    if (key && !cageByLabelKey.has(key)) {
      cageByLabelKey.set(key, cage);
    }
  }

  // Single O(L) pass to gather latest BCS & latest Grooming & Hoof date per animal
  const latestBcsByAnimal = new Map<
    string,
    { score: number; dateIso: string; scale: BodyConditionScale; recordTimeIso: string }
  >();
  const latestTrimByAnimal = new Map<string, string>();

  for (const log of careLogs) {
    if (!isSameSpecies(log.species, speciesName) || !log.animalId) continue;
    const logDate = (log.dateIso || '').trim();

    if (typeof log.bodyConditionScore === 'number' && log.bodyConditionScore > 0) {
      const prev = latestBcsByAnimal.get(log.animalId);
      const logTime = (log.updatedAt || log.createdAt || '').trim();
      const dateOrder = prev ? logDate.localeCompare(prev.dateIso) : 0;
      if (
        !prev ||
        dateOrder > 0 ||
        (dateOrder === 0 && logTime.localeCompare(prev.recordTimeIso) >= 0)
      ) {
        latestBcsByAnimal.set(log.animalId, {
          score: log.bodyConditionScore,
          dateIso: logDate,
          scale: resolveBodyConditionScale(log),
          recordTimeIso: logTime,
        });
      }
    }

    if (log.type === 'Grooming & Hoof') {
      const prevTrim = latestTrimByAnimal.get(log.animalId);
      if (!prevTrim || logDate.localeCompare(prevTrim) > 0) {
        latestTrimByAnimal.set(log.animalId, logDate);
      }
    }
  }

  const rows: BenchRowItem[] = [];

  for (const animal of animals) {
    if (!isSameSpecies(animal.species, speciesName)) continue;
    if (!isCageOccupyingAnimal(animal)) continue;
    if (statusFilter === 'active_only' && animal.status !== 'Active') continue;
    if (statusFilter === 'junior_only' && animal.status !== 'Junior') continue;
    if (breedKey && (animal.breed || '').trim().toLowerCase() !== breedKey) continue;

    const rawCageLabel = ignoreCages ? '' : (animal.cageLocation || '').trim();
    const matchedCage = rawCageLabel
      ? cageByLabelKey.get(normalizeCageLabelKey(rawCageLabel)) ?? null
      : null;

    const hasAssignedCage = ignoreCages ? false : Boolean(rawCageLabel);
    const sectionLabel = ignoreCages
      ? ''
      : matchedCage?.section?.trim()
        ? matchedCage.section.trim()
        : hasAssignedCage
          ? 'Other Cages'
          : 'Unassigned';

    if (!ignoreCages) {
      if (sectionFilter === BENCH_SECTION_UNASSIGNED) {
        if (hasAssignedCage) continue;
      } else if (sectionFilter !== BENCH_SECTION_ALL) {
        if (sectionLabel.toLowerCase() !== sectionFilter.trim().toLowerCase()) {
          continue;
        }
      }
    }

    if (query) {
      const matches =
        foldSearchText(animal.name).includes(query) ||
        foldSearchText(animal.tattoo).includes(query) ||
        foldSearchText(rawCageLabel).includes(query) ||
        foldSearchText(sectionLabel).includes(query) ||
        foldSearchText(animal.breed).includes(query) ||
        foldSearchText(animal.variety).includes(query);
      if (!matches) continue;
    }

    const latestBcs = latestBcsByAnimal.get(animal.id);
    const latestTrim = latestTrimByAnimal.get(animal.id) || '';

    rows.push({
      animal,
      cage: ignoreCages ? null : matchedCage,
      cageLabel: rawCageLabel,
      sectionLabel,
      hasAssignedCage,
      latestBcs: latestBcs?.score ?? 0,
      latestBcsScale: latestBcs?.scale ?? NEW_BODY_CONDITION_SCALE,
      latestBcsDateIso: latestBcs?.dateIso ?? '',
      latestNailTrimDateIso: latestTrim,
    });
  }

  rows.sort((a, b) => {
    if (!ignoreCages) {
      // 1. Assigned cages before Unassigned
      if (a.hasAssignedCage !== b.hasAssignedCage) {
        return a.hasAssignedCage ? -1 : 1;
      }
      // 2. Section natural order (with "Other Cages" after named sections)
      if (a.sectionLabel !== b.sectionLabel) {
        if (a.sectionLabel === 'Other Cages') return 1;
        if (b.sectionLabel === 'Other Cages') return -1;
        const secCmp = a.sectionLabel.localeCompare(b.sectionLabel, undefined, {
          numeric: true,
          sensitivity: 'base',
        });
        if (secCmp !== 0) return secCmp;
      }
      // 3. Natural numeric cage label order (Hutch R-2 before Hutch R-10)
      if (a.cageLabel !== b.cageLabel) {
        const cageCmp = a.cageLabel.localeCompare(b.cageLabel, undefined, {
          numeric: true,
          sensitivity: 'base',
        });
        if (cageCmp !== 0) return cageCmp;
      }
    }
    // 4. Animal name & tattoo order (non-cage lane when cages are hidden)
    return (
      a.animal.name.localeCompare(b.animal.name, undefined, {
        numeric: true,
        sensitivity: 'base',
      }) || a.animal.tattoo.localeCompare(b.animal.tattoo)
    );
  });

  return rows;
}

/**
 * Purely converts a single Bench sequential chore draft into typed `CareLog` records
 * and a single `_rev`-bumped `Animal` patch when weight or cage location changed.
 */
export function buildBenchCommitPlan(
  animal: Animal,
  draft: BenchBatchEntryDraft,
  timestampIso: string = nowIsoUtc()
): BenchCommitPlan {
  if (animal.offloadedColdKey) {
    return {
      careLogs: [],
      updatedAnimal: null,
      summaryParts: [],
      hasChanges: false,
    };
  }

  const dateIso =
    typeof draft.dateIso === 'string' && YMD_DATE.test(draft.dateIso.trim())
      ? draft.dateIso.trim()
      : todayDateIso();
  const cleanNotes = typeof draft.notes === 'string' ? draft.notes.trim() : '';

  const rawWeight = Number(draft.weightGrams);
  const validWeightGrams =
    Number.isFinite(rawWeight) && rawWeight > 0 ? Math.round(rawWeight) : 0;

  const rawBcs = Number(draft.bodyConditionScore);
  const validBcs =
    Number.isFinite(rawBcs) && rawBcs > 0 ? Math.min(20, Math.round(rawBcs * 10) / 10) : 0;

  const nailTrimDone = Boolean(draft.nailTrimDone);
  const cleanTrimTitle =
    typeof draft.nailTrimTitle === 'string' && draft.nailTrimTitle.trim()
      ? draft.nailTrimTitle.trim()
      : 'Nail Trim & Grooming';

  const targetCageLocation = draft.targetCageLocation;
  const hasCageTarget = targetCageLocation !== undefined;
  const normalizedNextCage = hasCageTarget
    ? (targetCageLocation ?? '').trim()
    : animal.cageLocation.trim();
  const cageChanged = hasCageTarget && normalizedNextCage !== animal.cageLocation.trim();

  const careLogs: CareLog[] = [];
  const summaryParts: string[] = [];

  if (validWeightGrams > 0) {
    careLogs.push({
      id: generateUuid(),
      species: animal.species,
      animalId: animal.id,
      dateIso,
      type: 'Weight Check',
      title: 'Clipboard Weight Check',
      weightGrams: validWeightGrams,
      showLegEarned: false,
      notes: cleanNotes,
      _rev: 1,
      createdAt: timestampIso,
      updatedAt: timestampIso,
    });
    summaryParts.push('Weight');
  }

  if (validBcs > 0) {
    careLogs.push({
      id: generateUuid(),
      species: animal.species,
      animalId: animal.id,
      dateIso,
      type: 'Health Score / BCS',
      title: `Body Condition Score (${validBcs}/${NEW_BODY_CONDITION_SCALE})`,
      weightGrams: 0,
      showLegEarned: false,
      bodyConditionScore: validBcs,
      bodyConditionScale: NEW_BODY_CONDITION_SCALE,
      notes: cleanNotes,
      _rev: 1,
      createdAt: timestampIso,
      updatedAt: timestampIso,
    });
    summaryParts.push(`BCS ${validBcs}/${NEW_BODY_CONDITION_SCALE}`);
  }

  if (nailTrimDone) {
    careLogs.push({
      id: generateUuid(),
      species: animal.species,
      animalId: animal.id,
      dateIso,
      type: 'Grooming & Hoof',
      title: cleanTrimTitle,
      weightGrams: 0,
      showLegEarned: false,
      notes: cleanNotes,
      _rev: 1,
      createdAt: timestampIso,
      updatedAt: timestampIso,
    });
    summaryParts.push('Nail Trim');
  }

  // Standalone note without numeric/action flags still records cleanly as a Journal Note
  if (!validWeightGrams && !validBcs && !nailTrimDone && !cageChanged && cleanNotes) {
    careLogs.push({
      id: generateUuid(),
      species: animal.species,
      animalId: animal.id,
      dateIso,
      type: 'Journal Note',
      title: 'Clipboard Note',
      weightGrams: 0,
      showLegEarned: false,
      notes: cleanNotes,
      _rev: 1,
      createdAt: timestampIso,
      updatedAt: timestampIso,
    });
    summaryParts.push('Note');
  }

  const weightChangedOnAnimal = validWeightGrams > 0 && validWeightGrams !== animal.weightGrams;
  let updatedAnimal: Animal | null = null;
  if (weightChangedOnAnimal || cageChanged) {
    const nextRev = bumpRecordRevision(animal);
    updatedAnimal = {
      ...animal,
      weightGrams: validWeightGrams > 0 ? validWeightGrams : animal.weightGrams,
      cageLocation: cageChanged ? normalizedNextCage : animal.cageLocation,
      _rev: nextRev,
      updatedAt: timestampIso,
    };
  }

  if (cageChanged) {
    summaryParts.push(normalizedNextCage ? `Moved → ${normalizedNextCage}` : 'Unassigned Cage');
  }

  return {
    careLogs,
    updatedAnimal,
    summaryParts,
    hasChanges: careLogs.length > 0 || updatedAnimal !== null,
  };
}

/**
 * Picks the next row index in a Bench queue after saving or skipping `currentIndex`.
 * Prefers the next unlogged row ahead (wrapping around only for unlogged items), falling back
 * to `currentIndex + 1` when auto-advancing sequentially.
 */
export function findNextBenchIndex(params: {
  queue: readonly BenchRowItem[];
  currentIndex: number;
  loggedAnimalIds: ReadonlySet<string>;
  preferUnlogged?: boolean;
}): number {
  const { queue, currentIndex, loggedAnimalIds, preferUnlogged = true } = params;
  if (queue.length === 0) return 0;

  const safeCurrent = Math.max(0, Math.min(queue.length - 1, currentIndex));

  if (preferUnlogged) {
    for (let i = safeCurrent + 1; i < queue.length; i++) {
      if (!loggedAnimalIds.has(queue[i].animal.id)) {
        return i;
      }
    }
    for (let i = 0; i < safeCurrent; i++) {
      if (!loggedAnimalIds.has(queue[i].animal.id)) {
        return i;
      }
    }
  }

  return Math.min(queue.length - 1, safeCurrent + 1);
}
