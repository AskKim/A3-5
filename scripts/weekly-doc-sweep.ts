#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The work `.github/workflows/weekly-doc-sweep.yml` does each Sunday on fresh
 * `main`. It runs the full doc checks — `npm run check:doc-claims`, `npm run
 * verify:agent-doc-links` and `npm run audit:docs -- --check` — over the whole tree instead of
 * Nightly Upkeep's one slice in 28 per night, and writes the findings with their file paths to one
 * rolling GitHub issue labelled `weekly-doc-sweep`. When all three checks pass, it updates the
 * same issue with a short clean result. It never edits a repository file, never pushes to `main`
 * and never opens a pull request.
 *
 * Run it by hand with `npx tsx scripts/weekly-doc-sweep.ts --dry-run` to run every check and print
 * the issue text without changing the issue.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Orchestrator for the Weekly Doc Sweep workflow. No new check is invented: the three existing npm
 * scripts run as they are, and their output is parsed so every finding keeps the file path it
 * names. A check failure is a finding in the issue, never a red scheduled run on `main`; the exit
 * code stays 0 after a normal or failed check run. Only a crash before the top-level catch can
 * fail the step, and the catch still reports the crash to the same rolling issue.
 *
 * Exported parses, `weeklyDocSweep()`, `formatWeeklyDocSweepReport()` and
 * `summariseWeeklyDocSweep()` follow `scripts/cleanup-failed-branches.ts`; tests in
 * `src/domain/__tests__/weeklyDocSweep.test.ts` drive them with simulated check output and never
 * touch GitHub.
 *
 * Rolling issue: label and body marker `weekly-doc-sweep`; an open issue carrying the marker is
 * edited in place, and a new one is opened only when none exists. Every run updates the issue,
 * clean or not, matching the `failed-branch-cleanup` rolling-issue pattern.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type DocCheckId = 'check:doc-claims' | 'verify:agent-doc-links' | 'audit:docs';

export interface DocCheckSpec {
  id: DocCheckId;
  /** The human-facing command, as written in the rule page and the issue. */
  command: string;
  /** Arguments passed to `npm`. */
  args: string[];
}

export const DOC_CHECKS: readonly DocCheckSpec[] = [
  {
    id: 'check:doc-claims',
    command: 'npm run check:doc-claims',
    args: ['run', '--silent', 'check:doc-claims'],
  },
  {
    id: 'verify:agent-doc-links',
    command: 'npm run verify:agent-doc-links',
    args: ['run', '--silent', 'verify:agent-doc-links'],
  },
  {
    id: 'audit:docs',
    command: 'npm run audit:docs -- --check',
    args: ['run', '--silent', 'audit:docs', '--', '--check'],
  },
];

export const ISSUE_MARKER = '<!-- weekly-doc-sweep -->';
export const ISSUE_LABEL = 'weekly-doc-sweep';
export const ISSUE_TITLE = 'Weekly doc sweep';

/** Most findings shown per check in the issue body before a pointer to run the command. */
const MAX_LISTED = 100;

export interface DocCheckSummary {
  id: DocCheckId;
  command: string;
  status: number;
  ok: boolean;
  /** The PASS / OK / FAIL line (or the audit summary line) the tool printed. */
  verdict: string;
  /** One line per finding, starting with the file path it names where the tool gives one. */
  findings: string[];
  toolError: string;
}

export interface WeeklyDocSweepSummary {
  date: string;
  finishedAt: string;
  baseSha: string;
  dryRun: boolean;
  checks: DocCheckSummary[];
  totalFindings: number;
  clean: boolean;
}

export interface WeeklyDocSweepOptions {
  cwd: string;
  baseSha?: string;
  /** Override the clock (milliseconds since epoch) for deterministic tests. */
  now?: number;
  dryRun?: boolean;
  /** Override the check runner (tests pass simulated output). */
  runCheck?: (spec: DocCheckSpec) => { status: number; out: string };
  /** Override the rolling-issue publisher (tests capture the summary). */
  publishReport?: (summary: WeeklyDocSweepSummary) => Promise<void> | void;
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
    maxBuffer: 64 * 1024 * 1024,
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? '',
    stderr: `${res.stderr ?? ''}${res.error ? `${res.error.message}\n` : ''}`,
  };
}

function tailOf(out: string): string {
  const flat = out.replace(/\s+/g, ' ').trim();
  return flat.length > 240 ? `…${flat.slice(-240)}` : flat;
}

function singleLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Parse `npm run check:doc-claims`: `[check:doc-claims] file:line — kind claim "x": why`. */
export function parseCheckDocClaims(status: number, out: string): DocCheckSummary {
  const id: DocCheckId = 'check:doc-claims';
  const command = DOC_CHECKS[0].command;
  const tag = '[check:doc-claims]';
  const findings: string[] = [];
  let verdict = '';
  for (const raw of out.split('\n')) {
    const line = raw.trim();
    if (!line.startsWith(tag)) continue;
    const rest = line.slice(tag.length).trim();
    if (/^(?:PASS|FAIL)\b/.test(rest)) verdict = rest;
    else if (rest !== '') findings.push(singleLine(rest));
  }
  let toolError = '';
  if (verdict === '') {
    toolError = `check:doc-claims printed no verdict: ${tailOf(out) || `exit ${status}`}`;
  } else if (status !== 0 && findings.length === 0) {
    toolError = `check:doc-claims failed without a finding line: ${verdict}`;
  } else if (status !== 0 && verdict.startsWith('PASS')) {
    toolError = `check:doc-claims exited ${status} after printing PASS`;
  }
  const ok = status === 0 && verdict.startsWith('PASS') && findings.length === 0 && toolError === '';
  return { id, command, status, ok, verdict, findings, toolError };
}

/** Parse `npm run verify:agent-doc-links`: FAIL header plus `- file:line -> target — reason`. */
export function parseAgentDocLinks(status: number, out: string): DocCheckSummary {
  const id: DocCheckId = 'verify:agent-doc-links';
  const command = DOC_CHECKS[1].command;
  const tag = '[verify:agent-doc-links]';
  const findings: string[] = [];
  let verdict = '';
  for (const raw of out.split('\n')) {
    const line = raw.trim();
    if (line.startsWith(tag)) {
      const rest = line.slice(tag.length).trim();
      if (/^(?:PASS|FAIL)\b/.test(rest)) verdict = rest;
      continue;
    }
    if (line.startsWith('- ')) findings.push(singleLine(line.slice(2)));
  }
  let toolError = '';
  if (verdict === '') {
    toolError = `verify:agent-doc-links printed no verdict: ${tailOf(out) || `exit ${status}`}`;
  } else if (status !== 0 && findings.length === 0) {
    toolError = `verify:agent-doc-links failed without a link line: ${verdict}`;
  } else if (status !== 0 && verdict.startsWith('PASS')) {
    toolError = `verify:agent-doc-links exited ${status} after printing PASS`;
  }
  const ok = status === 0 && verdict.startsWith('PASS') && findings.length === 0 && toolError === '';
  return { id, command, status, ok, verdict, findings, toolError };
}

/** Parse `npm run audit:docs -- --check`: section headings plus `- finding` lines and summary. */
export function parseAuditDocs(status: number, out: string): DocCheckSummary {
  const id: DocCheckId = 'audit:docs';
  const command = DOC_CHECKS[2].command;
  const tag = '[audit:docs]';
  const findings: string[] = [];
  let verdict = '';
  let declared: number | null = null;
  for (const raw of out.split('\n')) {
    const line = raw.trim();
    if (!line.startsWith(tag)) {
      if (line.startsWith('- ')) findings.push(singleLine(line.slice(2)));
      continue;
    }
    const rest = line.slice(tag.length).trim();
    const summary = /^(\d+) files scanned, (\d+) README\(s\), (\d+) finding\(s\)\.$/.exec(rest);
    if (summary !== null) {
      verdict = rest;
      declared = Number(summary[3]);
    }
  }
  let toolError = '';
  if (verdict === '') {
    toolError = `audit:docs printed no summary line: ${tailOf(out) || `exit ${status}`}`;
  } else if (declared !== null && declared !== findings.length) {
    toolError = `audit:docs reported ${declared} finding(s) but ${findings.length} finding line(s) were read`;
  } else if (status !== 0 && findings.length === 0) {
    toolError = `audit:docs exited ${status} without a finding line: ${verdict}`;
  } else if (status !== 0 && declared === 0) {
    toolError = `audit:docs exited ${status} with a clean summary: ${verdict}`;
  }
  const ok = status === 0 && declared === 0 && findings.length === 0 && toolError === '';
  return { id, command, status, ok, verdict, findings, toolError };
}

/** Dispatch by check id; status is the tool exit code and out is combined stdout and stderr. */
export function parseCheckOutput(
  id: DocCheckId,
  status: number,
  out: string
): DocCheckSummary {
  if (id === 'check:doc-claims') return parseCheckDocClaims(status, out);
  if (id === 'verify:agent-doc-links') return parseAgentDocLinks(status, out);
  return parseAuditDocs(status, out);
}

function findingCount(check: DocCheckSummary): number {
  return check.findings.length + (check.toolError === '' ? 0 : 1);
}

/** Markdown body of the rolling issue, clean or with findings. */
export function formatWeeklyDocSweepReport(summary: WeeklyDocSweepSummary): string {
  const sha = summary.baseSha === '' ? 'unknown' : summary.baseSha;
  const lines: string[] = [
    ISSUE_MARKER,
    `# Weekly doc sweep — ${summary.date}`,
    '',
    `Base: fresh \`main\` at \`${sha}\`. Finished: ${summary.finishedAt}.${
      summary.dryRun ? ' Dry run: the rolling issue was not changed.' : ''
    }`,
    '',
  ];
  if (summary.clean) {
    lines.push(
      'Clean result: all three checks passed — no stale doc claims, no dead links and no doc drift.'
    );
  } else {
    const failedChecks = summary.checks.filter((check) => !check.ok).length;
    lines.push(
      `Findings: ${summary.totalFindings} item(s) across ${failedChecks} checked tool(s), each naming its file path.`
    );
  }
  lines.push(
    '',
    '## Checks',
    '',
    '| Check | Command | Result | Findings |',
    '| --- | --- | --- | ---: |'
  );
  for (const check of summary.checks) {
    lines.push(
      `| \`${check.id}\` | \`${check.command}\` | ${check.ok ? 'PASS' : 'FAIL'} | ${findingCount(check)} |`
    );
  }
  lines.push('', '## Findings', '');
  if (summary.clean) {
    lines.push('_None._', '');
  } else {
    const withFindings = summary.checks.filter(
      (check) => !check.ok || check.findings.length > 0 || check.toolError !== ''
    );
    if (withFindings.length === 0) lines.push('_None._');
    for (const check of withFindings) {
      lines.push(
        `### \`${check.command}\` — ${findingCount(check)} finding(s)`,
        '',
        `Result: ${check.verdict || '(no verdict line)'}`,
        ''
      );
      const shown = check.findings.slice(0, MAX_LISTED);
      for (const finding of shown) lines.push(`- ${finding}`);
      if (check.findings.length > MAX_LISTED) {
        lines.push(
          `- … and ${check.findings.length - MAX_LISTED} more finding(s); run \`${check.command}\` to list them all.`
        );
      }
      if (check.toolError !== '') lines.push(`- Tool error: ${singleLine(check.toolError)}`);
      lines.push('');
    }
  }
  lines.push(
    '## What the job checked',
    '',
    `- Fresh \`main\` at \`${sha}\`.`,
    ...summary.checks.map(
      (check) => `- \`${check.command}\` — ${check.ok ? 'PASS' : 'FAIL'}: ${check.verdict || '(no verdict line)'}`
    ),
    '',
    'This job never edits repository files, never pushes to `main` and never opens a pull request.'
  );
  return `${lines.join('\n')}\n`;
}

/** One line per fact the run log carries. */
export function summariseWeeklyDocSweep(summary: WeeklyDocSweepSummary): string[] {
  const sha = summary.baseSha === '' ? 'unknown' : summary.baseSha.slice(0, 9);
  const lines = [
    `[weekly-doc-sweep] ${
      summary.clean ? 'Clean' : `Done — ${summary.totalFindings} finding(s)`
    } on main \`${sha}\` (${summary.finishedAt})${summary.dryRun ? ' (dry run)' : ''}.`,
  ];
  for (const check of summary.checks) {
    const count = findingCount(check);
    lines.push(
      `[weekly-doc-sweep] ${check.command}: ${check.ok ? 'PASS' : 'FAIL'} — ${count} finding(s)${
        check.toolError === '' ? '' : `; tool error: ${singleLine(check.toolError)}`
      }`
    );
    for (const finding of check.findings) {
      lines.push(`[weekly-doc-sweep] ${check.id}: ${finding}`);
    }
  }
  return lines;
}

function defaultRunCheck(cwd: string): (spec: DocCheckSpec) => { status: number; out: string } {
  return (spec) => {
    const res = runCmd('npm', spec.args, cwd);
    return { status: res.status, out: `${res.stdout}${res.stderr}` };
  };
}

/** Write the report body to the one open rolling issue carrying the marker, or open it. */
function publishRollingIssueBody(body: string): void {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) {
    console.log('[weekly-doc-sweep] No GH_TOKEN and REPO set; the rolling issue was not updated.');
    return;
  }
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'weekly-doc-sweep-'));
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
      const edit = runCmd(
        'gh',
        ['issue', 'edit', existing, '--repo', repo, '--body-file', bodyFile],
        process.cwd(),
        env
      );
      if (edit.status !== 0) {
        throw new Error(`gh issue edit ${existing} failed: ${edit.stderr || edit.stdout}`);
      }
      console.log(`[weekly-doc-sweep] Updated rolling issue #${existing} in ${repo}.`);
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
        'Weekly full doc-claims, dead-link and doc-drift sweep report',
        '--force',
      ],
      process.cwd(),
      env
    );
    const create = runCmd(
      'gh',
      ['issue', 'create', '--repo', repo, '--title', ISSUE_TITLE, '--label', ISSUE_LABEL, '--body-file', bodyFile],
      process.cwd(),
      env
    );
    if (create.status !== 0) {
      throw new Error(`gh issue create failed: ${create.stderr || create.stdout}`);
    }
    console.log(`[weekly-doc-sweep] Opened rolling issue in ${repo}: ${create.stdout.trim()}`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function defaultPublishReport(summary: WeeklyDocSweepSummary): void {
  publishRollingIssueBody(formatWeeklyDocSweepReport(summary));
}

/** Run the three checks, read every finding, and update the rolling issue unless it is a dry run. */
export async function weeklyDocSweep(
  options: WeeklyDocSweepOptions
): Promise<WeeklyDocSweepSummary> {
  const cwd = path.resolve(options.cwd);
  const dryRun = options.dryRun ?? false;
  const nowMs = options.now ?? Date.now();
  const finishedAt = new Date(nowMs).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const date = finishedAt.slice(0, 10);

  let baseSha = options.baseSha;
  if (baseSha === undefined) {
    const head = runCmd('git', ['rev-parse', 'HEAD'], cwd);
    baseSha = head.status === 0 ? head.stdout.trim() : '';
  }

  const runCheck = options.runCheck ?? defaultRunCheck(cwd);
  const checks = DOC_CHECKS.map((spec) => {
    const result = runCheck(spec);
    return parseCheckOutput(spec.id, result.status, result.out);
  });
  const totalFindings = checks.reduce((sum, check) => sum + findingCount(check), 0);
  const clean = checks.every((check) => check.ok);
  const summary: WeeklyDocSweepSummary = {
    date,
    finishedAt,
    baseSha: baseSha ?? '',
    dryRun,
    checks,
    totalFindings,
    clean,
  };

  const publish = options.publishReport ?? (dryRun ? undefined : defaultPublishReport);
  if (publish) await publish(summary);
  return summary;
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run') || (process.env.DRY_RUN ?? 'false') === 'true';
  const summary = await weeklyDocSweep({ cwd: process.cwd(), dryRun });
  for (const line of summariseWeeklyDocSweep(summary)) console.log(line);
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    fs.appendFileSync(summaryFile, `${formatWeeklyDocSweepReport(summary)}\n`, 'utf8');
  }
  if (dryRun) {
    console.log(formatWeeklyDocSweepReport(summary));
    console.log(
      '[weekly-doc-sweep] Dry run complete; nothing was edited and the rolling issue was not changed.'
    );
  }
  process.exitCode = 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    const message = err instanceof Error ? err.stack ?? err.message : String(err);
    console.error(`[weekly-doc-sweep] FATAL: ${message}`);
    if (!process.argv.includes('--dry-run')) {
      try {
        publishRollingIssueBody(
          `${ISSUE_MARKER}\n# Weekly doc sweep — ${new Date().toISOString().slice(0, 10)}\n\n` +
            `Needs a look: the weekly doc sweep job failed before it could finish.\n\n\`\`\`text\n${message.slice(0, 2000)}\n\`\`\`\n`
        );
      } catch (publishError) {
        console.error(
          `[weekly-doc-sweep] Could not report the crash to the rolling issue: ${
            publishError instanceof Error ? publishError.message : String(publishError)
          }`
        );
      }
    }
    process.exitCode = 0;
  });
}
