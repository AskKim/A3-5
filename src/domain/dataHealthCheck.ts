/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Inspects the database for problems and repairs only the safe ones, using the shared host engine.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade delegating workspace health analysis and repair to `@askkim/pedigree-host`, injecting
 * plugin-owned record normalizers (`journal`, `judgeNotebook`, `mileageTaxLog`).
 */

import { normalizeJournalEntry } from '@askkim/pedigree-journal/journal';
import {
  normalizeJudgeAssignment,
  normalizeJudgeClubContact,
  normalizeJudgeExpense,
} from '@askkim/pedigree-judge/judgeNotebook';
import {
  analyzeWorkspaceDataHealth,
  repairWorkspaceDataHealth as hostRepairWorkspaceDataHealth,
  type HealthRepairNormalizers,
  type HealthRepairResult,
  type HealthReport,
} from '@askkim/pedigree-host/source/src/domain/dataHealthCheck.ts';
import type { WorkspaceSnapshot } from './models';
import { normalizeMileageLog } from './mileageTaxLog';

export type { HealthReport, HealthRepairResult, HealthRepairNormalizers };
export { analyzeWorkspaceDataHealth };

const DEFAULT_NORMALIZERS: HealthRepairNormalizers = {
  normalizeMileageLog,
  normalizeJournalEntry,
  normalizeJudgeClubContact,
  normalizeJudgeAssignment,
  normalizeJudgeExpense,
};

export function repairWorkspaceDataHealth(
  snapshot: WorkspaceSnapshot,
  normalizers?: HealthRepairNormalizers
): HealthRepairResult {
  return hostRepairWorkspaceDataHealth(snapshot, {
    ...DEFAULT_NORMALIZERS,
    ...normalizers,
  });
}
