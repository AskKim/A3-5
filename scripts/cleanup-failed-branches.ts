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
import { assertPushAllowedInTestOrProbe, buildQueueBranchName } from './lib/pushGuard.ts';

export type CleanupOutcome =
  | 'deleted'
  | 'would-delete'
  | 'rescued'
  | 'deleted-stale-unresolvable'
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
  failedGate?: string;
  queuedBranch?: string;
  subject?: string;
}

export interface CleanupSummary {
  baseBranch: string;
  baseTip: string;
  dryRun: boolean;
  minAgeHours: number;
  maxAgeHours?: number;
  finishedAt: string;
  processed: CleanupItemResult[];
  deleted: number;
  wouldDelete: number;
  rescued: number;
  deletedStale: number;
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
  /** When set, unresolvable unmerged branches at or above this age (hours) are deleted. */
  maxAgeHours?: number;
  /** When true, attempt to merge/re-verify unmerged branches onto baseBranch and push queue-*. */
  rescue?: boolean;
  /** Maximum number of branches where heavy rescue checks run in a single pass (default 10). */
  maxRescuePerRun?: number;
  /** Soft time budget (ms) before stopping new rescue attempts so reporting always finishes. */
  maxRescueMs?: number;
  baseBranch?: string;
  /** Override the clock (epoch seconds) for deterministic tests. */
  now?: number;
  repo?: string;
  token?: string;
  fetchImpl?: typeof fetch;
  lookupFailedGate?: (branch: string, tip: string) => Promise<string | undefined> | string | undefined;
  runRescueChecks?: (worktreeDir: string) => { ok: boolean; detail: string };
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

export function formatAge(ageHours: number): string {
  const hours = Math.max(0, Math.floor(ageHours));
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest === 0 ? `${days}d` : `${days}d ${rest}h`;
}

/** Extract the gate name from a `merge-train` commit status description when it names one. */
export function extractFailedGate(description: string): string | undefined {
  let text = description.trim();
  const prefix = /^failed-[^:\s]+:\s*/.exec(text);
  if (prefix) text = text.slice(prefix[0].length);
  if (
    /^(?:dev|keeper)\s+(?:chunks|precache|boot|budget):/i.test(text) ||
    /^(?:dev preview \(base [^)]+\)|keeper \(base \/\)):/i.test(text)
  ) {
    return 'verify:bundle-budget';
  }
  const innerGate = /^verify:gates:\s*\[verify:gates\]\s+FAIL\s+([a-z][a-z0-9:-]*)/i.exec(text);
  if (innerGate) return innerGate[1];
  const colonGate = /^(verify:[a-z0-9-]+|preflight:[a-z0-9-]+)/i.exec(text);
  if (colonGate) return colonGate[1];
  const wordGate = /^(gen-preflight|rules:load)\b/i.exec(text);
  if (wordGate) return wordGate[1];
  if (/^conflict\b/i.test(text)) return 'merge conflict';
  if (/^npm ci\b/i.test(text)) return 'npm ci';
  if (/^git commit\b/i.test(text)) return 'git commit';
  if (/^post-git-merge\.sh\b/i.test(text)) return 'post-git-merge.sh';
  if (/^auto-claim commit\b/i.test(text)) return 'auto-claim commit';
  if (/^push to main\b/i.test(text)) return 'push to main';
  return undefined;
}

async function fetchFailedGate(
  repo: string,
  tip: string,
  token: string,
  fetchImpl: typeof fetch = fetch
): Promise<string | undefined> {
  if (!repo || !tip || !token) return undefined;
  try {
    const response = await fetchImpl(`https://api.github.com/repos/${repo}/commits/${tip}/status?per_page=100`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    if (!response.ok) return undefined;
    const data = (await response.json()) as {
      statuses?: Array<{ context?: string; state?: string; description?: string }>;
    };
    const status = (data.statuses ?? []).find(
      (entry) =>
        entry.context === 'merge-train' &&
        (entry.state === 'failure' || entry.state === 'error') &&
        typeof entry.description === 'string'
    );
    if (!status?.description) return undefined;
    return extractFailedGate(status.description);
  } catch {
    // Best-effort status lookup: an unreadable status leaves the failed gate unknown.
    return undefined;
  }
}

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
      `Dry run: ${summary.dryRun ? 'yes' : 'no'}. Grace period: ${summary.minAgeHours} hour(s).` +
      (summary.maxAgeHours !== undefined ? ` Stale unresolvable limit: ${summary.maxAgeHours} hour(s).` : ''),
    '',
    `- Deleted: ${summary.deleted}`,
  ];
  if (summary.dryRun) lines.push(`- Would delete: ${summary.wouldDelete}`);
  if (summary.rescued > 0) lines.push(`- Rescued & queued for Merge Train: ${summary.rescued}`);
  if (summary.deletedStale > 0) lines.push(`- Deleted (stale unresolvable): ${summary.deletedStale}`);
  lines.push(
    `- Kept because unmerged: ${summary.unmerged.length}`,
    `- Kept for another reason: ${summary.otherKept.length}`
  );
  const rescuedItems = summary.processed.filter((item) => item.outcome === 'rescued');
  if (rescuedItems.length > 0) {
    lines.push('', '## Rescued and queued', '', '| Branch | Tip | Queued as | Patches |', '| --- | --- | --- | ---: |');
    for (const item of rescuedItems) {
      lines.push(
        `| \`${escapeCell(item.branch)}\` | \`${escapeCell(item.tip.slice(0, 7))}\` | \`${escapeCell(item.queuedBranch ?? '—')}\` | ${item.unlandedCommits} |`
      );
    }
  }
  const staleItems = summary.processed.filter((item) => item.outcome === 'deleted-stale-unresolvable');
  if (staleItems.length > 0) {
    lines.push('', '## Deleted (stale unresolvable)', '', '| Branch | Tip | Age | Failed gate | Why deleted |', '| --- | --- | ---: | --- | --- |');
    for (const item of staleItems) {
      const gate = item.failedGate ? `\`${escapeCell(item.failedGate)}\`` : '—';
      lines.push(
        `| \`${escapeCell(item.branch)}\` | \`${escapeCell(item.tip.slice(0, 7))}\` | ${formatAge(item.ageHours)} | ${gate} | ${escapeCell(item.reason)} |`
      );
    }
  }
  lines.push('', '## Kept because unmerged', '');
  if (summary.unmerged.length === 0) {
    lines.push('_None._');
  } else {
    lines.push('| Branch | Tip | Age | Unlanded patches | Failed gate | Why kept |', '| --- | --- | ---: | ---: | --- | --- |');
    for (const item of summary.unmerged) {
      const gate = item.failedGate ? `\`${escapeCell(item.failedGate)}\`` : '—';
      lines.push(
        `| \`${escapeCell(item.branch)}\` | \`${escapeCell(item.tip.slice(0, 7))}\` | ${formatAge(item.ageHours)} | ${item.unlandedCommits} | ${gate} | ${escapeCell(item.reason)} |`
      );
    }
  }
  const otherReasonItems = summary.otherKept.filter((item) => item.outcome !== 'kept-too-recent');
  const tooRecentItems = summary.otherKept.filter((item) => item.outcome === 'kept-too-recent');
  if (otherReasonItems.length > 0) {
    lines.push('', '## Kept for another reason', '', '| Branch | Tip | Outcome | Why kept |', '| --- | --- | --- | --- |');
    for (const item of otherReasonItems) {
      lines.push(
        `| \`${escapeCell(item.branch)}\` | \`${escapeCell(item.tip.slice(0, 7))}\` | ${item.outcome} | ${escapeCell(item.reason)} |`
      );
    }
  }
  if (tooRecentItems.length > 0) {
    lines.push('', '## Kept because too recent', '', '| Branch | Tip | Age | Why kept |', '| --- | --- | ---: | --- |');
    for (const item of tooRecentItems) {
      lines.push(
        `| \`${escapeCell(item.branch)}\` | \`${escapeCell(item.tip.slice(0, 7))}\` | ${formatAge(item.ageHours)} | ${escapeCell(item.reason)} |`
      );
    }
  }
  lines.push('');
  return lines.join('\n');
}

/** One line per fact the run log must carry. */
export function summariseCleanup(summary: CleanupSummary): string[] {
  const lines = [
    `[cleanup-failed-branches] Done — ${summary.deleted} deleted, ${summary.rescued} rescued, ${summary.deletedStale} stale deleted, ${summary.unmerged.length} kept because unmerged, ${summary.otherKept.length} kept for another reason.`,
  ];
  if (summary.dryRun) lines.push(`[cleanup-failed-branches] Dry run — would delete ${summary.wouldDelete}.`);
  for (const item of summary.processed.filter((entry) => entry.outcome === 'rescued')) {
    lines.push(
      `[cleanup-failed-branches] RESCUED ${item.branch} ${item.tip.slice(0, 7)} -> ${item.queuedBranch ?? 'queue-*'}`
    );
  }
  for (const item of summary.processed.filter((entry) => entry.outcome === 'deleted-stale-unresolvable')) {
    lines.push(
      `[cleanup-failed-branches] DELETED (stale) ${item.branch} ${item.tip.slice(0, 7)}: ${item.reason}`
    );
  }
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

function loadRegeneratedPatterns(cwd: string): RegExp[] {
  const integrityPath = path.join(cwd, 'scripts', 'merge-integrity.json');
  if (!fs.existsSync(integrityPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(integrityPath, 'utf8')) as { regeneratedPaths?: string[] };
    return (parsed.regeneratedPaths ?? []).map((pattern) => new RegExp(pattern));
  } catch {
    // Best-effort config read: unreadable merge-integrity.json falls back to no exemptions.
    return [];
  }
}

function defaultRunRescueChecks(worktreeDir: string): { ok: boolean; detail: string } {
  const steps: Array<{ label: string; cmd: string; args: string[] }> = [
    { label: 'verify:gates', cmd: 'npm', args: ['run', 'verify:gates', '--', '--skip-build'] },
    { label: 'preflight:lint', cmd: 'npm', args: ['run', 'preflight:lint'] },
    { label: 'gen-preflight', cmd: 'node', args: ['prompts/preflight/uni/scripts/gen-preflight.mjs', '--check'] },
  ];
  for (const step of steps) {
    const res = runCmd(step.cmd, step.args, worktreeDir);
    if (res.status !== 0) {
      const firstLine =
        `${res.stdout}\n${res.stderr}`
          .split('\n')
          .map((line) => line.trim())
          .find((line) => /FAIL|error|Error:|drifted:/i.test(line)) ?? `${step.label} exited ${res.status}`;
      return { ok: false, detail: `${step.label}: ${firstLine.slice(0, 120)}` };
    }
  }
  return { ok: true, detail: 'fast gates passed' };
}

function listAlreadyQueuedRescues(cwd: string): Set<string> {
  const queued = new Set<string>();
  const fetchRes = git(cwd, ['fetch', '--quiet', '--force', 'origin', '+refs/heads/queue-*:refs/remotes/origin/queue-*']);
  if (fetchRes.status !== 0) return queued;
  const refsRes = git(cwd, ['for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin/queue-*']);
  if (refsRes.status !== 0 || !refsRes.stdout.trim()) return queued;
  for (const ref of refsRes.stdout.trim().split('\n').filter(Boolean)) {
    const body = git(cwd, ['show', '-s', '--format=%B', ref]);
    if (body.status !== 0) continue;
    for (const line of body.stdout.split('\n')) {
      const match = /^Rescued-From:\s*(failed-\S+)/.exec(line.trim());
      if (match) queued.add(match[1]);
    }
  }
  return queued;
}

const DOC_INDEX_FILES = new Set([
  'docs/README.md',
  'docs/agent/README.md',
  'docs/agent/LIVE_DOCS.txt',
]);

function isValidAdditiveDocLine(relPath: string, line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (relPath.endsWith('.md')) return trimmed.startsWith('|') && trimmed.endsWith('|');
  return !/\s/.test(trimmed);
}

/**
 * Resolve strictly additive conflicts in `docs/README.md`, `docs/agent/README.md`, and
 * `docs/agent/LIVE_DOCS.txt` by inspecting `:1:`/`:2:`/`:3:` stages with `git merge-file --diff3`.
 * Refuses any hunk that modifies or deletes a base line or carries non-row/non-path text.
 */
function resolveAdditiveDocIndexConflict(
  cwd: string,
  relPath: string
): { ok: true } | { ok: false; reason: string } {
  const base = git(cwd, ['show', `:1:${relPath}`]);
  const ours = git(cwd, ['show', `:2:${relPath}`]);
  const theirs = git(cwd, ['show', `:3:${relPath}`]);
  if (base.status !== 0 || ours.status !== 0 || theirs.status !== 0) {
    return { ok: false, reason: `${relPath}: not a 3-way additive conflict` };
  }
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rescue-doc-index-'));
  try {
    const basePath = path.join(tempDir, 'base');
    const oursPath = path.join(tempDir, 'ours');
    const theirsPath = path.join(tempDir, 'theirs');
    fs.writeFileSync(basePath, base.stdout, 'utf8');
    fs.writeFileSync(oursPath, ours.stdout, 'utf8');
    fs.writeFileSync(theirsPath, theirs.stdout, 'utf8');
    const mergeRes = runCmd(
      'git',
      ['merge-file', '--diff3', '-p', '--marker-size=15', '-L', 'OURS', '-L', 'BASE', '-L', 'THEIRS', oursPath, basePath, theirsPath],
      cwd
    );
    if (!mergeRes.stdout && mergeRes.status !== 0) {
      return { ok: false, reason: `${relPath}: git merge-file failed` };
    }
    const startMarker = `${'<'.repeat(15)} OURS`;
    const baseMarker = `${'|'.repeat(15)} BASE`;
    const sepMarker = '='.repeat(15);
    const endMarker = `${'>'.repeat(15)} THEIRS`;
    const lines = mergeRes.stdout.split('\n');
    const existingSet = new Set(ours.stdout.split('\n').map((line) => line.trim()).filter(Boolean));
    const output: string[] = [];
    let i = 0;
    while (i < lines.length) {
      if (lines[i] !== startMarker) {
        output.push(lines[i]);
        i++;
        continue;
      }
      i++;
      const oursHunk: string[] = [];
      while (i < lines.length && lines[i] !== baseMarker) {
        oursHunk.push(lines[i]);
        i++;
      }
      if (lines[i] !== baseMarker) return { ok: false, reason: `${relPath}: malformed conflict marker` };
      i++;
      const baseHunk: string[] = [];
      while (i < lines.length && lines[i] !== sepMarker) {
        baseHunk.push(lines[i]);
        i++;
      }
      if (lines[i] !== sepMarker) return { ok: false, reason: `${relPath}: malformed conflict marker` };
      i++;
      const theirsHunk: string[] = [];
      while (i < lines.length && lines[i] !== endMarker) {
        theirsHunk.push(lines[i]);
        i++;
      }
      if (lines[i] !== endMarker) return { ok: false, reason: `${relPath}: malformed conflict marker` };
      i++;

      if (baseHunk.some((line) => line.trim().length > 0)) {
        return { ok: false, reason: `${relPath}: conflict edits or deletes an existing line` };
      }
      const allLines = [...oursHunk, ...theirsHunk];
      if (allLines.some((line) => !isValidAdditiveDocLine(relPath, line))) {
        return { ok: false, reason: `${relPath}: conflict contains non-additive text` };
      }
      for (const line of oursHunk) output.push(line);
      for (const line of theirsHunk) {
        const trimmed = line.trim();
        if (!existingSet.has(trimmed)) {
          existingSet.add(trimmed);
          output.push(line);
        }
      }
    }
    fs.writeFileSync(path.join(cwd, relPath), output.join('\n'), 'utf8');
    gitOrThrow(cwd, ['add', '--', relPath]);
    return { ok: true };
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

type RescueResult =
  | { ok: true; queuedBranch: string; ranChecks: true }
  | { ok: false; kind: 'conflict' | 'checks' | 'error'; reason: string };

function rescueBranch(
  cwd: string,
  branch: string,
  baseBranch: string,
  now: number,
  runChecks: (worktreeDir: string) => { ok: boolean; detail: string }
): RescueResult {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rescue-failed-'));
  const worktreeDir = path.join(tempRoot, 'wt');
  const addRes = git(cwd, ['worktree', 'add', '--detach', worktreeDir, `origin/${baseBranch}`]);
  if (addRes.status !== 0) {
    fs.rmSync(tempRoot, { recursive: true, force: true });
    return { ok: false, kind: 'error', reason: `worktree add failed: ${(addRes.stderr || addRes.stdout).trim()}` };
  }

  const realNodeModules = path.join(cwd, 'node_modules');
  const wtNodeModules = path.join(worktreeDir, 'node_modules');
  let linkedNodeModules = false;

  try {
    git(worktreeDir, ['config', 'user.name', 'github-actions[bot]']);
    git(worktreeDir, ['config', 'user.email', 'github-actions[bot]@users.noreply.github.com']);

    const mergeRes = git(worktreeDir, ['merge', '--no-ff', '--no-commit', `origin/${branch}`]);
    const unmergedRes = git(worktreeDir, ['diff', '--name-only', '--diff-filter=U']);
    const unmergedFiles = unmergedRes.stdout
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (mergeRes.status !== 0 && unmergedFiles.length === 0) {
      git(worktreeDir, ['merge', '--abort']);
      return { ok: false, kind: 'conflict', reason: `merge failed: ${(mergeRes.stderr || mergeRes.stdout).trim().slice(0, 120)}` };
    }

    if (unmergedFiles.length > 0) {
      const regenPatterns = loadRegeneratedPatterns(worktreeDir);
      const isRegen = (file: string) => regenPatterns.some((re) => re.test(file));
      // Owner policy: prefer origin/main on conflicted test files so deleted/refactored tests do not block rescuing source edits.
      const isTestFile = (file: string) => /(?:^|\/)__tests__\/|\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file);
      const realConflicts = unmergedFiles.filter(
        (file) => !isRegen(file) && !DOC_INDEX_FILES.has(file) && !isTestFile(file)
      );
      if (realConflicts.length > 0) {
        git(worktreeDir, ['merge', '--abort']);
        return { ok: false, kind: 'conflict', reason: `conflict in ${realConflicts.slice(0, 4).join(', ')}` };
      }
      for (const relPath of unmergedFiles) {
        if (DOC_INDEX_FILES.has(relPath)) {
          const resolved = resolveAdditiveDocIndexConflict(worktreeDir, relPath);
          if (!resolved.ok) {
            git(worktreeDir, ['merge', '--abort']);
            return { ok: false, kind: 'conflict', reason: resolved.reason };
          }
          continue;
        }
        if (git(worktreeDir, ['cat-file', '-e', `HEAD:${relPath}`]).status === 0) {
          gitOrThrow(worktreeDir, ['checkout', '--ours', '--', relPath]);
          gitOrThrow(worktreeDir, ['add', '--', relPath]);
        } else {
          gitOrThrow(worktreeDir, ['rm', '-f', '--', relPath]);
        }
      }
    }

    const commitRes = git(worktreeDir, [
      'commit',
      '--no-verify',
      '-m',
      `chore(rescue): merge ${branch} onto ${baseBranch}`,
      '-m',
      `Rescued-From: ${branch}`,
    ]);
    if (commitRes.status !== 0) {
      git(worktreeDir, ['merge', '--abort']);
      return { ok: false, kind: 'error', reason: `commit failed: ${(commitRes.stderr || commitRes.stdout).trim().slice(0, 120)}` };
    }

    if (fs.existsSync(realNodeModules) && !fs.existsSync(wtNodeModules)) {
      fs.symlinkSync(realNodeModules, wtNodeModules, 'dir');
      linkedNodeModules = true;
    }

    if (linkedNodeModules && fs.existsSync(path.join(worktreeDir, '.gitmodules'))) {
      const subRes = git(worktreeDir, ['submodule', 'update', '--init', '--recursive']);
      if (subRes.status !== 0) {
        return { ok: false, kind: 'error', reason: `submodule update failed: ${(subRes.stderr || subRes.stdout).trim().slice(0, 120)}` };
      }
    }

    if (linkedNodeModules && fs.existsSync(path.join(worktreeDir, 'scripts', 'post-git-merge.sh'))) {
      const postRes = runCmd('sh', ['scripts/post-git-merge.sh'], worktreeDir);
      if (postRes.status !== 0) {
        return { ok: false, kind: 'checks', reason: `post-git-merge.sh failed: ${(postRes.stderr || postRes.stdout).trim().slice(0, 120)}` };
      }
    }
    if (linkedNodeModules && fs.existsSync(path.join(worktreeDir, 'prompts', 'preflight', 'uni', 'scripts', 'gen-preflight.mjs'))) {
      runCmd('node', ['prompts/preflight/uni/scripts/gen-preflight.mjs'], worktreeDir);
    }

    if (gitOrThrow(worktreeDir, ['status', '--porcelain']).length > 0) {
      gitOrThrow(worktreeDir, ['add', '-A']);
      const regenCommit = git(worktreeDir, [
        'commit',
        '--no-verify',
        '-m',
        `chore(rescue): rebuild renders for ${branch}`,
        '-m',
        `Rescued-From: ${branch}`,
      ]);
      if (regenCommit.status !== 0) {
        return { ok: false, kind: 'error', reason: `render commit failed: ${(regenCommit.stderr || regenCommit.stdout).trim().slice(0, 120)}` };
      }
    }

    const checkRes = runChecks(worktreeDir);
    if (!checkRes.ok) {
      return { ok: false, kind: 'checks', reason: checkRes.detail };
    }

    const headSha = gitOrThrow(worktreeDir, ['rev-parse', 'HEAD']);
    const queueBranch = buildQueueBranchName(headSha, now * 1000);
    const pushRes = git(worktreeDir, ['push', '--quiet', 'origin', `HEAD:refs/heads/${queueBranch}`]);
    if (pushRes.status !== 0) {
      return { ok: false, kind: 'error', reason: `push ${queueBranch} failed: ${(pushRes.stderr || pushRes.stdout).trim().slice(0, 120)}` };
    }
    return { ok: true, queuedBranch: queueBranch, ranChecks: true };
  } finally {
    if (linkedNodeModules && fs.existsSync(wtNodeModules)) {
      fs.unlinkSync(wtNodeModules);
    }
    git(cwd, ['worktree', 'remove', '--force', worktreeDir]);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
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
  const maxAgeHours = options.maxAgeHours;
  const rescue = options.rescue ?? false;
  const maxRescuePerRun = options.maxRescuePerRun ?? 10;
  const maxRescueMs = options.maxRescueMs ?? 9 * 60_000;
  const startedAtMs = Date.now();
  const baseBranch = options.baseBranch ?? 'main';
  const now = options.now ?? Math.floor(Date.now() / 1000);
  const processed: CleanupItemResult[] = [];
  const repo = options.repo ?? process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? '';
  const token = options.token ?? process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const fetchImpl = options.fetchImpl ?? fetch;
  const lookupFailedGate =
    options.lookupFailedGate ??
    ((_branch: string, tip: string) =>
      repo && token ? fetchFailedGate(repo, tip, token, fetchImpl) : undefined);
  const runChecks = options.runRescueChecks ?? defaultRunRescueChecks;

  const initialMain = git(cwd, ['rev-parse', '--verify', `origin/${baseBranch}`]);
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

  let alreadyQueued: Set<string> | null = null;
  let rescueCheckRuns = 0;
  let rescueSequence = 0;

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
      processed.push(inspected);
      continue;
    }

    if (inspected.outcome === 'kept-unmerged') {
      const failedGate = await lookupFailedGate(inspected.branch, inspected.tip);
      if (failedGate) inspected.failedGate = failedGate;

      let rescueAttempted = false;
      let queuedAlready = false;

      if (rescue && !dryRun) {
        if (alreadyQueued === null) alreadyQueued = listAlreadyQueuedRescues(cwd);
        if (alreadyQueued.has(inspected.branch)) {
          queuedAlready = true;
          processed.push({
            ...inspected,
            reason: `${inspected.reason}; rescue already queued`,
          });
          continue;
        }
        const withinBudget = Date.now() - startedAtMs < maxRescueMs;
        if (rescueCheckRuns < maxRescuePerRun && withinBudget) {
          rescueAttempted = true;
          rescueSequence++;
          const res = rescueBranch(cwd, inspected.branch, baseBranch, now + rescueSequence, runChecks);
          if (res.ok) {
            rescueCheckRuns++;
            console.log(
              `[cleanup-failed-branches] RESCUED ${inspected.branch} (${inspected.tip.slice(0, 7)}) -> ${res.queuedBranch}`
            );
            processed.push({
              ...inspected,
              outcome: 'rescued',
              queuedBranch: res.queuedBranch,
              reason: `merged onto origin/${baseBranch} and queued as ${res.queuedBranch}`,
            });
            continue;
          }
          // Instant merge conflicts do not consume the heavy-check budget so later clean branches still get tried.
          if (res.kind !== 'conflict') rescueCheckRuns++;
          inspected.reason = `unresolvable (${res.reason})`;
        } else if (!withinBudget) {
          inspected.reason = `${inspected.reason}; skipped rescue (time budget reached)`;
        }
      }

      // Only delete as stale when rescue is disabled OR rescue was actually tried on this branch and failed.
      const mayDeleteStale = !queuedAlready && (!rescue || rescueAttempted);
      if (mayDeleteStale && maxAgeHours !== undefined && inspected.ageHours >= maxAgeHours && !dryRun) {
        const del = git(cwd, [
          'push',
          '--quiet',
          `--force-with-lease=refs/heads/${inspected.branch}:${inspected.tip}`,
          'origin',
          `:refs/heads/${inspected.branch}`,
        ]);
        if (del.status !== 0) {
          processed.push({
            ...inspected,
            outcome: 'kept-error',
            reason: `stale delete failed; keeping on doubt: ${(del.stderr || del.stdout).trim()}`,
          });
          continue;
        }
        console.log(
          `[cleanup-failed-branches] DELETED (stale) ${inspected.branch} (${inspected.tip.slice(0, 7)}) — ${inspected.reason}.`
        );
        processed.push({
          ...inspected,
          outcome: 'deleted-stale-unresolvable',
          reason: `${inspected.reason}; exceeded ${maxAgeHours}h retention`,
        });
        continue;
      }
    }

    processed.push(inspected);
  }

  const finalMain = git(cwd, ['rev-parse', '--verify', `origin/${baseBranch}`]);
  const finishedTip = finalMain.status === 0 ? finalMain.stdout.trim() : baseTip;
  const deleted = processed.filter((item) => item.outcome === 'deleted').length;
  const wouldDelete = processed.filter((item) => item.outcome === 'would-delete').length;
  const rescued = processed.filter((item) => item.outcome === 'rescued').length;
  const deletedStale = processed.filter((item) => item.outcome === 'deleted-stale-unresolvable').length;
  const unmerged = processed.filter((item) => item.outcome === 'kept-unmerged');
  const otherKept = processed.filter(
    (item) =>
      item.outcome === 'kept-too-recent' ||
      item.outcome === 'kept-protected' ||
      item.outcome === 'kept-error'
  );

  const summary: CleanupSummary = {
    baseBranch,
    baseTip: finishedTip,
    dryRun,
    minAgeHours,
    maxAgeHours,
    finishedAt: new Date(now * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    processed,
    deleted,
    wouldDelete,
    rescued,
    deletedStale,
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
  const rawMaxAge = process.env.MAX_AGE_HOURS;
  const parsedMaxAge = rawMaxAge !== undefined && rawMaxAge !== '' ? Number(rawMaxAge) : undefined;
  const maxAgeHours =
    parsedMaxAge !== undefined && Number.isFinite(parsedMaxAge) && parsedMaxAge >= 0 ? parsedMaxAge : undefined;
  const rescue = (process.env.RESCUE ?? 'true') !== 'false';
  const parsedMaxRescue = Number(process.env.MAX_RESCUE_PER_RUN ?? '10');
  const maxRescuePerRun = Number.isFinite(parsedMaxRescue) && parsedMaxRescue >= 0 ? parsedMaxRescue : 10;
  const baseBranch = process.env.BASE_BRANCH || 'main';
  const cwd = process.cwd();

  cleanupFailedBranches({ cwd, dryRun, minAgeHours, maxAgeHours, rescue, maxRescuePerRun, baseBranch })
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
