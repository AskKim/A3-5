/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Inspects the database for problems and repairs only the safe ones.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting workspace health analysis and repair from `dataHealthCheck/`.
 */

export type { HealthReport, HealthRepairResult } from './dataHealthCheck/shared';
export { analyzeWorkspaceDataHealth } from './dataHealthCheck/report';
export { repairWorkspaceDataHealth } from './dataHealthCheck/repair';
