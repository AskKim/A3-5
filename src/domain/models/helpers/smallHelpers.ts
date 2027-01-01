/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Adapter guard and quick-parent builder, small numeric/text/task helpers, open-task query, input parsing and chart position.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import type { Animal, WorkspaceTask } from '../herdRecords';
import { isValidYmdIso } from './dates';
import { generateUuid } from './clockAndIds';
import { createEmptyAnimal } from './schemaAndSnapshots';
import { isSameSpecies } from './displayText';

export const ADAPTER_NOT_READY_MESSAGE = 'Workspace storage adapter is not ready.';

/** Builds a quick-added parent animal created during breeding entry. */
export function buildQuickParentAnimal(
  rawName: string,
  sex: 'Male' | 'Female',
  speciesName: string,
  ts: string
): Animal {
  return {
    ...createEmptyAnimal({
      id: generateUuid(),
      name: rawName.trim(),
      species: speciesName,
      sex,
      needsAttention: true,
      notes: 'Quick-added during breeding entry — review and complete record details.',
      _rev: 1,
      createdAt: ts,
      updatedAt: ts,
    }),
  };
}

/** Rounds a finite non-negative number, or returns `fallback` for anything else. */
export function nonNegInt(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
}

/** A count with its English noun, pluralised with a plain `s` unless it is one. */
export function formatCountNoun(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** Splits `items` into consecutive chunks of at most `size` items. */
export function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const safeSize = Math.max(1, size);
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += safeSize) {
    chunks.push(items.slice(i, i + safeSize));
  }
  return chunks;
}

/**
 * What a caller means when it asks for open chores.
 *
 * `speciesName` scopes to one species (blank or absent means every species).
 * `requireRealDueDate` keeps only tasks whose due date is a real calendar day — the calendar feed and
 * the due-task alert need that; a count on a dashboard does not.
 */
export interface OpenTaskQuery {
  readonly speciesName?: string;
  readonly requireRealDueDate?: boolean;
}

/**
 * The one answer to "is this chore still open".
 *
 * Every count, list, alert, calendar feed and printed card in the app asks this function or the two
 * below it. It used to be written by hand in eleven places with four different answers — some counted
 * every open chore, some only the ones with a due date, one accepted `2026-13-01` as a date — so one
 * workspace could show four different chore totals.
 *
 * @param task Any record that carries the `completed` flag
 * @returns `true` while the chore is open
 */
export function isTaskOpen(task: Pick<WorkspaceTask, 'completed'>): boolean {
  return !task.completed;
}

/**
 * The open chores for a query, in the order they were given.
 *
 * The only place a task filter over `completed` may be written. A sixth definition is a defect: the
 * test `src/domain/__tests__/openTaskRule.test.ts` reads the source tree and fails when one appears.
 */
export function selectOpenTasks<T extends WorkspaceTask>(
  tasks: readonly T[],
  query: OpenTaskQuery = {}
): T[] {
  const species = (query.speciesName ?? '').trim();
  return tasks.filter(
    (task) =>
      isTaskOpen(task) &&
      (species === '' || isSameSpecies(task.species, species)) &&
      (query.requireRealDueDate !== true || isValidYmdIso(task.dueDateIso))
  );
}

/** How many chores in `tasks` are open under this query. */
export function countOpenTasks(tasks: readonly WorkspaceTask[], query: OpenTaskQuery = {}): number {
  return selectOpenTasks(tasks, query).length;
}

/**
 * Strips one trailing `[Species]` or `(Species)` tag and trims. The calendar export appends the tag
 * (`Wean kits: Daisy [Rabbit]`), so title comparisons must ignore it when matching saved chores.
 */
export function stripTrailingSpeciesTag(value: string): string {
  return value.replace(/\s*[\[(][^\])]*[\])]\s*$/, '').trim();
}

/** Keeper-facing refusal when a money field does not hold a plain amount. */
export const MONEY_INPUT_ERROR = 'Please enter an amount like 15.00.';

/**
 * True when typed money text is a plain amount: optional leading `$`, digits, optional thousands
 * commas and one decimal part. Exponent and hex text (`1e5`, `0x10`) are not money.
 */
export function isPlainMoneyInput(raw: string): boolean {
  const text = raw.trim();
  if (!text) return true;
  return /^\$?\s*\d[\d,]*(?:\.\d+)?$/.test(text);
}

/** The refusal message for a money field, or null when the text is a plain amount. */
export function moneyInputError(raw: string): string | null {
  return isPlainMoneyInput(raw) ? null : MONEY_INPUT_ERROR;
}

/** Parses a dollar amount typed by a keeper into whole cents; blank or invalid reads as zero. */
export function parseDollarsToCents(raw: string): number {
  if (!isPlainMoneyInput(raw)) return 0;
  const cleaned = raw.replace(/[$,]/g, '').trim();
  const num = Number.parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100);
}

/** Parses typed text as a non-negative number, capped at `max`; optional integer rounding, blank or invalid reads as zero. */
export function safeNonNegNumber(
  raw: string,
  roundInt = false,
  max = Number.MAX_SAFE_INTEGER
): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const bounded = Math.min(max, num);
  return roundInt ? Math.round(bounded) : bounded;
}

/** Horizontal plot position for point `idx`, centered when there is only one point. */
export function chartXAt(count: number, idx: number, padLeft: number, plotWidth: number): number {
  return count === 1 ? padLeft + plotWidth / 2 : padLeft + (idx / (count - 1)) * plotWidth;
}

/** Compare key for breed, variety and tattoo text: trimmed, lowercase. */
/** Return the value in `ref`, or throw the friendly "adapter not ready" error. */
export function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}

export function normalizeBreedKey(value: string | undefined | null): string {
  return (value || '').trim().toLowerCase();
}
