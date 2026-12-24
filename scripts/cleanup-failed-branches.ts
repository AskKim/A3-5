#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cleans up Merge Train `failed-*` quarantine branches when all of their
 * changes are already on the current `origin/main`. It runs from
 * `.github/workflows/cleanup-failed-branches.yml` on a schedule and by manual dispatch. Each branch
 * is freshly fetched and checked with `git merge-base --is-ancestor` and `git cherry` at the moment
 * of deletion. A branch whose changes reached `main` in another form (a patch-equivalent, or a
 * merge-only branch whose content is already on `main`) is deleted when `git cherry` shows no `+`
 * line. It never touches a branch outside the `failed-*` prefix, always keeps the two named
 * branches, keeps any branch newer than the grace period or with any `+` line (work not on `main`),
 * and defaults to keeping on any doubt. Each run prints a short summary and updates ONE rolling
 * GitHub issue with the kept-unmerged list.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exported `cleanupFailedBranches()` follows `scripts/merge-train.ts`: it takes a `cwd`, optional
 * overrides for time and the report publisher, and drives a throwaway or real GitHub clone. The
 * workflow invokes this file with `npx tsx scripts/cleanup-failed-branches.ts`; tests in
 * `src/domain/__tests__/cleanupFailedBranches.test.ts` run it against temporary bare `origin` and
 * worktree repos without touching GitHub.
 *
 * Safety rules, in order:
 *   - Only remote heads under `refs/heads/failed-` with no slash are candidates. Every other prefix
 *     (`main`, `release`, `backup/*`, `queue-*`, ...) is never listed or touched.
 *   - `PROTECTED_FAILED_BRANCHES` is never deleted, even when all changes are on `main`.
 *   - Before each decision the script fetches `origin/<base>` and `refs/heads/<branch>` fresh. A
 *     failed fetch or unreadable ref keeps the branch.
 *   - A branch is deleted only when `git cherry origin/<base> origin/<branch>` succeeds with zero
 *     `+` lines (all changes are on `origin/<base>`: the tip may be an ancestor, a
 *     patch-equivalent, or a merge-only branch whose content is on `main`) AND the tip is older
 *     than `minAgeHours`, AND the push uses `--force-with-lease` for the checked tip.
 *   - Any `+` patch line (unique work), any failed git command or fetch, the grace period, or any
 *     push error keeps the branch. A branch with no `+` lines but a failed cherry/ref check is kept
 *     on doubt.
 *   - Dry-run mode never deletes and never edits the rolling issue.
 *
 * Reporting: the summary is appended to `GITHUB_STEP_SUMMARY` when set, printed to stdout, and (on
 * a real run) written to one open issue labeled `failed-branch-cleanup` whose body carries the
 * marker `<!-- failed-branch-cleanup -->`. An existing open issue is edited in place; a new one is
 * opened only when none exists.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPushAllowedInTestOrProbe } from './lib/pushGuard.ts';

export type CleanupOutcome =
  | 'deleted'
  | 'would-delete'
  | 'kept-unmerged'
  | 'kept-too-recent'
  | 'kept-protected'
  | 'kept-error';

export interface CleanupItemResult {
  branch: string;
  tip: string;
  ageHours: number;
  unlandedCommits: number;
  ancestor: boolean;
  outcome: CleanupOutcome;
  reason: string;
}

export interface CleanupSummary {
  baseBranch: string;
  baseTip: string;
  dryRun: boolean;
  minAgeHours: number;
  finishedAt: string;
  processed: CleanupItemResult[];
  deleted: number;
  wouldDelete: number;
  /** Every branch kept because it has at least one `+` patch line (a change not on main). */
  unmerged: CleanupItemResult[];
  /** Every kept branch that is not counted in `unmerged`. */
  otherKept: CleanupItemResult[];
  /** Failures that made the branch list or remote unreadable; a non-empty list is not a clean run. */
  errors: string[];
}

export interface CleanupOptions {
  cwd: string;
  dryRun?: boolean;
  minAgeHours?: number;
  baseBranch?: string;
  /** Override the clock (epoch seconds) for deterministic tests. */
  now?: number;
  /** Override the rolling-issue publisher (used by tests; defaults to `gh` when a token is set). */
  publishReport?: (summary: CleanupSummary) => Promise<void> | void;
}

/** These branches have no superseding evidence found on main and stay untouched under every option. */
export const PROTECTED_FAILED_BRANCHES = [
  'failed-1797174786868-2df7169',
  'failed-1797425408934-022acf1',
] as const;

export const ISSUE_MARKER = '<!-- failed-branch-cleanup -->';
export const ISSUE_LABEL = 'failed-branch-cleanup';
const FAILED_PREFIX = 'failed-';

interface ExecResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runCmd(cmd: string, args: string[], cwd: string, extraEnv?: Record<string, string>): ExecResult {
  const res = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    env: extraEnv ? { ...process.env, ...extraEnv } : process.env,
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
}

function git(cwd: string, args: string[]): ExecResult {
  return runCmd('git', args, cwd);
}

function gitOrThrow(cwd: string, args: string[]): string {
  const res = git(cwd, args);
  if (res.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed (${res.status}): ${res.stderr || res.stdout}`);
  }
  return res.stdout.trim();
}

/** List remote heads whose names start with `failed-` and contain no slash. Never any other prefix. */
function listFailedBranches(cwd: string): string[] {
  const out = gitOrThrow(cwd, ['ls-remote', '--heads', 'origin', `${FAILED_PREFIX}*`]);
  if (!out) return [];
  return out
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const ref = line.split(/\s+/)[1] ?? '';
      return ref.replace(/^refs\/heads\//, '');
    })
    .filter((name) => name.startsWith(FAILED_PREFIX) && !name.includes('/'))
    .sort((a, b) => a.localeCompare(b));
}

function escapeCell(value: string): string {
  return value.replace(/[\r\n|]+/g, ' ').trim();
}

/** Short markdown report for the run summary and the one rolling issue. */
export function formatCleanupReport(summary: CleanupSummary): string {
  const lines: string[] = [
    ISSUE_MARKER,
    `# Failed branch cleanup — ${summary.finishedAt}`,
    '',
    `Base: \`origin/${summary.baseBranch}\` at \`${summary.baseTip.slice(0, 7)}\`. ` +
      `Dry run: ${summary.dryRun ? 'yes' : 'no'}. Grace period: ${summary.minAgeHours} hour(s).`,
    '',
    `- Deleted: ${summary.deleted}`,
  ];
  if (summary.dryRun) lines.push(`- Would delete: ${summary.wouldDelete}`);
  lines.push(
    `- Kept because unmerged: ${summary.unmerged.length}`,
    `- Kept for another reason: ${summary.otherKept.length}`,
    '',
    '## Kept because unmerged',
    ''
  );
  if (summary.unmerged.length === 0) {
    lines.push('_None._');
  } else {
    lines.push('| Branch | Tip | Unlanded patches | Why kept |', '| --- | --- | ---: | --- |');
    for (const item of summary.unmerged) {
      lines.push(
        `| \`${escapeCell(item.branch)}\` | \`${escapeCell(item.tip.slice(0, 7))}\` | ${item.unlandedCommits} | ${escapeCell(item.reason)} |`
      );
    }
  }
  if (summary.otherKept.length > 0) {
    lines.push('', '## Kept for another reason', '', '| Branch | Tip | Outcome | Why kept |', '| --- | --- | --- | --- |');
    for (const item of summary.otherKept) {
      lines.push(
        `| \`${escapeCell(item.branch)}\` | \`${escapeCell(item.tip.slice(0, 7))}\` | ${item.outcome} | ${escapeCell(item.reason)} |`
      );
    }
  }
  lines.push('');
  return lines.join('\n');
}

/** One line per fact the run log must carry. */
export function summariseCleanup(summary: CleanupSummary): string[] {
  const lines = [
    `[cleanup-failed-branches] Done — ${summary.deleted} deleted, ${summary.unmerged.length} kept because unmerged, ${summary.otherKept.length} kept for another reason.`,
  ];
  if (summary.dryRun) lines.push(`[cleanup-failed-branches] Dry run — would delete ${summary.wouldDelete}.`);
  for (const item of summary.unmerged) {
    lines.push(
      `[cleanup-failed-branches] KEPT (unmerged) ${item.branch} ${item.tip.slice(0, 7)}: ${item.reason}`
    );
  }
  return lines;
}

function defaultPublishReport(summary: CleanupSummary): void {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) return;
  const body = formatCleanupReport(summary);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'failed-branch-cleanup-'));
  const bodyFile = path.join(tempDir, 'report.md');
  fs.writeFileSync(bodyFile, body, 'utf8');
  const env = { ...process.env, GH_TOKEN: token };
  try {
    const list = runCmd(
      'gh',
      [
        'issue',
        'list',
        '--repo',
        repo,
        '--state',
        'open',
        '--search',
        `${ISSUE_LABEL} in:body`,
        '--json',
        'number',
        '--jq',
        '.[0].number // empty',
      ],
      process.cwd(),
      env
    );
    const existing = list.status === 0 ? list.stdout.trim() : '';
    if (existing) {
      const edit = runCmd('gh', ['issue', 'edit', existing, '--repo', repo, '--body-file', bodyFile], process.cwd(), env);
      if (edit.status !== 0) {
        throw new Error(`gh issue edit ${existing} failed: ${edit.stderr || edit.stdout}`);
      }
      console.log(`[cleanup-failed-branches] Updated rolling issue #${existing} in ${repo}.`);
      return;
    }
    runCmd(
      'gh',
      [
        'label',
        'create',
        ISSUE_LABEL,
        '--repo',
        repo,
        '--color',
        '0e8a16',
        '--description',
        'Cleanup report for failed-* Merge Train branches',
        '--force',
      ],
      process.cwd(),
      env
    );
    const create = runCmd(
      'gh',
      ['issue', 'create', '--repo', repo, '--title', 'Failed branch cleanup', '--label', ISSUE_LABEL, '--body-file', bodyFile],
      process.cwd(),
      env
    );
    if (create.status !== 0) {
      throw new Error(`gh issue create failed: ${create.stderr || create.stdout}`);
    }
    console.log(`[cleanup-failed-branches] Opened rolling issue in ${repo}: ${create.stdout.trim()}`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

/**
 * Inspect one candidate after a fresh fetch. Returns the decision without mutating anything; the
 * caller performs the delete only for an eligible branch on a real run.
 */
function inspectBranch(
  cwd: string,
  branch: string,
  baseBranch: string,
  minAgeHours: number,
  now: number,
  dryRun: boolean
): CleanupItemResult {
  const protectedBranch = (PROTECTED_FAILED_BRANCHES as readonly string[]).includes(branch);
  const baseFetch = git(cwd, ['fetch', '--quiet', 'origin', baseBranch]);
  if (baseFetch.status !== 0) {
    return {
      branch,
      tip: '',
      ageHours: 0,
      unlandedCommits: 0,
      ancestor: false,
      outcome: 'kept-error',
      reason: `could not fetch origin/${baseBranch}; keeping on doubt`,
    };
  }
  const branchFetch = git(cwd, ['fetch', '--quiet', '--force', 'origin', `+refs/heads/${branch}:refs/remotes/origin/${branch}`]);
  if (branchFetch.status !== 0) {
    return {
      branch,
      tip: '',
      ageHours: 0,
      unlandedCommits: 0,
      ancestor: false,
      outcome: 'kept-error',
      reason: 'could not fetch the branch; keeping on doubt',
    };
  }
  const mainRes = git(cwd, ['rev-parse', '--verify', `refs/remotes/origin/${baseBranch}^{commit}`]);
  const tipRes = git(cwd, ['rev-parse', '--verify', `refs/remotes/origin/${branch}^{commit}`]);
  if (mainRes.status !== 0 || tipRes.status !== 0) {
    return {
      branch,
      tip: '',
      ageHours: 0,
      unlandedCommits: 0,
      ancestor: false,
      outcome: 'kept-error',
      reason: 'could not read the branch tip or origin/main tip; keeping on doubt',
    };
  }
  const baseTip = mainRes.stdout.trim();
  const tip = tipRes.stdout.trim();

  const ancestorRes = git(cwd, ['merge-base', '--is-ancestor', tip, baseTip]);
  if (ancestorRes.status !== 0 && ancestorRes.status !== 1) {
    return {
      branch,
      tip,
      ageHours: 0,
      unlandedCommits: 0,
      ancestor: false,
      outcome: 'kept-error',
      reason: `merge-base --is-ancestor failed (exit ${ancestorRes.status}); keeping on doubt`,
    };
  }
  const ancestor = ancestorRes.status === 0;

  const cherryRes = git(cwd, ['cherry', `origin/${baseBranch}`, `origin/${branch}`]);
  if (cherryRes.status !== 0) {
    return {
      branch,
      tip,
      ageHours: 0,
      unlandedCommits: 0,
      ancestor,
      outcome: 'kept-error',
      reason: 'git cherry failed; keeping on doubt',
    };
  }
  const unlandedCommits = cherryRes.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('+')).length;

  const dateRes = git(cwd, ['show', '-s', '--format=%ct', tip]);
  if (dateRes.status !== 0) {
    return {
      branch,
      tip,
      ageHours: 0,
      unlandedCommits,
      ancestor,
      outcome: 'kept-error',
      reason: 'could not read the tip committer date; keeping on doubt',
    };
  }
  const committedAt = Number(dateRes.stdout.trim());
  if (!Number.isFinite(committedAt)) {
    return {
      branch,
      tip,
      ageHours: 0,
      unlandedCommits,
      ancestor,
      outcome: 'kept-error',
      reason: 'could not read the tip committer date; keeping on doubt',
    };
  }
  const ageHours = Math.max(0, Math.floor((now - committedAt) / 3600));

  const result = (outcome: CleanupOutcome, reason: string): CleanupItemResult => ({
    branch,
    tip,
    ageHours,
    unlandedCommits,
    ancestor,
    outcome,
    reason,
  });

  if (protectedBranch) return result('kept-protected', 'named branch is always kept');
  if (unlandedCommits > 0) {
    const reason = !ancestor
      ? `not an ancestor of origin/${baseBranch}; ${unlandedCommits} patch(es) not on ${baseBranch}`
      : `${unlandedCommits} patch(es) not on ${baseBranch}`;
    return result('kept-unmerged', reason);
  }
  if (now - committedAt < minAgeHours * 3600) {
    return result('kept-too-recent', `younger than the ${minAgeHours} hour grace period`);
  }
  if (dryRun) {
    return result(
      'would-delete',
      ancestor
        ? `fully merged into origin/${baseBranch}`
        : `all changes are on origin/${baseBranch} (patch-equivalent or merge-only)`
    );
  }
  return result(
    'deleted',
    ancestor
      ? `fully merged into origin/${baseBranch}`
      : `all changes are on origin/${baseBranch} (patch-equivalent or merge-only)`
  );
}

export async function cleanupFailedBranches(options: CleanupOptions): Promise<CleanupSummary> {
  const cwd = path.resolve(options.cwd);
  const errors: string[] = [];
  const remote = git(cwd, ['remote', 'get-url', 'origin']);
  if (remote.status !== 0) {
    errors.push(`could not read the origin remote URL: ${(remote.stderr || remote.stdout).trim()}`);
  } else {
    assertPushAllowedInTestOrProbe(remote.stdout.trim());
  }
  const dryRun = options.dryRun ?? false;
  const minAgeHours = options.minAgeHours ?? 24;
  const baseBranch = options.baseBranch ?? 'main';
  const now = options.now ?? Math.floor(Date.now() / 1000);
  const processed: CleanupItemResult[] = [];

  const initialMain = git(cwd, ['rev-parse', '--verify', 'origin/main']);
  const baseTip = initialMain.status === 0 ? initialMain.stdout.trim() : '';

  let branches: string[] = [];
  try {
    branches = listFailedBranches(cwd);
  } catch (err) {
    // Reading the branch list failed; record the error so the CLI exits non-zero instead of reporting a clean run.
    errors.push(
      `could not list failed-* branches; keeping everything: ${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }

  for (const branch of branches) {
    const inspected = inspectBranch(cwd, branch, baseBranch, minAgeHours, now, dryRun);
    if (inspected.outcome === 'deleted') {
      // Delete only this exact tip that was just checked after a fresh fetch. A lease means a push
      // racing the check keeps the branch instead of deleting unreviewed commits.
      const del = git(cwd, [
        'push',
        '--quiet',
        `--force-with-lease=refs/heads/${branch}:${inspected.tip}`,
        'origin',
        `:refs/heads/${branch}`,
      ]);
      if (del.status !== 0) {
        processed.push({
          ...inspected,
          outcome: 'kept-error',
          reason: `delete refused or failed; keeping on doubt: ${(del.stderr || del.stdout).trim()}`,
        });
        continue;
      }
      console.log(`[cleanup-failed-branches] DELETED ${branch} (${inspected.tip.slice(0, 7)}) — ${inspected.reason}.`);
    }
    processed.push(inspected);
  }

  const finalMain = git(cwd, ['rev-parse', '--verify', `origin/${baseBranch}`]);
  const finishedTip = finalMain.status === 0 ? finalMain.stdout.trim() : baseTip;
  const deleted = processed.filter((item) => item.outcome === 'deleted').length;
  const wouldDelete = processed.filter((item) => item.outcome === 'would-delete').length;
  const unmerged = processed.filter((item) => item.unlandedCommits > 0);
  const unmergedSet = new Set(unmerged);
  const otherKept = processed.filter(
    (item) => item.outcome !== 'deleted' && item.outcome !== 'would-delete' && !unmergedSet.has(item)
  );

  const summary: CleanupSummary = {
    baseBranch,
    baseTip: finishedTip,
    dryRun,
    minAgeHours,
    finishedAt: new Date(now * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    processed,
    deleted,
    wouldDelete,
    unmerged,
    otherKept,
    errors,
  };

  const publish = options.publishReport ?? (dryRun ? undefined : defaultPublishReport);
  if (publish && errors.length === 0) await publish(summary);
  return summary;
}

function main(): void {
  const dryRun = process.argv.includes('--dry-run') || (process.env.DRY_RUN ?? 'true') === 'true';
  const parsedMinAge = Number(process.env.MIN_AGE_HOURS ?? '24');
  const minAgeHours = Number.isFinite(parsedMinAge) && parsedMinAge >= 0 ? parsedMinAge : 24;
  const baseBranch = process.env.BASE_BRANCH || 'main';
  const cwd = process.cwd();

  cleanupFailedBranches({ cwd, dryRun, minAgeHours, baseBranch })
    .then((summary) => {
      for (const line of summariseCleanup(summary)) console.log(line);
      const summaryFile = process.env.GITHUB_STEP_SUMMARY;
      if (summaryFile) {
        fs.appendFileSync(summaryFile, `${formatCleanupReport(summary)}\n`, 'utf8');
      }
      if (summary.errors.length > 0) {
        for (const error of summary.errors) console.error(`[cleanup-failed-branches] FAIL: ${error}`);
        console.error('[cleanup-failed-branches] FAIL — cleanup could not read the remote or branch list; reporting a failed run.');
        process.exitCode = 1;
        return;
      }
      if (dryRun) {
        console.log('[cleanup-failed-branches] Dry run complete; nothing was deleted and the rolling issue was not changed.');
      }
      process.exitCode = 0;
    })
    .catch((err: unknown) => {
      console.error(`[cleanup-failed-branches] FATAL: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    });
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
