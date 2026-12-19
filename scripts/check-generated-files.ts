#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The work `.github/workflows/generated-files-check.yml` does every day on
 * fresh `main`. It runs the check modes for the generated files and catalogs — `verify:wire-index`,
 * `verify:ask-index`, `verify:knowledge-base`, `verify:modules`, `verify:inventory`,
 * `verify:remaining-work`, `verify:agent-config`, `verify:changelog-modules` and the drift tests for
 * `adminWorkflowsCatalog.test.ts` and `adminPlanRunSummary.test.ts`. When a check fails, it updates
 * one rolling GitHub issue labelled `generated-files-check` and lists each stale file, the command
 * that fixes it and the tree SHA. When everything is clean, the same issue gets a short clean
 * result. It never edits a repository file, never pushes to `main` and never opens a pull request.
 *
 * Run it by hand with `npx tsx scripts/check-generated-files.ts --dry-run` to run every check and
 * print the issue text without changing the issue.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Monitor-only path (Option 2) of `docs/agent/state/recurring-job-offload-design-2026-12-19.md`.
 * No new check is invented: each entry runs an existing npm script or vitest file. None of them
 * needs a build. A check failure is a finding in the issue, never a red scheduled run on `main`;
 * the exit code stays 0 after a normal or failed check run. Only a crash before the top-level catch
 * can fail the step, and the catch still reports the crash to the same rolling issue.
 *
 * Rolling issue: label and body marker `generated-files-check`; an open issue carrying the marker
 * is edited in place, and a new one is opened only when none exists. Every run updates the issue,
 * clean or not.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface GeneratedCheckSpec {
  id: string;
  /** The human-facing check command, as written in the state page and the issue. */
  command: string;
  /** Command and arguments run through spawnSync. */
  bin: string;
  args: string[];
  /** The generated file(s) this check guards. */
  files: string[];
  /** The one command that fixes a stale file of this check. */
  fix: string;
}

export const GENERATED_CHECKS: readonly GeneratedCheckSpec[] = [
  {
    id: 'verify:wire-index',
    command: 'npm run verify:wire-index',
    bin: 'npm',
    args: ['run', '--silent', 'verify:wire-index'],
    files: ['docs/agent/team/wire/INDEX.md'],
    fix: 'npm run wire:index',
  },
  {
    id: 'verify:ask-index',
    command: 'npm run verify:ask-index',
    bin: 'npm',
    args: ['run', '--silent', 'verify:ask-index'],
    files: ['docs/agent/team/ask/INDEX.md'],
    fix: 'npm run ask:index',
  },
  {
    id: 'verify:knowledge-base',
    command: 'npm run verify:knowledge-base',
    bin: 'npm',
    args: ['run', '--silent', 'verify:knowledge-base'],
    files: ['KNOWLEDGE_BASE.md'],
    fix: 'npm run knowledge:write',
  },
  {
    id: 'verify:modules',
    command: 'npm run verify:modules',
    bin: 'npm',
    args: ['run', '--silent', 'verify:modules'],
    files: ['MODULES.md'],
    fix: 'npm run list:modules -- --write',
  },
  {
    id: 'verify:inventory',
    command: 'npm run verify:inventory',
    bin: 'npm',
    args: ['run', '--silent', 'verify:inventory'],
    files: ['EXTRACTION_INVENTORY.md'],
    fix: 'npm run verify:inventory -- --write',
  },
  {
    id: 'verify:remaining-work',
    command: 'npm run verify:remaining-work',
    bin: 'npm',
    args: ['run', '--silent', 'verify:remaining-work'],
    files: ['docs/agent/state/REMAINING_WORK.md'],
    fix: 'npm run plans:index -- --write',
  },
  {
    id: 'verify:agent-config',
    command: 'npm run verify:agent-config',
    bin: 'npm',
    args: ['run', '--silent', 'verify:agent-config'],
    files: [
      'GEMINI.md',
      'FREEBUFF.md',
      'CLAUDE.md',
      '.github/copilot-instructions.md',
      '.cursor/rules/project.mdc',
      '.windsurfrules',
      '.clinerules',
      '.roorules',
      '.roo/rules/project.md',
      'docs/agent/rules/AGENT_READING_MAP.md',
      'docs/agent/rules/PLATFORM_RULES_FINDINGS.md',
    ],
    fix: 'npm run regen:agent-config',
  },
  {
    id: 'verify:changelog-modules',
    command: 'npm run verify:changelog-modules',
    bin: 'npm',
    args: ['run', '--silent', 'verify:changelog-modules'],
    files: ['CHANGELOG.md', 'fastlane/metadata/android/en-US/changelogs/'],
    fix: 'npm run changelog:modules',
  },
  {
    id: 'adminWorkflowsCatalog.test.ts',
    command: 'npx vitest run src/app/__tests__/adminWorkflowsCatalog.test.ts',
    bin: 'npx',
    args: ['vitest', 'run', 'src/app/__tests__/adminWorkflowsCatalog.test.ts'],
    files: ['src/app/adminWorkflows.ts'],
    fix: 'npm run workflows:write',
  },
  {
    id: 'adminPlanRunSummary.test.ts',
    command: 'npx vitest run src/app/__tests__/adminPlanRunSummary.test.ts',
    bin: 'npx',
    args: ['vitest', 'run', 'src/app/__tests__/adminPlanRunSummary.test.ts'],
    files: ['src/app/adminPlanRunSummary.ts'],
    fix: 'npm run plan-run-summary -- --write',
  },
];

export const ISSUE_MARKER = '<!-- generated-files-check -->';
export const ISSUE_LABEL = 'generated-files-check';
export const ISSUE_TITLE = 'Generated files check';

/** Most finding lines shown per check in the issue body before a pointer to run the command. */
const MAX_LISTED = 20;

export interface GeneratedCheckSummary {
  id: string;
  command: string;
  status: number;
  ok: boolean;
  files: string[];
  fix: string;
  /** Failure lines printed by the tool, flattened to one line each. */
  findings: string[];
}

export interface GeneratedFilesCheckSummary {
  date: string;
  finishedAt: string;
  baseSha: string;
  dryRun: boolean;
  checks: GeneratedCheckSummary[];
  stale: { file: string; fix: string; check: string }[];
  clean: boolean;
}

export interface GeneratedFilesCheckOptions {
  cwd: string;
  baseSha?: string;
  /** Override the clock (milliseconds since epoch) for deterministic tests. */
  now?: number;
  dryRun?: boolean;
  /** Override the check runner (tests pass simulated output). */
  runCheck?: (spec: GeneratedCheckSpec) => { status: number; out: string };
  /** Override the rolling-issue publisher (tests capture the summary). */
  publishReport?: (summary: GeneratedFilesCheckSummary) => Promise<void> | void;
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

function singleLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Parse a check run into a summary: exit 0 is a pass, anything else carries its failure lines. */
export function parseGeneratedCheck(
  spec: GeneratedCheckSpec,
  status: number,
  out: string
): GeneratedCheckSummary {
  const ok = status === 0;
  const findings = ok
    ? []
    : out
        .split('\n')
        .map(singleLine)
        .filter((line) => line !== '')
        .slice(0, MAX_LISTED);
  if (!ok && findings.length === 0) {
    findings.push(`check exited ${status} with no output`);
  }
  return {
    id: spec.id,
    command: spec.command,
    status,
    ok,
    files: [...spec.files],
    fix: spec.fix,
    findings,
  };
}

/** Markdown body of the rolling issue, clean or with stale files. */
export function formatGeneratedFilesCheckReport(summary: GeneratedFilesCheckSummary): string {
  const sha = summary.baseSha === '' ? 'unknown' : summary.baseSha;
  const lines: string[] = [
    ISSUE_MARKER,
    `# Generated files check — ${summary.date}`,
    '',
    `Tree: fresh \`main\` at \`${sha}\`. Finished: ${summary.finishedAt}.${
      summary.dryRun ? ' Dry run: the rolling issue was not changed.' : ''
    }`,
    '',
  ];
  if (summary.clean) {
    lines.push(
      `Clean result: all ${summary.checks.length} checks passed — every generated file matches its generator.`
    );
  } else {
    lines.push(
      `Stale: ${summary.stale.length} generated file(s) are stale on \`${sha}\`. Run the fix command on a branch and land it through the Merge Train.`
    );
    lines.push('', '## Stale files', '', '| Stale file | Check | Fix command |', '| --- | --- | --- |');
    for (const item of summary.stale) {
      lines.push(`| \`${item.file}\` | \`${item.check}\` | \`${item.fix}\` |`);
    }
  }
  lines.push('', '## Checks', '', '| Check | Command | Result |', '| --- | --- | --- |');
  for (const check of summary.checks) {
    lines.push(`| \`${check.id}\` | \`${check.command}\` | ${check.ok ? 'PASS' : 'FAIL'} |`);
  }
  lines.push('', '## Details', '');
  if (summary.clean) {
    lines.push('_None._', '');
  } else {
    const failed = summary.checks.filter((check) => !check.ok);
    for (const check of failed) {
      lines.push(
        `### \`${check.command}\` — FAIL`,
        '',
        `Stale file(s): ${check.files.map((file) => `\`${file}\``).join(', ')}. Fix: \`${check.fix}\`.`,
        ''
      );
      for (const finding of check.findings) lines.push(`- ${finding}`);
      lines.push('');
    }
  }
  lines.push(
    '## What the job checked',
    '',
    `- Fresh \`main\` at \`${sha}\`.`,
    ...summary.checks.map((check) => `- \`${check.command}\` — ${check.ok ? 'PASS' : 'FAIL'}`),
    '',
    'This job never edits repository files, never pushes to `main` and never opens a pull request. See `docs/agent/state/recurring-job-offload-monitor-2026-12-19.md`.'
  );
  return `${lines.join('\n')}\n`;
}

/** One line per fact the run log carries. */
export function summariseGeneratedFilesCheck(summary: GeneratedFilesCheckSummary): string[] {
  const sha = summary.baseSha === '' ? 'unknown' : summary.baseSha.slice(0, 9);
  const lines = [
    `[generated-files-check] ${
      summary.clean ? 'Clean' : `Done — ${summary.stale.length} stale file(s)`
    } on main \`${sha}\` (${summary.finishedAt})${summary.dryRun ? ' (dry run)' : ''}.`,
  ];
  for (const item of summary.stale) {
    lines.push(`[generated-files-check] STALE ${item.file} — fix: ${item.fix} (${item.check})`);
  }
  for (const check of summary.checks) {
    lines.push(`[generated-files-check] ${check.command}: ${check.ok ? 'PASS' : 'FAIL'}`);
  }
  return lines;
}

function defaultRunCheck(cwd: string): (spec: GeneratedCheckSpec) => { status: number; out: string } {
  return (spec) => {
    const res = runCmd(spec.bin, spec.args, cwd);
    return { status: res.status, out: `${res.stdout}${res.stderr}` };
  };
}

/** Write the report body to the one open rolling issue carrying the marker, or open it. */
function publishRollingIssueBody(body: string): void {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) {
    console.log('[generated-files-check] No GH_TOKEN and REPO set; the rolling issue was not updated.');
    return;
  }
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'generated-files-check-'));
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
      console.log(`[generated-files-check] Updated rolling issue #${existing} in ${repo}.`);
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
        'Daily report of stale generated files and catalogs, with the fix command and tree SHA',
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
    console.log(`[generated-files-check] Opened rolling issue in ${repo}: ${create.stdout.trim()}`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function defaultPublishReport(summary: GeneratedFilesCheckSummary): void {
  publishRollingIssueBody(formatGeneratedFilesCheckReport(summary));
}

/** Run every generated-file check and update the rolling issue unless it is a dry run. */
export async function generatedFilesCheck(
  options: GeneratedFilesCheckOptions
): Promise<GeneratedFilesCheckSummary> {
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
  const checks = GENERATED_CHECKS.map((spec) => {
    const result = runCheck(spec);
    return parseGeneratedCheck(spec, result.status, result.out);
  });
  const stale = checks
    .filter((check) => !check.ok)
    .flatMap((check) =>
      check.files.map((file) => ({ file, fix: check.fix, check: check.id }))
    );
  const clean = checks.every((check) => check.ok);
  const summary: GeneratedFilesCheckSummary = {
    date,
    finishedAt,
    baseSha: baseSha ?? '',
    dryRun,
    checks,
    stale,
    clean,
  };

  const publish = options.publishReport ?? (dryRun ? undefined : defaultPublishReport);
  if (publish) await publish(summary);
  return summary;
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run') || (process.env.DRY_RUN ?? 'false') === 'true';
  const summary = await generatedFilesCheck({ cwd: process.cwd(), dryRun });
  for (const line of summariseGeneratedFilesCheck(summary)) console.log(line);
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    fs.appendFileSync(summaryFile, `${formatGeneratedFilesCheckReport(summary)}\n`, 'utf8');
  }
  if (dryRun) {
    console.log(formatGeneratedFilesCheckReport(summary));
    console.log(
      '[generated-files-check] Dry run complete; nothing was edited and the rolling issue was not changed.'
    );
  }
  process.exitCode = 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    const message = err instanceof Error ? err.stack ?? err.message : String(err);
    console.error(`[generated-files-check] FATAL: ${message}`);
    if (!process.argv.includes('--dry-run')) {
      try {
        publishRollingIssueBody(
          `${ISSUE_MARKER}\n# Generated files check — ${new Date().toISOString().slice(0, 10)}\n\n` +
            `Needs a look: the generated files check job failed before it could finish.\n\n\`\`\`text\n${message.slice(0, 2000)}\n\`\`\`\n`
        );
      } catch (publishError) {
        console.error(
          `[generated-files-check] Could not report the crash to the rolling issue: ${
            publishError instanceof Error ? publishError.message : String(publishError)
          }`
        );
      }
    }
    process.exitCode = 0;
  });
}
