/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Weight unit resolution, latest weigh-in lookup and weight formatting.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import { ouncesFromGrams } from '@engine/primitives/weightUnits';
import { normalizeWeightUnit, type WeightUnit } from '../primitives';
import type { CareLog } from '../herdRecords';
import type { SpeciesProfile, WorkspaceSettings } from '../settingsAndSpecies';
import { isSameSpecies } from './displayText';

/** Alias of `applyAnimalNamePrefix`, kept for older callers. */
/**
 * Resolves the effective display/input weight unit for a given species, honoring any
 * per-species override before falling back to the workspace-wide default `settings.preferredUnit`.
 */
export function resolveSpeciesWeightUnit(
  speciesOrProfile: Pick<SpeciesProfile, 'preferredUnit'> | string | undefined,
  settings: Pick<WorkspaceSettings, 'preferredUnit'>,
  configuredProfiles?: SpeciesProfile[]
): WeightUnit {
  const workspaceFallback = normalizeWeightUnit(settings.preferredUnit, 'lbs_oz');
  if (!speciesOrProfile) return workspaceFallback;
  if (typeof speciesOrProfile === 'string') {
    const match = configuredProfiles?.find((sp) => isSameSpecies(sp.name, speciesOrProfile));
    return match?.preferredUnit ? normalizeWeightUnit(match.preferredUnit, workspaceFallback) : workspaceFallback;
  }
  return speciesOrProfile.preferredUnit
    ? normalizeWeightUnit(speciesOrProfile.preferredUnit, workspaceFallback)
    : workspaceFallback;
}

/**
 * Weight in grams of the most recent dated weigh-in for one animal, or 0 when none remains.
 */
export function latestWeighInWeightGrams(
  logs: readonly CareLog[],
  animalId: string,
  options: { includeLog?: CareLog; excludeLogId?: string } = {}
): number {
  const candidates = options.includeLog ? [...logs, options.includeLog] : logs;
  let latest: CareLog | null = null;
  for (const log of candidates) {
    if (log.animalId !== animalId || !Number.isFinite(log.weightGrams) || log.weightGrams <= 0) continue;
    if (options.excludeLogId && log.id === options.excludeLogId) continue;
    if (options.includeLog && log !== options.includeLog && log.id === options.includeLog.id) continue;
    if (!latest || (log.dateIso || '') >= (latest.dateIso || '')) latest = log;
  }
  return latest ? latest.weightGrams : 0;
}

/**
 * Formats weight in `lbs_oz`, decimal `lbs`, `kg`, or `grams`.
 */
export function formatWeight(weightGrams: number, unit: WeightUnit): string {
  if (!weightGrams || !Number.isFinite(weightGrams) || weightGrams <= 0) return 'Unweighed';
  if (unit === 'grams') {
    return `${Math.round(weightGrams).toLocaleString('en-US')} g`;
  }
  if (unit === 'kg') {
    return `${(weightGrams / 1000).toFixed(2)} kg`;
  }
  const totalOunces = ouncesFromGrams(weightGrams);
  if (unit === 'lbs') {
    return `${(totalOunces / 16).toFixed(1)} lbs`;
  }
  const lbs = Math.floor(totalOunces / 16);
  const oz = Math.round(totalOunces - lbs * 16);
  const normLbs = oz === 16 ? lbs + 1 : lbs;
  const normOz = oz === 16 ? 0 : oz;
  if (unit === 'lbs_oz_hash') {
    return `${normLbs}#${normOz}`;
  }
  return `${normLbs} lb ${normOz} oz`;
}

/**
 * Formats weight in traditional ARBA `lbs.oz` dot notation (e.g., `10.04` for 10 lb 4 oz).
 */
export function formatWeightArbaLbsOzDot(weightGrams: number): string {
  if (!weightGrams || !Number.isFinite(weightGrams) || weightGrams <= 0) {
    return 'Unweighed';
  }
  const totalOunces = ouncesFromGrams(weightGrams);
  const rawLbs = Math.floor(totalOunces / 16);
  const rawOz = Math.round(totalOunces - rawLbs * 16);
  const lbs = rawOz === 16 ? rawLbs + 1 : rawLbs;
  const oz = rawOz === 16 ? 0 : rawOz;
  return `${lbs}.${String(oz).padStart(2, '0')}`;
}

/**
 * Formats pedigree weights using either standard unit display or ARBA `lbs.oz` dot notation.
 */
export function formatPedigreeWeight(
  weightGrams: number,
  unit: WeightUnit,
  useArbaLbsOzDot = false
): string {
  if (!weightGrams || !Number.isFinite(weightGrams) || weightGrams <= 0) {
    return 'Unweighed';
  }
  return useArbaLbsOzDot ? formatWeightArbaLbsOzDot(weightGrams) : formatWeight(weightGrams, unit);
}
