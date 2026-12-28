/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Counts overdue and due-today chores for each species so the species
 * switcher shows which barn needs attention first, with zero clutter when nothing is due.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-15 (`ActiveSpeciesSwitcher` due badges). Zero React/DOM imports.
 * Reuses `isTaskOpen` and `isValidYmdIso` from `./models/helpers` so open-task filtering and
 * pure `YYYY-MM-DD` validation stay anchored to the one canonical definition.
 */

import { isTaskOpen, isValidYmdIso } from './models/helpers';

export interface SpeciesDueSummary {
  dueToday: number;
  overdue: number;
  totalAttention: number;
}

export interface SpeciesDueTaskLike {
  readonly speciesId?: string;
  readonly species?: string;
  readonly dueDateIso?: string;
  readonly completed?: boolean;
}

const norm = (v: string | undefined) => (v ?? '').trim().toLowerCase();

/** Counts overdue and due-today open chores per species in one pass. */
export function computeDueCountsBySpecies(
  tasks: ReadonlyArray<SpeciesDueTaskLike>,
  todayIso: string
): Record<string, SpeciesDueSummary> {
  const counts: Record<string, SpeciesDueSummary> = Object.create(null);
  if (!isValidYmdIso(todayIso)) return counts;
  for (const task of tasks) {
    if (!isTaskOpen({ completed: Boolean(task.completed) })) continue;
    const key = (task.speciesId ?? '').trim() || norm(task.species);
    const dueIso = (task.dueDateIso ?? '').trim();
    if (!key || !isValidYmdIso(dueIso) || dueIso > todayIso) continue;
    const bucket = (counts[key] ??= { dueToday: 0, overdue: 0, totalAttention: 0 });
    if (dueIso < todayIso) bucket.overdue += 1;
    else bucket.dueToday += 1;
    bucket.totalAttention += 1;
  }
  return counts;
}

/** Formats one `<option>` label for the native species switcher `<select>`. */
export function formatSpeciesOptionLabel(speciesName: string, summary?: SpeciesDueSummary): string {
  if (!summary || summary.totalAttention <= 0) return speciesName;
  const parts: string[] = [];
  if (summary.overdue > 0) parts.push(`${summary.overdue} overdue`);
  if (summary.dueToday > 0) parts.push(`${summary.dueToday} due`);
  return parts.length ? `${speciesName} (${parts.join(', ')})` : speciesName;
}

const own = (map: Readonly<Record<string, SpeciesDueSummary>>, key: string) =>
  key && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined;

/** Resolves one species profile's summary, combining rename-safe id and legacy name buckets. */
export function lookupSpeciesDueSummary(
  species: { readonly id: string; readonly name: string },
  dueCountsBySpecies?: Readonly<Record<string, SpeciesDueSummary>>
): SpeciesDueSummary | undefined {
  if (!dueCountsBySpecies) return undefined;
  const id = species.id.trim();
  const byId = own(dueCountsBySpecies, id);
  const name = norm(species.name);
  const byName = name && name !== id ? own(dueCountsBySpecies, name) : undefined;
  if (byId && byName) {
    return {
      dueToday: byId.dueToday + byName.dueToday,
      overdue: byId.overdue + byName.overdue,
      totalAttention: byId.totalAttention + byName.totalAttention,
    };
  }
  return byId ?? byName;
}

/** Formats a quiet summary line for chores owed in species other than the active workspace. */
export function formatOtherSpeciesAttentionNote(
  speciesProfiles: ReadonlyArray<{ readonly id: string; readonly name: string }>,
  activeSpeciesName: string,
  dueCountsBySpecies?: Readonly<Record<string, SpeciesDueSummary>>
): string {
  if (!dueCountsBySpecies) return '';
  const active = norm(activeSpeciesName);
  let overdue = 0;
  let due = 0;
  for (const sp of speciesProfiles) {
    if (norm(sp.name) === active) continue;
    const s = lookupSpeciesDueSummary(sp, dueCountsBySpecies);
    if (!s || s.totalAttention <= 0) continue;
    overdue += s.overdue;
    due += s.dueToday;
  }
  const parts: string[] = [];
  if (overdue > 0) parts.push(`${overdue} overdue`);
  if (due > 0) parts.push(`${due} due`);
  return parts.length ? `Other species: ${parts.join(', ')}` : '';
}
