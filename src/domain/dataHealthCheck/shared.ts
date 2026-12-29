/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Examines the database for damage and repairs what it safely can, without destroying good records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Self-Service Database Health Analyzer & Non-Destructive Auto-Repair Engine.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`, `indexedDB`) dependencies.
 * Can run identically on Web PWA, Node.js, or React Native / Expo (`expo-sqlite`).
 *
 * ZERO-DATA-LOSS DESIGN:
 * - Never deletes user animals, photos, breedings, tasks, or care logs.
 * - Restores missing SpeciesProfile entries if imported/legacy records belong to an unconfigured species.
 * - Merges duplicate species profiles cleanly.
 * - Records cleared dangling/cross-species/cyclic parent IDs in `animal.notes` before unlinking
 *   so pedigree charts and Wright's COI math recover without destroying audit history.
 * - Ensures every animal with photos has exactly one `isPrimary` photo.
 */

import { WorkspaceSnapshot } from '../models';

export type HealthIssueSeverity = 'warn' | 'error';

export type HealthIssueCode =
  | 'ORPHANED_SPECIES'
  | 'DUPLICATE_SPECIES_PROFILE'
  | 'DANGLING_PARENT_LINK'
  | 'CROSS_SPECIES_PARENT_LINK'
  | 'CYCLIC_PARENT_LINK'
  | 'PARENT_SEX_MISMATCH'
  | 'DUPLICATE_SPECIES_TATTOO'
  | 'PHOTO_PRIMARY_MISMATCH'
  | 'ORPHANED_PHOTO'
  | 'ORPHANED_CARE_LOG'
  | 'ORPHANED_WOOL_HARVEST'
  | 'PARENT_BORN_AFTER_CHILD'
  | 'INVALID_SETTINGS_SPECIES'
  | 'NEGATIVE_NUMERIC_FIELD'
  | 'BREEDING_MISSING_PARENT'
  | 'BREEDING_PARENT_ARCHIVED'
  | 'CARE_LOG_BEFORE_BIRTH'
  | 'KINDLING_BEFORE_DAM_BIRTH';

export interface HealthIssue {
  code: HealthIssueCode;
  severity: HealthIssueSeverity;
  autoRepairable: boolean;
  count: number;
  title: string;
  detail: string;
  /** Plain sentences naming the rows behind a date-order finding. */
  examples?: string[];
}

export interface HealthReport {
  scannedAtIso: string;
  healthy: boolean;
  autoRepairableCount: number;
  totalIssueCount: number;
  issues: HealthIssue[];
}

export interface HealthRepairResult {
  nextSnapshot: WorkspaceSnapshot;
  repairsApplied: string[];
  reportBefore: HealthReport;
  reportAfter: HealthReport;
}

export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

export function asArray<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

export function safeStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : v === null || v === undefined ? fallback : String(v);
}

/** Collections that carry a `species` field; one loop keeps this list complete and cheap. */
export const SPECIES_BEARING_COLLECTIONS = [
  'animals',
  'breedings',
  'cages',
  'tasks',
  'careLogs',
  'shows',
  'animalPhotos',
  'feedBatches',
  'feedAllocations',
  'ledgerEntries',
  'processingLogs',
  'youthProjectBooks',
  'clientContacts',
  'waitlistEntries',
  'animalReservations',
  'woolHarvests',
  'mileageLogs',
  'journalEntries',
  'judgeClubs',
  'judgeAssignments',
  'judgeExpenses',
] as const;

export function collectUsedSpeciesNames(snapshot: WorkspaceSnapshot): string[] {
  const seen = new Map<string, string>();
  const addUsedSpeciesName = (raw?: unknown) => {
    const clean = safeStr(raw).trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) seen.set(key, clean);
  };

  const collections = snapshot as unknown as Record<string, unknown>;
  for (const name of SPECIES_BEARING_COLLECTIONS) {
    const rows = collections[name];
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (isPlainObject(row)) addUsedSpeciesName(row.species);
    }
  }

  return Array.from(seen.values());
}
