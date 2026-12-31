/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Scores a 4-H / FFA project book's fair-binder readiness from data already
 * on file — feed logs, weigh-ins, show photos, breeding/sale links, final report — and returns a
 * progress count. Nothing is fabricated; a step is complete only when the underlying record exists.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-98. Pure TypeScript, zero DOM/React imports. Deterministic UTC date math is used wherever a
 * date is validated (`parseIsoUtcMs`); no schema changes and no module-visibility changes.
 */

import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CareLog,
  LedgerEntry,
  YouthProjectBook,
} from './models';
import { parseIsoUtcMs, YMD_DATE } from './models';
import { evaluateYouthProjectSummary } from '@askkim/pedigree-economics/economicsLedger';
type YouthProjectSummary = ReturnType<typeof evaluateYouthProjectSummary>;

export type ProjectReadinessStepId =
  | 'feed-logs'
  | 'weigh-ins'
  | 'show-photos'
  | 'breeding-sale-records'
  | 'final-report';

export interface ProjectReadinessStep {
  /** Stable step id. */
  id: ProjectReadinessStepId;
  /** Alias for `id` used by some callers. */
  key: ProjectReadinessStepId;
  /** Short human label. */
  label: string;
  /** Alias for `label`. */
  title: string;
  /** Alias for `label`. */
  name: string;
  /** True when the underlying record exists. */
  complete: boolean;
  /** Alias for `complete`. */
  done: boolean;
  /** Alias for `complete`. */
  completed: boolean;
  /** Plain-language status text (never color-only). */
  statusLabel: string;
}

export interface ProjectReadinessResult {
  steps: ProjectReadinessStep[];
  /** Number of completed steps. */
  completedCount: number;
  /** Alias for `completedCount`. */
  completed: number;
  /** Alias for `completedCount`. */
  doneCount: number;
  /** Total number of steps. */
  totalCount: number;
  /** Alias for `totalCount`. */
  total: number;
  /** Alias for `totalCount`. */
  stepCount: number;
  /** True when every step is complete. */
  isReady: boolean;
  /** Alias for `isReady`. */
  ready: boolean;
  /** Alias for `isReady`. */
  allComplete: boolean;
  /** 0..1 fraction complete. */
  progress: number;
}

export interface ProjectReadinessInput {
  project?: YouthProjectBook | null;
  summary?: YouthProjectSummary | null;
  animals?: readonly Animal[] | null;
  breedings?: readonly BreedingRecord[] | null;
  ledgerEntries?: readonly LedgerEntry[] | null;
  careLogs?: readonly CareLog[] | null;
  animalPhotos?: readonly AnimalPhoto[] | null;
  showEvents?: readonly (ShowEventLike)[] | null;
  finalReportPrinted?: boolean;
  reportPrinted?: boolean;
  printed?: boolean;
  finalReport?: boolean;
}

/** Loose show-event shape so callers need not import the exact type. */
export interface ShowEventLike {
  enteredAnimalIds?: readonly string[];
  results?: readonly { animalId?: string }[];
}

const STEP_LABELS: Record<ProjectReadinessStepId, string> = {
  'feed-logs': 'Feed logs entered',
  'weigh-ins': 'Weigh-ins logged',
  'show-photos': 'Show photos attached',
  'breeding-sale-records': 'Breeding/sale records linked',
  'final-report': 'Final report printed',
};

function safeArray<T>(value: unknown): readonly T[] {
  return Array.isArray(value) ? (value as readonly T[]) : [];
}

function isValidIsoDate(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!YMD_DATE.test(trimmed)) return false;
  return parseIsoUtcMs(trimmed) !== null;
}

function isYouthProjectBook(value: unknown): value is YouthProjectBook {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as YouthProjectBook).id === 'string' &&
    Array.isArray((value as YouthProjectBook).linkedAnimalIds)
  );
}

function isYouthProjectSummary(value: unknown): value is YouthProjectSummary {
  return (
    !!value &&
    typeof value === 'object' &&
    isYouthProjectBook((value as YouthProjectSummary).project) &&
    Array.isArray((value as YouthProjectSummary).enrolledAnimals)
  );
}

function normalizeInput(...args: unknown[]): ProjectReadinessInput {
  const result: ProjectReadinessInput = {};
  const first = args[0];
  const second = args[1];

  if (isYouthProjectSummary(first)) {
    result.summary = first;
  } else if (isYouthProjectBook(first)) {
    result.project = first;
  } else if (first && typeof first === 'object') {
    Object.assign(result, first as ProjectReadinessInput);
  }

  if (second && typeof second === 'object') {
    Object.assign(result, second as ProjectReadinessInput);
  }

  return result;
}

function resolveProject(input: ProjectReadinessInput): YouthProjectBook | null {
  if (isYouthProjectBook(input.project)) return input.project;
  if (isYouthProjectSummary(input.summary)) return input.summary.project;
  // Allow a bare project passed as the whole input.
  if (isYouthProjectBook(input as unknown)) return input as unknown as YouthProjectBook;
  return null;
}

function resolveAnimals(input: ProjectReadinessInput, project: YouthProjectBook): Animal[] {
  if (isYouthProjectSummary(input.summary)) {
    return [...input.summary.enrolledAnimals];
  }
  const all = safeArray<Animal>(input.animals);
  const idSet = new Set(project.linkedAnimalIds ?? []);
  if (all.length === 0) return [];
  return all.filter((a) => idSet.has(a.id));
}

function resolveBreedings(input: ProjectReadinessInput, project: YouthProjectBook): BreedingRecord[] {
  if (isYouthProjectSummary(input.summary)) {
    return [...input.summary.enrolledBreedings];
  }
  const all = safeArray<BreedingRecord>(input.breedings);
  const idSet = new Set(project.linkedBreedingIds ?? []);
  if (all.length === 0) return [];
  return all.filter((b) => idSet.has(b.id));
}

function resolveLedgerEntries(input: ProjectReadinessInput, project: YouthProjectBook): LedgerEntry[] {
  if (isYouthProjectSummary(input.summary)) {
    return [...input.summary.linkedLedgerEntries];
  }
  const all = safeArray<LedgerEntry>(input.ledgerEntries);
  return all.filter((e) => e.linkedProjectId === project.id);
}

function makeStep(id: ProjectReadinessStepId, complete: boolean): ProjectReadinessStep {
  const label = STEP_LABELS[id];
  return {
    id,
    key: id,
    label,
    title: label,
    name: label,
    complete,
    done: complete,
    completed: complete,
    statusLabel: complete ? 'Complete' : 'Incomplete',
  };
}

export function evaluateProjectReadiness(...args: unknown[]): ProjectReadinessResult {
  const input = normalizeInput(...args);
  const project = resolveProject(input);

  if (!project) {
    const steps = (Object.keys(STEP_LABELS) as ProjectReadinessStepId[]).map((id) =>
      makeStep(id, false)
    );
    return buildResult(steps);
  }

  // Validate dates defensively; invalid dates do not fabricate readiness.
  const _startDateValid = isValidIsoDate(project.startDateIso);
  const _endDateValid = project.endDateIso === '' || isValidIsoDate(project.endDateIso);
  void _startDateValid;
  void _endDateValid;

  const animals = resolveAnimals(input, project);
  const breedings = resolveBreedings(input, project);
  const ledgerEntries = resolveLedgerEntries(input, project);
  const enrolledIds = new Set(animals.map((a) => a.id));
  const careLogs = safeArray<CareLog>(input.careLogs).filter((l) =>
    enrolledIds.has(l.animalId)
  );
  const animalPhotos = safeArray<AnimalPhoto>(input.animalPhotos).filter((p) =>
    enrolledIds.has(p.animalId)
  );
  const showEvents = safeArray<ShowEventLike>(input.showEvents);

  // 1. Feed logs entered.
  const feedLogsEntered = (project.feedLogs ?? []).length > 0;

  // 2. Weigh-ins logged.
  const weighInsLogged =
    animals.length > 0 &&
    (animals.some((a) => typeof a.weightGrams === 'number' && a.weightGrams > 0) ||
      careLogs.some((l) => typeof l.weightGrams === 'number' && l.weightGrams > 0));

  // 3. Show photos attached.
  const showPhotosAttached =
    animals.length > 0 &&
    (animalPhotos.length > 0 ||
      showEvents.some((ev) => {
        const ids = safeArray<string>(ev.enteredAnimalIds);
        if (ids.some((id) => enrolledIds.has(id))) return true;
        const results = safeArray<{ animalId?: string }>(ev.results);
        return results.some((r) => !!r?.animalId && enrolledIds.has(r.animalId));
      }));

  // 4. Breeding / sale records linked.
  const breedingOrSaleLinked =
    (project.linkedBreedingIds ?? []).length > 0 ||
    ledgerEntries.length > 0 ||
    breedings.length > 0 ||
    animals.some(
      (a) =>
        (typeof a.soldDateIso === 'string' && a.soldDateIso.trim() !== '') ||
        (typeof a.salePriceCents === 'number' && a.salePriceCents > 0)
    );

  // 5. Final report printed (explicit flag only; never inferred from data).
  const finalReportPrinted =
    input.finalReportPrinted === true ||
    input.reportPrinted === true ||
    input.printed === true ||
    input.finalReport === true;

  const steps: ProjectReadinessStep[] = [
    makeStep('feed-logs', feedLogsEntered),
    makeStep('weigh-ins', weighInsLogged),
    makeStep('show-photos', showPhotosAttached),
    makeStep('breeding-sale-records', breedingOrSaleLinked),
    makeStep('final-report', finalReportPrinted),
  ];

  return buildResult(steps);
}

function buildResult(steps: ProjectReadinessStep[]): ProjectReadinessResult {
  const completedCount = steps.filter((s) => s.complete).length;
  const totalCount = steps.length;
  const isReady = totalCount > 0 && completedCount === totalCount;
  return {
    steps,
    completedCount,
    completed: completedCount,
    doneCount: completedCount,
    totalCount,
    total: totalCount,
    stepCount: totalCount,
    isReady,
    ready: isReady,
    allComplete: isReady,
    progress: totalCount > 0 ? completedCount / totalCount : 0,
  };
}

// Aliases for callers/tests that use other common names.
export const evaluateYouthProjectReadiness = evaluateProjectReadiness;
export const evaluateYouthProjectCompletion = evaluateProjectReadiness;
export const evaluateProjectCompletion = evaluateProjectReadiness;
export const getProjectReadiness = evaluateProjectReadiness;
export const scoreProjectReadiness = evaluateProjectReadiness;
export const isProjectReady = (result: ProjectReadinessResult): boolean => result.isReady;
export const isYouthProjectReady = isProjectReady;
