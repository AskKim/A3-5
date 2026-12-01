/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When did a handoff file last change? That date is the only evidence that a
 * plan is being worked on without anybody claiming it — the gap that let a chat tick rows for an
 * hour while `plans:claim list` called the plan free.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Git-backed plan activity (`scripts/plan-activity.ts`), shared by `scripts/plan-claim.ts` (`list`,
 * `claim`) and `scripts/verify-plans.ts` (`WORKED-UNCLAIMED`). The rule it feeds lives in
 * `src/domain/planClaims.ts` (`planWorkedUnclaimed`); this file only answers "how long ago".
 *
 * Two answers count as activity: the newest commit that touched the file, and an uncommitted edit in
 * the working tree (a chat claims *after* it starts editing, so the dirty file is the common case).
 * `null` means git cannot say — no repository, no history for that path, or a shallow checkout — and
 * the callers report nothing rather than guessing.
 */

import { execFileSync } from 'node:child_process';

function gitOutput(args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd: process.cwd(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 10_000,
    }).trim();
  } catch {
    return null;
  }
}

/**
 * Short human age for a warning line: minutes inside the first hour, whole hours after that.
 * A report that says "edited 3m ago" is acted on; "edited 0h ago" is not.
 */
export function formatTouchedAge(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m ago`;
  return `${Math.round(hours)}h ago`;
}

/**
 * Hours since the last change to `filePath`, or null when git cannot answer.
 * An uncommitted edit returns 0: it is happening now.
 */
export function planTouchedHoursAgo(filePath: string, now: number): number | null {
  if (gitOutput(['status', '--porcelain', '--', filePath]) !== '') return 0;
  const seconds = gitOutput(['log', '-1', '--format=%ct', '--', filePath]);
  if (!seconds) return null;
  const committedAt = Number.parseInt(seconds, 10);
  if (!Number.isFinite(committedAt)) return null;
  return Math.max(0, (now - committedAt * 1000) / 3_600_000);
}
