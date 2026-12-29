/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the workspace data-health report.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Runs all issue collectors, computes the summary and appends repair notes.
 */

import {
  Animal,
  SpeciesProfile,
  WorkspaceSnapshot,
  nowIsoUtc,
} from '../models';
import {
  HealthIssue,
  HealthReport,
  isPlainObject,
  asArray,
  safeStr,
} from './shared';
import { collectAnimalStructureIssues } from './animalStructureIssues';
import { collectRecordIntegrityIssues } from './recordIntegrityIssues';

/**
 * Scans the entire local database snapshot for hidden structural jams that could hide records
 * or break pedigree/COI rendering.
 */
export function analyzeWorkspaceDataHealth(snapshot: WorkspaceSnapshot): HealthReport {
  const issues: HealthIssue[] = [];
  const rawSpeciesProfiles = (asArray(snapshot.speciesProfiles)).filter(
    (sp): sp is SpeciesProfile => isPlainObject(sp)
  );
  const rawAnimals = (asArray(snapshot.animals)).filter(
    (a): a is Animal => isPlainObject(a) && typeof a.id === 'string' && a.id.trim().length > 0
  );

  const { configuredKeys, missingSpecies, allById } = collectAnimalStructureIssues(
    snapshot,
    rawSpeciesProfiles,
    rawAnimals,
    issues
  );
  collectRecordIntegrityIssues(snapshot, rawAnimals, allById, issues);
  // 5. Settings species validity
  const effectiveConfigured = new Set([
    ...configuredKeys,
    ...missingSpecies.map((s) => s.toLowerCase()),
  ]);
  const defaultSpeciesNorm = safeStr(snapshot.settings?.defaultSpecies).trim().toLowerCase();
  const pinnedSpeciesNorm = safeStr(snapshot.settings?.pinnedLandingSpecies).trim().toLowerCase();
  const defaultInvalid =
    effectiveConfigured.size > 0 &&
    (!defaultSpeciesNorm || !effectiveConfigured.has(defaultSpeciesNorm));
  const pinnedInvalid =
    Boolean(pinnedSpeciesNorm) && !effectiveConfigured.has(pinnedSpeciesNorm);

  if (defaultInvalid || pinnedInvalid) {
    issues.push({
      code: 'INVALID_SETTINGS_SPECIES',
      severity: 'warn',
      autoRepairable: true,
      count: (defaultInvalid ? 1 : 0) + (pinnedInvalid ? 1 : 0),
      title: 'Startup or default species setting points to a missing species',
      detail: 'Resets default/pinned species to a valid configured livestock species.',
    });
  }

  const autoRepairableCount = issues
    .filter((i) => i.autoRepairable)
    .reduce((acc, i) => acc + i.count, 0);
  const totalIssueCount = issues.reduce((acc, i) => acc + i.count, 0);

  return {
    scannedAtIso: nowIsoUtc(),
    healthy: issues.length === 0,
    autoRepairableCount,
    totalIssueCount,
    issues,
  };
}

export function appendRepairNote(existingNotes: string, noteLine: string): string {
  const cleanExisting = (existingNotes || '').trim();
  if (cleanExisting.includes(noteLine)) return existingNotes;
  return cleanExisting ? `${cleanExisting}\n${noteLine}` : noteLine;
}

/**
 * Safely repairs all structural database jams with ZERO record deletion.
 */
