/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When did a work-order file last change? That date is the only evidence that a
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
import path from 'node:path';

function gitOutput(args: string[], cwd: string): string | null {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 10_000,
    }).trim();
  } catch {
    // Absence is the answer: unavailable git history returns null.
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

/** Where a plan file's newest change came from, and how old it is. */
export interface PlanTouch {
  /** Hours since the newest change, or null when git cannot date the file. */
  hours: number | null;
  /** True when the change is this working tree's own: a dirty file, or a commit made here. */
  local: boolean;
}

/**
 * Newest change per plan file, gathered in three git calls in total however many files are asked
 * for: `status` for dirty paths, `reflog` for the commits this worktree made, and one path-filtered
 * `log` for the edits themselves (`--no-merges`, so a landing merge is not mistaken for an edit).
 *
 * `local` is the only ownership git can prove after the fact: an uncommitted edit, or a commit this
 * worktree created — the reflog records `commit:` entries for exactly those, while another chat's
 * commits only ever arrive through a fetch or a fast-forward. An edit another chat made and landed is
 * not local, so the caller reports it.
 */
export function planTouches(
  files: string[],
  now: number,
  cwd: string = process.cwd()
): Map<string, PlanTouch> {
  const touches = new Map<string, PlanTouch>();
  if (files.length === 0) return touches;
  // Git pathspecs are matched against the repository root, so an absolute path silently matches
  // nothing. Every call below uses the relative form; the map is keyed by what the caller passed.
  const relative = new Map<string, string>();
  for (const file of files) {
    relative.set(file, path.relative(cwd, path.resolve(file)).split(path.sep).join('/'));
  }
  const gitPaths = files.map((file) => relative.get(file) as string);
  const wanted = new Set(gitPaths);

  const dirty = new Set(
    (gitOutput(['status', '--porcelain', '--', ...gitPaths], cwd) ?? '')
      .split('\n')
      .map((line) => line.slice(3).trim().split(' -> ').pop() ?? '')
      .filter(Boolean)
  );
  const authoredHere = new Set(
    (gitOutput(['reflog', 'show', 'HEAD', '--format=%H %gs'], cwd) ?? '')
      .split('\n')
      .map((line) => {
        const [sha, ...rest] = line.split(' ');
        return rest.join(' ').startsWith('commit') ? sha : '';
      })
      .filter(Boolean)
  );

  // `git log` walks newest first, so the first mention of a path is its newest commit.
  const newest = new Map<string, { seconds: number; sha: string }>();
  let current: { seconds: number; sha: string } | null = null;
  const log =
    gitOutput(['log', '--no-merges', '--format=%ct %H', '--name-only', '--', ...gitPaths], cwd) ?? '';
  for (const line of log.split('\n')) {
    const header = /^(\d+) ([0-9a-f]{7,40})$/.exec(line.trim());
    if (header) {
      current = { seconds: Number.parseInt(header[1], 10), sha: header[2] };
      continue;
    }
    const file = line.trim();
    if (!current || !file || !wanted.has(file) || newest.has(file)) continue;
    newest.set(file, current);
  }

  for (const file of files) {
    const gitPath = relative.get(file) as string;
    if (dirty.has(gitPath)) {
      touches.set(file, { hours: 0, local: true });
      continue;
    }
    const commit = newest.get(gitPath);
    if (!commit || !Number.isFinite(commit.seconds)) {
      touches.set(file, { hours: null, local: false });
      continue;
    }
    touches.set(file, {
      hours: Math.max(0, (now - commit.seconds * 1000) / 3_600_000),
      local: authoredHere.has(commit.sha),
    });
  }
  return touches;
}

