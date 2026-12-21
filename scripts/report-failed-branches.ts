#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Re-checks the Merge Train `failed-*` branches still kept off `main` and
 * refreshes the unmerged list on the existing cleanup rolling issue. It runs from
 * `.github/workflows/report-failed-branches.yml` daily at 08:47 UTC and by manual dispatch. Each
 * run fetches fresh `origin/main` and origin `failed-*` heads, reuses the cleanup script's own
 * `git cherry` rule in dry-run mode, lists unmerged branches with age and the failed gate each one
 * names when known, names branches older than 3 days, and notes the three kept branches that need
 * a call. It is report-only: it never deletes a branch, never pushes to `main`, never edits repo
 * files, never opens a PR and never opens a new issue. It writes only one comment on the existing
 * rolling cleanup issue labelled `failed-branch-cleanup`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exported `reportFailedBranches()` follows `scripts/cleanup-failed-branches.ts`: it takes a `cwd`,
 * optional overrides for time, the failed-gate lookup and the report publisher, and drives a real
 * or throwaway GitHub clone. The workflow invokes this file with
 * `npx tsx scripts/report-failed-branches.ts`; tests in
 * `src/domain/__tests__/reportFailedBranches.test.ts` run it against temporary bare `origin` and
 * worktree repos without touching GitHub.
 *
 * Reuse and safety:
 *   - Fresh fetch: `origin/<base>` and `refs/heads/failed-*` are fetched before listing.
 *   - Branch rule: `cleanupFailedBranches({ dryRun: true, minAgeHours: 0 })` lists only remote
 *     `failed-*` heads with no slash, performs the same per-branch fresh fetch and `git cherry`
 *     test, and never deletes because dry-run leaves every branch in place.
 *   - Unmerged list: every processed branch with at least one `+` line in `git cherry` is reported;
 *     branches merged or patch-equivalent to `origin/main` (zero `+` lines) are not listed.
 *   - Age: the tip committer date gives age in hours; branches at or older than `OLD_BRANCH_HOURS`
 *     (72 hours, 3 days) are named as older.
 *   - Failed gate: the `merge-train` failure/error status on the branch tip names the failed gate
 *     (`verify:bundle-budget`, `verify:gates`, merge conflict, and so on) when the GitHub API has
 *     it; otherwise the cell is `—`.
 *   - Needs a call: the three branches from `FAILED_BRANCH_RESCUE_2026-12-16.md` are named in the
 *     report and kept; nothing is marked for deletion.
 *   - Publishing: the report finds the existing open rolling issue through the same label/search
 *     as the cleanup script (`failed-branch-cleanup in:body`) and requires the
 *     `<!-- failed-branch-cleanup -->` marker. It comments on that issue only; it refuses to open a
 *     new issue when none is found.
 *   - Clean case: when no branch is unmerged, the body is the marker plus one short line.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  cleanupFailedBranches,
  ISSUE_LABEL,
  ISSUE_MARKER,
  PROTECTED_FAILED_BRANCHES,
  type CleanupSummary,
} from './cleanup-failed-branches';

export const REPORT_MARKER = '<!-- failed-branch-unmerged-report -->';
export const OLD_BRANCH_HOURS = 72;

/** The three kept branches that need a call, read from FAILED_BRANCH_RESCUE_2026-12-16.md. */
export const NEEDS_A_CALL_FAILED_BRANCHES = [
  'failed-1797117143000-baf844964',
  'failed-1797117374000-a75228519',
  'failed-1797117766000-a75228519',
] as const;

export interface UnmergedReportItem {
  branch: string;
  tip: string;
  ageHours: number;
  unlandedCommits: number;
  ancestor: boolean;
  failedGate?: string;
  needsACall: boolean;
  olderThanThreshold: boolean;
  protectedBranch: boolean;
}

export interface UnmergedReport {
  baseBranch: string;
  baseTip: string;
  finishedAt: string;
  oldBranchHours: number;
  unmerged: UnmergedReportItem[];
  errors: CleanupSummary['otherKept'];
}

export interface CommandResult {
  status: number;
  stdout: string;
  stderr: string;
}

export type GhRunner = (args: string[]) => CommandResult;

export interface ReportOptions {
  cwd: string;
  baseBranch?: string;
  /** Override the clock (epoch seconds) for deterministic tests. */
  now?: number;
  repo?: string;
  token?: string;
  lookupFailedGate?: (branch: string, tip: string) => Promise<string | undefined> | string | undefined;
  publishReport?: (report: UnmergedReport, markdown: string) => Promise<void> | void;
  fetchImpl?: typeof fetch;
}

function git(cwd: string, args: string[]): CommandResult {
  const res = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
}

/** Fetch fresh `origin/<base>` and the origin `failed-*` heads before looking at anything. */
function freshFetch(cwd: string, baseBranch: string): void {
  const base = git(cwd, [
    'fetch',
    '--quiet',
    '--force',
    'origin',
    `+refs/heads/${baseBranch}:refs/remotes/origin/${baseBranch}`,
  ]);
  if (base.status !== 0) {
    throw new Error(`could not fetch origin/${baseBranch}: ${(base.stderr || base.stdout).trim()}`);
  }
  const heads = git(cwd, [
    'fetch',
    '--quiet',
    '--force',
    'origin',
    '+refs/heads/failed-*:refs/remotes/origin/failed-*',
  ]);
  if (heads.status !== 0) {
    throw new Error(`could not fetch origin failed-* heads: ${(heads.stderr || heads.stdout).trim()}`);
  }
}

/** Extract the gate name from a `merge-train` commit status description when it names one. */
export function extractFailedGate(description: string): string | undefined {
  let text = description.trim();
  const prefix = /^failed-[^:\s]+:\s*/.exec(text);
  if (prefix) text = text.slice(prefix[0].length);
  // A bundle-budget refusal starts with the direction and the count, not a gate name: the current
  // message says `dev precache:`, `dev chunks:` or `keeper boot:`; older failed-* branches still
  // carry `dev preview (base /A3-5/): precache size:` or `keeper (base /): boot closure size:`.
  if (
    /^(?:dev|keeper)\s+(?:chunks|precache|boot|budget):/i.test(text) ||
    /^(?:dev preview \(base [^)]+\)|keeper \(base \/\)):/i.test(text)
  ) {
    return 'verify:bundle-budget';
  }
  // A `verify:gates` refusal carries the gate that actually failed on its FAIL line, for example
  // `verify:gates: [verify:gates] FAIL verify:wire`. Name that inner gate rather than the runner.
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

/** Read the `merge-train` failed gate for a branch tip from the GitHub commit-status API. */
export async function fetchFailedGate(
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
    // Best-effort status lookup: an unreadable status leaves the failed gate unknown; branch listing never depends on it.
    return undefined;
  }
}

export function formatAge(ageHours: number): string {
  const hours = Math.max(0, Math.floor(ageHours));
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest === 0 ? `${days}d` : `${days}d ${rest}h`;
}

function escapeCell(value: string): string {
  return value.replace(/[\r\n|]+/g, ' ').trim();
}

/** The comment body added to the existing cleanup rolling issue. */
export function formatUnmergedReport(report: UnmergedReport): string {
  const lines: string[] = [REPORT_MARKER];
  if (report.unmerged.length === 0) {
    const errors =
      report.errors.length > 0
        ? ` Could not check: ${report.errors.length} (${report.errors.map((item) => `\`${item.branch}\``).join(', ')}).`
        : '';
    lines.push(
      `No unmerged \`failed-*\` branches as of ${report.finishedAt} (\`origin/${report.baseBranch}\` at \`${report.baseTip.slice(0, 7)}\`).${errors} Report only — no branch is deleted.`
    );
    return `${lines.join('\n')}\n`;
  }

  const oldDays = Math.round(report.oldBranchHours / 24);
  const oldBranches = report.unmerged.filter((item) => item.olderThanThreshold);
  const needsCall = report.unmerged.filter((item) => item.needsACall);

  lines.push(
    `## Failed-branch unmerged report — ${report.finishedAt}`,
    '',
    `Base: \`origin/${report.baseBranch}\` at \`${report.baseTip.slice(0, 7)}\`. Fresh fetch of \`origin/${report.baseBranch}\` and origin \`failed-*\` heads.`,
    `Unmerged \`failed-*\` branches: ${report.unmerged.length} (older than ${oldDays} days: ${oldBranches.length}). Report only — no branch is marked for deletion.`,
    ''
  );
  if (needsCall.length > 0) {
    lines.push(
      `**Needs a call (kept, never marked for deletion):** ${needsCall
        .map((item) => `\`${item.branch}\``)
        .join(', ')}.`,
      ''
    );
  }
  if (oldBranches.length > 0) {
    lines.push(
      `**Older than ${oldDays} days:** ${oldBranches.map((item) => `\`${item.branch}\``).join(', ')}.`,
      ''
    );
  } else {
    lines.push(`**Older than ${oldDays} days:** none.`, '');
  }

  lines.push(
    '| Branch | Tip | Age | Unlanded patches | Failed gate | Note |',
    '| --- | --- | ---: | ---: | --- | --- |'
  );
  for (const item of report.unmerged) {
    const notes: string[] = [];
    if (item.needsACall) notes.push('needs a call — kept, never marked for deletion');
    else if (item.protectedBranch) notes.push('always kept — never marked for deletion');
    if (item.olderThanThreshold) notes.push(`older than ${oldDays} days`);
    const note = notes.length > 0 ? notes.join('; ') : '—';
    const gate = item.failedGate ? `\`${escapeCell(item.failedGate)}\`` : '—';
    lines.push(
      `| \`${escapeCell(item.branch)}\` | \`${escapeCell(item.tip.slice(0, 7))}\` | ${formatAge(item.ageHours)} | ${item.unlandedCommits} | ${gate} | ${note} |`
    );
  }
  if (report.errors.length > 0) {
    lines.push(
      '',
      `**Could not check (${report.errors.length}):** ${report.errors
        .map((item) => `\`${escapeCell(item.branch)}\` — ${escapeCell(item.reason)}`)
        .join('; ')}.`
    );
  }
  lines.push('');
  return lines.join('\n');
}

export function summariseUnmergedReport(report: UnmergedReport): string[] {
  if (report.unmerged.length === 0) {
    return [
      `[report-failed-branches] No unmerged failed-* branches on origin/${report.baseBranch} at ${report.baseTip.slice(0, 7)}.`,
    ];
  }
  const oldCount = report.unmerged.filter((item) => item.olderThanThreshold).length;
  const lines = [
    `[report-failed-branches] ${report.unmerged.length} unmerged failed-* branch(es), ${oldCount} older than ${Math.round(report.oldBranchHours / 24)} days. Report only — no branch deleted.`,
  ];
  for (const item of report.unmerged) {
    const gate = item.failedGate ? ` failed gate: ${item.failedGate}` : '';
    const note = item.needsACall
      ? ' [needs a call; never marked for deletion]'
      : item.olderThanThreshold
        ? ' [older]'
        : '';
    lines.push(
      `[report-failed-branches] UNMERGED ${item.branch} ${item.tip.slice(0, 7)} age ${formatAge(item.ageHours)} patches ${item.unlandedCommits}${gate}${note}`
    );
  }
  for (const error of report.errors) {
    lines.push(`[report-failed-branches] ERROR ${error.branch}: ${error.reason}`);
  }
  return lines;
}

function runGh(args: string[], token: string, ghRun?: GhRunner): CommandResult {
  if (ghRun) return ghRun(args);
  const res = spawnSync('gh', args, {
    encoding: 'utf8',
    env: { ...process.env, GH_TOKEN: token },
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
}

/**
 * Find the existing open cleanup rolling issue through the same search the cleanup script uses.
 * It must carry the cleanup marker; this report refuses to open a new issue when none is found.
 */
export function findRollingIssueNumber(repo: string, token: string, ghRun?: GhRunner): string {
  const res = runGh(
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
      'number,body',
    ],
    token,
    ghRun
  );
  if (res.status !== 0) {
    throw new Error(`gh issue list failed: ${(res.stderr || res.stdout).trim()}`);
  }
  let issues: Array<{ number?: number; body?: string }>;
  try {
    issues = JSON.parse(res.stdout || '[]') as Array<{ number?: number; body?: string }>;
  } catch (err) {
    throw new Error(
      `gh issue list returned unreadable JSON: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  const match = issues.find(
    (issue) => typeof issue.number === 'number' && (issue.body ?? '').includes(ISSUE_MARKER)
  );
  if (!match || typeof match.number !== 'number') {
    throw new Error(
      `No open issue for \`${ISSUE_LABEL}\` carries ${ISSUE_MARKER}; refusing to open a new issue.`
    );
  }
  return String(match.number);
}

function defaultPublishReport(_report: UnmergedReport, markdown: string): void {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) {
    throw new Error('GH_TOKEN and REPO are required to comment on the existing cleanup rolling issue.');
  }
  const issueNumber = findRollingIssueNumber(repo, token);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'failed-branch-report-'));
  const bodyFile = path.join(tempDir, 'report.md');
  fs.writeFileSync(bodyFile, markdown, 'utf8');
  try {
    const res = runGh(['issue', 'comment', issueNumber, '--repo', repo, '--body-file', bodyFile], token);
    if (res.status !== 0) {
      throw new Error(`gh issue comment ${issueNumber} failed: ${(res.stderr || res.stdout).trim()}`);
    }
    console.log(`[report-failed-branches] Commented on rolling issue #${issueNumber} in ${repo}.`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

export async function reportFailedBranches(options: ReportOptions): Promise<UnmergedReport> {
  const cwd = path.resolve(options.cwd);
  const baseBranch = options.baseBranch ?? 'main';
  const now = options.now ?? Math.floor(Date.now() / 1000);

  freshFetch(cwd, baseBranch);
  const summary = await cleanupFailedBranches({
    cwd,
    dryRun: true,
    minAgeHours: 0,
    baseBranch,
    now,
  });

  const repo = options.repo ?? process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? '';
  const token = options.token ?? process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const fetchImpl = options.fetchImpl ?? fetch;
  const lookupFailedGate =
    options.lookupFailedGate ??
    ((_branch: string, tip: string) =>
      repo && token ? fetchFailedGate(repo, tip, token, fetchImpl) : undefined);

  const unmerged: UnmergedReportItem[] = [];
  for (const item of summary.unmerged) {
    const failedGate = await lookupFailedGate(item.branch, item.tip);
    unmerged.push({
      branch: item.branch,
      tip: item.tip,
      ageHours: item.ageHours,
      unlandedCommits: item.unlandedCommits,
      ancestor: item.ancestor,
      failedGate,
      needsACall: (NEEDS_A_CALL_FAILED_BRANCHES as readonly string[]).includes(item.branch),
      olderThanThreshold: item.ageHours >= OLD_BRANCH_HOURS,
      protectedBranch: (PROTECTED_FAILED_BRANCHES as readonly string[]).includes(item.branch),
    });
  }

  const report: UnmergedReport = {
    baseBranch,
    baseTip: summary.baseTip,
    finishedAt: summary.finishedAt,
    oldBranchHours: OLD_BRANCH_HOURS,
    unmerged,
    errors: summary.otherKept.filter((item) => item.outcome === 'kept-error'),
  };
  const markdown = formatUnmergedReport(report);
  const publish = options.publishReport ?? defaultPublishReport;
  await publish(report, markdown);
  return report;
}

function main(): void {
  const baseBranch = process.env.BASE_BRANCH || 'main';
  const cwd = process.cwd();
  const printOnly = process.argv.includes('--print');

  reportFailedBranches({
    cwd,
    baseBranch,
    publishReport: printOnly
      ? (_report, markdown) => {
          console.log(markdown);
        }
      : undefined,
  })
    .then((report) => {
      const markdown = formatUnmergedReport(report);
      const summaryFile = process.env.GITHUB_STEP_SUMMARY;
      if (summaryFile) {
        fs.appendFileSync(summaryFile, `${markdown}\n`, 'utf8');
      }
      for (const line of summariseUnmergedReport(report)) console.log(line);
      if (printOnly) {
        console.log('[report-failed-branches] Print only — no issue comment was posted and no branch was touched.');
      }
      process.exitCode = 0;
    })
    .catch((err: unknown) => {
      console.error(`[report-failed-branches] FATAL: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    });
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
