#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The work `.github/workflows/owner-register-digest.yml` does each day on
 * fresh `main`. It runs `npm run verify:human-register` and `npm run owner:queue`, lists every open
 * row waiting on Kim split into hard and soft with a one-line ask, and flags any row whose
 * evidence path or anchor text no longer matches the tree or whose tracked plan has closed. It
 * writes the digest to one rolling GitHub issue labelled `owner-register-digest`, and a clean run
 * still updates the same issue with a short clean result. It never edits the register or any
 * repository file, never pushes to `main` and never opens a pull request. Closing or rewriting a
 * row is Kim's or Bo's call.
 *
 * Run it by hand with `npx tsx scripts/owner-register-digest.ts --dry-run` to run both checks and
 * print the issue text without changing the issue.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Report-only digest for the owner register (offload candidate 5 in
 * `docs/agent/findings/OFFLOAD_CANDIDATES_2026-12-17.md`). It reuses the existing commands as they
 * are: `verify:human-register` owns the evidence-anchor and tracked-plan drift check, and
 * `owner:queue` owns the open-row list and tier split. This script parses their output, joins each
 * open row to its one-line `action` ask from `HUMAN_REGISTER_ITEMS`, and formats one rolling issue.
 *
 * Rolling issue: label and body marker `owner-register-digest`; an open issue carrying the marker
 * is edited in place, and a new one is opened only when none exists. Every run updates the issue,
 * clean or not, matching the `weekly-doc-sweep` and `doc-index-check` rolling-issue pattern. Exit
 * code stays 0 after a normal run; a fatal crash reports to the same rolling issue and still exits
 * 0 unless the command itself cannot start.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HUMAN_REGISTER_ITEMS } from '../src/domain/humanAttentionRegister';

export type RegisterCheckId = 'verify:human-register' | 'owner:queue';

export interface RegisterCheckSpec {
  id: RegisterCheckId;
  /** The human-facing command, as written in the rule page and the issue. */
  command: string;
  /** Arguments passed to `npm`. */
  args: string[];
}

export const REGISTER_CHECKS: readonly RegisterCheckSpec[] = [
  {
    id: 'verify:human-register',
    command: 'npm run verify:human-register',
    args: ['run', '--silent', 'verify:human-register'],
  },
  {
    id: 'owner:queue',
    command: 'npm run owner:queue',
    args: ['run', '--silent', 'owner:queue'],
  },
];

export const ISSUE_MARKER = '<!-- owner-register-digest -->';
export const ISSUE_LABEL = 'owner-register-digest';
export const ISSUE_TITLE = 'Owner register liveness digest';

/** Longest one-line ask kept in the issue before it is cut with an ellipsis. */
const MAX_ASK_LENGTH = 180;

export type RegisterProblemKind = 'drifted-anchor' | 'closed-plan' | 'other';

export interface RegisterProblem {
  kind: RegisterProblemKind;
  rowId: string;
  message: string;
}

export interface RegisterCheckResult {
  id: RegisterCheckId;
  command: string;
  status: number;
  ok: boolean;
  verdict: string;
  toolError: string;
}

export interface RegisterVerifyResult extends RegisterCheckResult {
  problems: RegisterProblem[];
}

export interface OwnerQueueRow {
  id: string;
  tier: 'hard' | 'soft';
  section: string;
  title: string;
  ask: string;
}

export interface OwnerQueueResult extends RegisterCheckResult {
  rows: OwnerQueueRow[];
  declaredHard: number;
  declaredSoft: number;
}

export interface OwnerRegisterDigestSummary {
  date: string;
  finishedAt: string;
  baseSha: string;
  dryRun: boolean;
  verify: RegisterVerifyResult;
  queue: OwnerQueueResult;
  problems: RegisterProblem[];
  drifted: RegisterProblem[];
  closed: RegisterProblem[];
  other: RegisterProblem[];
  rows: OwnerQueueRow[];
  hardRows: OwnerQueueRow[];
  softRows: OwnerQueueRow[];
  clean: boolean;
}

export interface OwnerRegisterDigestOptions {
  cwd: string;
  baseSha?: string;
  /** Override the clock (milliseconds since epoch) for deterministic tests. */
  now?: number;
  dryRun?: boolean;
  /** Override the check runner (tests pass simulated output). */
  runCheck?: (spec: RegisterCheckSpec) => { status: number; out: string };
  /** Override the one-line ask lookup (tests pass a small map). */
  askFor?: (id: string) => string | undefined;
  /** Override the rolling-issue publisher (tests capture the summary). */
  publishReport?: (summary: OwnerRegisterDigestSummary) => Promise<void> | void;
}

interface ExecResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runCmd(
  cmd: string,
  args: string[],
  cwd: string,
  extraEnv?: Record<string, string>
): ExecResult {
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

/** First sentence of an action, on one line and short enough for a digest row. */
export function oneLineAsk(text: string): string {
  const flat = singleLine(text);
  if (flat === '') return '';
  const sentence = /^(.*?[.!?])(?:\s|$)/.exec(flat)?.[1] ?? flat;
  if (sentence.length <= MAX_ASK_LENGTH) return sentence;
  return `${sentence.slice(0, MAX_ASK_LENGTH - 1).trimEnd()}…`;
}

/** Which kind of register problem a `verify:human-register` line describes. */
export function classifyRegisterProblem(message: string): RegisterProblemKind {
  if (/evidence file is gone|no longer contains/.test(message)) return 'drifted-anchor';
  if (/tracked plan is gone|has no open \[TODO\]\/\[WIP\] step/.test(message)) return 'closed-plan';
  return 'other';
}

/** Read the `  - …` problem lines printed by `verify:human-register`. */
export function parseRegisterProblems(out: string): RegisterProblem[] {
  const problems: RegisterProblem[] = [];
  for (const raw of out.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('[verify:human-register]')) continue;
    if (!line.startsWith('- ')) continue;
    const message = singleLine(line.slice(2));
    if (message === '') continue;
    const idMatch = /^([a-z0-9]+(?:-[a-z0-9]+)*):/.exec(message);
    problems.push({
      kind: classifyRegisterProblem(message),
      rowId: idMatch ? idMatch[1] : '',
      message,
    });
  }
  return problems;
}

/** Parse `npm run verify:human-register`: PASS/FAIL verdict plus every problem line. */
export function parseVerifyHumanRegister(status: number, out: string): RegisterVerifyResult {
  const spec = REGISTER_CHECKS[0];
  const tag = '[verify:human-register]';
  let verdict = '';
  for (const raw of out.split('\n')) {
    const line = raw.trim();
    if (!line.startsWith(tag)) continue;
    const rest = line.slice(tag.length).trim();
    if (/^(?:PASS|FAIL)\b/.test(rest)) verdict = rest;
  }
  const problems = parseRegisterProblems(out);
  let toolError = '';
  if (verdict === '') {
    toolError = `verify:human-register printed no verdict: ${tailOf(out) || `exit ${status}`}`;
  } else if (status !== 0 && problems.length === 0) {
    toolError = `verify:human-register failed without a problem line: ${verdict}`;
  } else if (status !== 0 && verdict.startsWith('PASS')) {
    toolError = `verify:human-register exited ${status} after printing PASS`;
  }
  const ok = status === 0 && verdict.startsWith('PASS') && problems.length === 0 && toolError === '';
  return { id: spec.id, command: spec.command, status, ok, verdict, toolError, problems };
}

/** Parse `npm run owner:queue`: tier headings plus `  id  [section]  title` rows. */
export function parseOwnerQueue(status: number, out: string): OwnerQueueResult {
  const spec = REGISTER_CHECKS[1];
  let verdict = '';
  let declaredHard = 0;
  let declaredSoft = 0;
  let tier: 'hard' | 'soft' = 'hard';
  const rows: OwnerQueueRow[] = [];
  for (const raw of out.split('\n')) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[owner:queue]')) {
      const rest = trimmed.slice('[owner:queue]'.length).trim();
      const summary = /^(\d+) open of \d+ rows — (\d+) hard, (\d+) soft/.exec(rest);
      if (summary !== null) {
        verdict = rest;
        declaredHard = Number(summary[2]);
        declaredSoft = Number(summary[3]);
      }
      continue;
    }
    const header = /^(HARD|SOFT) — (\d+) open$/.exec(trimmed);
    if (header) {
      tier = header[1] === 'HARD' ? 'hard' : 'soft';
      if (tier === 'hard') declaredHard = Number(header[2]);
      else declaredSoft = Number(header[2]);
      continue;
    }
    const row = /^(\S+)\s+\[([^\]]+)\]\s+(.+)$/.exec(trimmed);
    if (row) {
      rows.push({ id: row[1], tier, section: row[2], title: singleLine(row[3]), ask: '' });
    }
  }
  let toolError = '';
  if (verdict === '') {
    toolError = `owner:queue printed no summary line: ${tailOf(out) || `exit ${status}`}`;
  } else if (status !== 0) {
    toolError = `owner:queue exited ${status}: ${verdict}`;
  } else {
    const expected = declaredHard + declaredSoft;
    if (rows.length !== expected) {
      toolError = `owner:queue listed ${rows.length} row(s) but declared ${expected}`;
    }
  }
  const ok = status === 0 && verdict !== '' && toolError === '';
  return {
    id: spec.id,
    command: spec.command,
    status,
    ok,
    verdict,
    toolError,
    rows,
    declaredHard,
    declaredSoft,
  };
}

const SIGNAL_ASKS = new Map<string, string>(
  HUMAN_REGISTER_ITEMS.map((item) => [item.id, item.action])
);

function defaultAskFor(id: string): string | undefined {
  return SIGNAL_ASKS.get(id);
}

/** Markdown body of the rolling issue, clean or with flagged rows. */
export function formatOwnerRegisterDigest(summary: OwnerRegisterDigestSummary): string {
  const sha = summary.baseSha === '' ? 'unknown' : summary.baseSha;
  const flagged = summary.drifted.length + summary.closed.length;
  const extra =
    summary.other.length +
    (summary.verify.toolError === '' ? 0 : 1) +
    (summary.queue.toolError === '' ? 0 : 1);
  const lines: string[] = [
    ISSUE_MARKER,
    `# Owner register liveness digest — ${summary.date}`,
    '',
    `Base: fresh \`main\` at \`${sha}\`. Finished: ${summary.finishedAt}.${
      summary.dryRun ? ' Dry run: the rolling issue was not changed.' : ''
    }`,
    '',
  ];
  if (summary.clean) {
    lines.push(
      'Clean result: both checks passed — every open row\'s evidence anchor still matches the tree and every tracked plan still has open work.'
    );
  } else if (flagged > 0 && extra === 0) {
    lines.push(
      `Needs a look: ${flagged} flagged row(s) — ${summary.drifted.length} moved evidence anchor(s), ${summary.closed.length} closed tracked plan(s).`
    );
  } else {
    lines.push(
      `Needs a look: ${flagged + extra} item(s) — ${summary.drifted.length} moved evidence anchor(s), ${summary.closed.length} closed tracked plan(s), ${extra} other problem(s).`
    );
  }
  lines.push(
    '',
    'This job only reports. It never edits the register or any repository file, never pushes to `main` and never opens a pull request. Closing or rewriting a row is Kim\'s or Bo\'s call.',
    '',
    '## Flagged rows',
    ''
  );
  if (
    summary.problems.length === 0 &&
    summary.verify.toolError === '' &&
    summary.queue.toolError === ''
  ) {
    lines.push('_None._', '');
  } else {
    if (summary.drifted.length > 0) {
      lines.push(`### Evidence anchors that moved (${summary.drifted.length})`, '');
      for (const problem of summary.drifted) lines.push(`- ${problem.message}`);
      lines.push('');
    }
    if (summary.closed.length > 0) {
      lines.push(`### Tracked plans that closed (${summary.closed.length})`, '');
      for (const problem of summary.closed) lines.push(`- ${problem.message}`);
      lines.push('');
    }
    if (summary.other.length > 0 || summary.verify.toolError !== '' || summary.queue.toolError !== '') {
      lines.push(
        `### Other register problems (${
          summary.other.length +
          (summary.verify.toolError === '' ? 0 : 1) +
          (summary.queue.toolError === '' ? 0 : 1)
        })`,
        ''
      );
      for (const problem of summary.other) lines.push(`- ${problem.message}`);
      if (summary.verify.toolError !== '') {
        lines.push(`- Tool error: ${singleLine(summary.verify.toolError)}`);
      }
      if (summary.queue.toolError !== '') {
        lines.push(`- Tool error: ${singleLine(summary.queue.toolError)}`);
      }
      lines.push('');
    }
  }

  lines.push(
    `## Open rows waiting on Kim (${summary.rows.length})`,
    '',
    `Counts from \`npm run owner:queue\`: ${summary.hardRows.length} hard, ${summary.softRows.length} soft.`,
    ''
  );
  if (summary.rows.length === 0) {
    lines.push('_No open rows were read from `npm run owner:queue`._', '');
  }
  for (const group of [
    { label: 'Hard', rows: summary.hardRows },
    { label: 'Soft', rows: summary.softRows },
  ] as const) {
    if (group.rows.length === 0) continue;
    lines.push(`### ${group.label} (${group.rows.length})`, '');
    for (const row of group.rows) lines.push(`- \`${row.id}\`: ${row.ask}`);
    lines.push('');
  }

  lines.push(
    '## Checks',
    '',
    '| Check | Command | Result |',
    '| --- | --- | --- |'
  );
  for (const check of [summary.verify, summary.queue]) {
    lines.push(`| \`${check.id}\` | \`${check.command}\` | ${check.ok ? 'PASS' : 'FAIL'} |`);
  }
  lines.push(
    '',
    '## What the job checked',
    '',
    `- Fresh \`main\` at \`${sha}\`.`,
    `- \`${summary.verify.command}\` — ${describeCheck(summary.verify)}`,
    `- \`${summary.queue.command}\` — ${describeCheck(summary.queue)}`,
    '',
    'This job never edits the register or any repository file, never pushes to `main` and never opens a pull request.'
  );
  return `${lines.join('\n')}\n`;
}

/** The check's own PASS/FAIL verdict, without repeating the word PASS or FAIL. */
function describeCheck(check: RegisterCheckResult): string {
  const verdict = check.verdict || '(no verdict line)';
  if (/^(?:PASS|FAIL)\b/.test(verdict)) return verdict;
  return `${check.ok ? 'PASS' : 'FAIL'} — ${verdict}`;
}

/** One line per fact the run log carries. */
export function summariseOwnerRegisterDigest(summary: OwnerRegisterDigestSummary): string[] {
  const sha = summary.baseSha === '' ? 'unknown' : summary.baseSha.slice(0, 9);
  const flagged = summary.drifted.length + summary.closed.length;
  const lines = [
    `[owner-register-digest] ${
      summary.clean ? 'Clean' : `Done — ${flagged} flagged row(s), ${summary.other.length} other problem(s)`
    } on main \`${sha}\` (${summary.finishedAt})${summary.dryRun ? ' (dry run)' : ''}.`,
    `[owner-register-digest] verify:human-register: ${describeCheck(summary.verify)}${
      summary.verify.toolError === '' ? '' : `; tool error: ${singleLine(summary.verify.toolError)}`
    }`,
    `[owner-register-digest] owner:queue: ${describeCheck(summary.queue)}; ${
      summary.hardRows.length
    } hard, ${summary.softRows.length} soft row(s)${
      summary.queue.toolError === '' ? '' : `; tool error: ${singleLine(summary.queue.toolError)}`
    }`,
  ];
  for (const problem of summary.problems) {
    lines.push(`[owner-register-digest] ${problem.kind}: ${problem.message}`);
  }
  if (summary.verify.toolError !== '') {
    lines.push(`[owner-register-digest] verify tool error: ${singleLine(summary.verify.toolError)}`);
  }
  if (summary.queue.toolError !== '') {
    lines.push(`[owner-register-digest] queue tool error: ${singleLine(summary.queue.toolError)}`);
  }
  return lines;
}

function defaultRunCheck(cwd: string): (spec: RegisterCheckSpec) => { status: number; out: string } {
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
    console.log('[owner-register-digest] No GH_TOKEN and REPO set; the rolling issue was not updated.');
    return;
  }
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'owner-register-digest-'));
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
      console.log(`[owner-register-digest] Updated rolling issue #${existing} in ${repo}.`);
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
        'Daily owner register liveness digest report',
        '--force',
      ],
      process.cwd(),
      env
    );
    const create = runCmd(
      'gh',
      [
        'issue',
        'create',
        '--repo',
        repo,
        '--title',
        ISSUE_TITLE,
        '--label',
        ISSUE_LABEL,
        '--body-file',
        bodyFile,
      ],
      process.cwd(),
      env
    );
    if (create.status !== 0) {
      throw new Error(`gh issue create failed: ${create.stderr || create.stdout}`);
    }
    console.log(`[owner-register-digest] Opened rolling issue in ${repo}: ${create.stdout.trim()}`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function defaultPublishReport(summary: OwnerRegisterDigestSummary): void {
  publishRollingIssueBody(formatOwnerRegisterDigest(summary));
}

/** Run both register checks, read the open rows and drift, and update the rolling issue. */
export async function ownerRegisterDigest(
  options: OwnerRegisterDigestOptions
): Promise<OwnerRegisterDigestSummary> {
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
  const verifyResult = runCheck(REGISTER_CHECKS[0]);
  const queueResult = runCheck(REGISTER_CHECKS[1]);
  const verify = parseVerifyHumanRegister(verifyResult.status, verifyResult.out);
  const queue = parseOwnerQueue(queueResult.status, queueResult.out);

  const askFor = options.askFor ?? defaultAskFor;
  const rows = queue.rows.map((row) => ({
    ...row,
    ask: oneLineAsk(askFor(row.id) ?? row.title),
  }));
  const hardRows = rows.filter((row) => row.tier === 'hard');
  const softRows = rows.filter((row) => row.tier === 'soft');
  const problems = verify.problems;
  const drifted = problems.filter((problem) => problem.kind === 'drifted-anchor');
  const closed = problems.filter((problem) => problem.kind === 'closed-plan');
  const other = problems.filter((problem) => problem.kind === 'other');
  const clean =
    verify.ok && queue.ok && problems.length === 0;

  const summary: OwnerRegisterDigestSummary = {
    date,
    finishedAt,
    baseSha: baseSha ?? '',
    dryRun,
    verify,
    queue,
    problems,
    drifted,
    closed,
    other,
    rows,
    hardRows,
    softRows,
    clean,
  };

  const publish = options.publishReport ?? (dryRun ? undefined : defaultPublishReport);
  if (publish) await publish(summary);
  return summary;
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run') || (process.env.DRY_RUN ?? 'false') === 'true';
  const summary = await ownerRegisterDigest({ cwd: process.cwd(), dryRun });
  for (const line of summariseOwnerRegisterDigest(summary)) console.log(line);
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    fs.appendFileSync(summaryFile, `${formatOwnerRegisterDigest(summary)}\n`, 'utf8');
  }
  if (dryRun) {
    console.log(formatOwnerRegisterDigest(summary));
    console.log(
      '[owner-register-digest] Dry run complete; nothing was edited and the rolling issue was not changed.'
    );
  }
  process.exitCode = 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    const message = err instanceof Error ? err.stack ?? err.message : String(err);
    console.error(`[owner-register-digest] FATAL: ${message}`);
    if (!process.argv.includes('--dry-run')) {
      try {
        publishRollingIssueBody(
          `${ISSUE_MARKER}\n# Owner register liveness digest — ${new Date().toISOString().slice(0, 10)}\n\n` +
            `Needs a look: the owner register digest job failed before it could finish.\n\n\`\`\`text\n${message.slice(0, 2000)}\n\`\`\`\n`
        );
      } catch (publishError) {
        console.error(
          `[owner-register-digest] Could not report the crash to the rolling issue: ${
            publishError instanceof Error ? publishError.message : String(publishError)
          }`
        );
      }
    }
    process.exitCode = 0;
  });
}
