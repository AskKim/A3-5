#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that every page under `docs/agent/state/` and `docs/agent/findings/`
 * has its row in the `docs/agent/README.md` tables and its entry in `docs/README.md`, that neither
 * README has a stale row pointing at a page that is gone, and that every page named by a rule in
 * `docs/agent/rules/` exists. It runs from `.github/workflows/doc-index-check.yml` on a daily
 * schedule and by manual dispatch. It never edits a repository file: it updates ONE rolling GitHub
 * issue (or opens it on the first run) with every missing or stale row and every missing page, and
 * it still updates that issue on a clean run. Run it locally with `npm run check:doc-index -- --dry-run`
 * to print the issue text without touching GitHub. `--gate` (npm script `verify:agent-index`, in
 * `scripts/gates.json`) exits 1 on any finding instead of writing an issue, so a missing row fails a
 * landing.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only index checker for the state and findings pages of `docs/agent/` (offload candidate 4 in
 * `docs/agent/findings/OFFLOAD_CANDIDATES_2026-12-17.md`).
 *
 * What it reuses and what it adds:
 *   - `npm run audit:docs` owns the general "every `docs/**` page is listed in `docs/README.md`"
 *     check. This script runs it, keeps its `index gaps` lines for `docs/agent/state/` and
 *     `docs/agent/findings/`, and reports a page missing from `docs/README.md` from that output
 *     instead of re-implementing the check.
 *   - Nothing else checks that `docs/agent/README.md`'s `state/` and `findings/` tables name every
 *     page in those folders, or that a table row points at a page that no longer exists. Those two
 *     checks live here (`checkAgentReadmeRows`, `checkDocsReadmeStaleRows`).
 *   - `verify:agent-index` runs this script with `--gate` from `scripts/gates.json`: it prints the
 *     findings and exits 1 when there are any, so a new state or findings page with no README row
 *     fails the landing. The scheduled workflow calls the script without `--gate` and stays
 *     report-only (exit 0, rolling issue updated).
 *   - `verify:agent-doc-links` gates dead Markdown links in CI; this job still lists a rule-named
 *     page that is missing so the rolling issue names the rule, its line and the path. It reads
 *     Markdown links and explicit `docs/...md` paths in `docs/agent/rules/*.md`, skipping fenced
 *     blocks, wildcard/placeholder paths and external URLs (`checkRuleNamedPages`).
 *
 * Reporting follows `scripts/cleanup-failed-branches.ts`: ONE rolling issue labelled
 * `doc-index-check`, marked `<!-- doc-index-check -->`, edited in place when open and opened only
 * when none exists. Clean runs update the same issue with a clean report. `--dry-run` prints the
 * issue body and changes nothing. Exit code is 0 after a normal run (findings are report content,
 * never a red scheduled run); a fatal error exits 1.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNpmCommand, type ProcessCommand } from './lib/processCommand';

export const ISSUE_MARKER = '<!-- doc-index-check -->';
export const ISSUE_LABEL = 'doc-index-check';
export const ISSUE_TITLE = 'Doc index check';

export type FindingKind =
  | 'missing-agent-row'
  | 'missing-docs-row'
  | 'stale-row'
  | 'missing-rule-page'
  | 'tool-error';

export interface DocIndexFinding {
  kind: FindingKind;
  path: string;
  message: string;
}

export interface DocIndexReport {
  checkedAt: string;
  baseTip: string;
  statePages: string[];
  findingsPages: string[];
  ruleFiles: number;
  findings: DocIndexFinding[];
}

export interface RunCheckOptions {
  root: string;
  checkedAt?: string;
  baseTip?: string;
  /** Combined stdout+stderr of `npm run audit:docs`; omit to skip the docs/README audit leg. */
  auditOutput?: string;
  auditStatus?: number;
}

interface StaleRow {
  file: string;
  line: number;
  raw: string;
  resolved: string;
}

interface AgentReadmeCheck {
  missing: { folder: 'state' | 'findings'; page: string }[];
  stale: StaleRow[];
}

interface RulePageCheck {
  ruleFiles: number;
  findings: DocIndexFinding[];
}

const AGENT_README = 'docs/agent/README.md';
const DOCS_README = 'docs/README.md';
const FOLDER_KINDS = ['state', 'findings'] as const;

/** Markdown pages directly inside one repo-relative folder, sorted, as repo-relative posix paths. */
function listPages(root: string, folder: string): string[] {
  const absolute = path.join(root, folder);
  if (!fs.existsSync(absolute)) return [];
  return fs
    .readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => `${folder}/${entry.name}`)
    .sort((left, right) => left.localeCompare(right));
}

/** Markdown link destinations on one line, with inline code spans removed so examples are skipped. */
function linkDestinations(line: string): string[] {
  const withoutCode = line.replace(/`[^`]*`/g, '');
  const targets: string[] = [];
  for (const match of withoutCode.matchAll(/\[[^\]]*\]\(([^)\n]*)\)/g)) {
    targets.push(match[1]);
  }
  return targets;
}

/** The path part of a link destination, resolved against the linking file's folder; null if not a repo path. */
function resolveLink(fromFile: string, raw: string): { raw: string; resolved: string } | null {
  const trimmed = raw.trim();
  const angled = /^<([^>]*)>/.exec(trimmed);
  const destination = (angled !== null ? angled[1] : (trimmed.split(/\s+/)[0] ?? '')).trim();
  if (
    destination === '' ||
    /^[a-z][a-z0-9+.-]*:/i.test(destination) ||
    destination.startsWith('//') ||
    destination.startsWith('#') ||
    destination.startsWith('/')
  ) {
    return null;
  }
  const withoutHash = destination.split('#')[0].split('?')[0];
  if (withoutHash === '') return null;
  let decoded = withoutHash;
  try {
    decoded = decodeURIComponent(withoutHash);
  } catch {
    // A malformed %-escape stays as written so the lookup reports the raw path.
  }
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), decoded));
  if (resolved.startsWith('..')) return null;
  return { raw: destination, resolved };
}

/**
 * `docs/agent/README.md`: every state page must have a row in the `### state/` table and every
 * findings page a row in the `### findings/` table. Rows in either table that link a page which
 * does not exist are stale. Blank lines inside a table are tolerated; any table row in the section
 * counts.
 */
export function checkAgentReadmeRows(
  root: string,
  pages: { state: string[]; findings: string[] }
): AgentReadmeCheck {
  const missing: { folder: 'state' | 'findings'; page: string }[] = [];
  const stale: StaleRow[] = [];
  const file = path.join(root, AGENT_README);
  const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split(/\r?\n/) : [];

  for (const folder of FOLDER_KINDS) {
    const heading = new RegExp(`^###\\s+${folder}\\/`);
    const start = lines.findIndex((line) => heading.test(line));
    const prefix = `docs/agent/${folder}/`;
    const linked = new Set<string>();
    if (start !== -1) {
      let end = lines.findIndex((line, index) => index > start && /^###\s/.test(line));
      if (end === -1) end = lines.length;
      for (let index = start + 1; index < end; index += 1) {
        if (!lines[index].trim().startsWith('|')) continue;
        for (const raw of linkDestinations(lines[index])) {
          const link = resolveLink(AGENT_README, raw);
          if (link === null || !link.resolved.endsWith('.md') || !link.resolved.startsWith(prefix)) {
            continue;
          }
          const exists = fs.existsSync(path.join(root, link.resolved));
          if (exists) linked.add(link.resolved);
          else stale.push({ file: AGENT_README, line: index + 1, raw: link.raw, resolved: link.resolved });
        }
      }
    }
    for (const page of pages[folder]) {
      if (!linked.has(page)) missing.push({ folder, page });
    }
  }
  return { missing, stale };
}

/**
 * `docs/README.md`: stale index rows. The missing-entry half stays with `audit:docs`; this leg only
 * names an entry line (table row or bullet) that links a state or findings page which does not
 * exist, so the rolling issue can point at the README line and the dead path.
 */
export function checkDocsReadmeStaleRows(root: string): StaleRow[] {
  const stale: StaleRow[] = [];
  const file = path.join(root, DOCS_README);
  if (!fs.existsSync(file)) return stale;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const isEntry = line.trim().startsWith('|') || /^\s*[-*]\s/.test(line);
    if (!isEntry) continue;
    for (const raw of linkDestinations(line)) {
      const link = resolveLink(DOCS_README, raw);
      if (
        link === null ||
        !link.resolved.endsWith('.md') ||
        !(link.resolved.startsWith('docs/agent/state/') || link.resolved.startsWith('docs/agent/findings/'))
      ) {
        continue;
      }
      if (!fs.existsSync(path.join(root, link.resolved))) {
        stale.push({ file: DOCS_README, line: index + 1, raw: link.raw, resolved: link.resolved });
      }
    }
  }
  return stale;
}

/** The `docs/README.md` index gaps for state/findings pages printed by `npm run audit:docs`. */
export function parseAuditDocsGaps(output: string): {
  gaps: string[];
  hasSummary: boolean;
} {
  const gaps: string[] = [];
  let hasSummary = false;
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (/^\[audit:docs\]\s+\d+ files scanned,.*\d+ finding\(s\)\.$/.test(line)) hasSummary = true;
    const gap = /^-\s+(docs\/agent\/(?:state|findings)\/[^\s]+\.md)\s+missing from docs\/README\.md$/.exec(line);
    if (gap !== null) gaps.push(gap[1]);
  }
  return { gaps: [...new Set(gaps)].sort((left, right) => left.localeCompare(right)), hasSummary };
}

/**
 * Rule-named pages: every explicit `docs/...md` path and every relative Markdown link to a
 * `docs/...md` page in `docs/agent/rules/*.md` must resolve to a file in the tree. Fenced examples,
 * external URLs, wildcards and `<placeholder>` paths are skipped; matches are de-duplicated per
 * rule file, line and target.
 */
export function checkRuleNamedPages(root: string): RulePageCheck {
  const ruleFiles = listPages(root, 'docs/agent/rules');
  const findings: DocIndexFinding[] = [];
  const seen = new Set<string>();
  const docsPathToken = /(^|[^A-Za-z0-9_/:.-])(docs\/[A-Za-z0-9_./-]+\.md)(?![A-Za-z0-9_/-])/g;

  const record = (ruleFile: string, line: number, target: string): void => {
    if (target.includes('...') || target.includes('//')) return;
    const key = `${ruleFile}:${line}:${target}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (fs.existsSync(path.join(root, target))) return;
    findings.push({
      kind: 'missing-rule-page',
      path: target,
      message: `Missing page \`${target}\` named by \`${ruleFile}:${line}\`; that page does not exist.`,
    });
  };

  for (const ruleFile of ruleFiles) {
    const lines = fs.readFileSync(path.join(root, ruleFile), 'utf8').split(/\r?\n/);
    let fenced = false;
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (/^\s*(```|~~~)/.test(line)) {
        fenced = !fenced;
        continue;
      }
      if (fenced) continue;

      for (const match of line.matchAll(docsPathToken)) {
        record(ruleFile, index + 1, match[2]);
      }
      for (const raw of linkDestinations(line)) {
        const link = resolveLink(ruleFile, raw);
        if (link === null || !link.resolved.endsWith('.md') || !link.resolved.startsWith('docs/')) continue;
        record(ruleFile, index + 1, link.resolved);
      }
    }
  }
  return { ruleFiles: ruleFiles.length, findings };
}

const KIND_ORDER: FindingKind[] = [
  'missing-agent-row',
  'missing-docs-row',
  'stale-row',
  'missing-rule-page',
  'tool-error',
];

/** Run every read-only check over one tree (the repo root, or a test fixture). */
export function runCheck(options: RunCheckOptions): DocIndexReport {
  const root = path.resolve(options.root);
  const statePages = listPages(root, 'docs/agent/state');
  const findingsPages = listPages(root, 'docs/agent/findings');
  const findings: DocIndexFinding[] = [];

  const agentReadme = checkAgentReadmeRows(root, { state: statePages, findings: findingsPages });
  for (const { folder, page } of agentReadme.missing) {
    findings.push({
      kind: 'missing-agent-row',
      path: page,
      message: `Missing row for \`${page}\` in the \`${folder}/\` table of \`${AGENT_README}\`.`,
    });
  }
  const staleRows = [...agentReadme.stale, ...checkDocsReadmeStaleRows(root)];
  for (const stale of staleRows) {
    findings.push({
      kind: 'stale-row',
      path: stale.resolved,
      message: `Stale row in \`${stale.file}:${stale.line}\`: \`${stale.raw}\` points at \`${stale.resolved}\`, which does not exist.`,
    });
  }

  if (options.auditOutput !== undefined) {
    const audit = parseAuditDocsGaps(options.auditOutput);
    const auditTail = options.auditOutput.trim().split('\n').slice(-3).join(' ').slice(0, 400);
    if ((options.auditStatus ?? 0) !== 0) {
      findings.push({
        kind: 'tool-error',
        path: 'scripts/audit-docs.ts',
        message:
          auditTail === ''
            ? `\`npm run audit:docs\` could not be started (no output, status ${options.auditStatus ?? 1}).`
            : `\`npm run audit:docs\` exited ${options.auditStatus ?? 1}; its output ends: ${auditTail}`,
      });
    } else if (!audit.hasSummary) {
      findings.push({
        kind: 'tool-error',
        path: 'scripts/audit-docs.ts',
        message:
          auditTail === ''
            ? '`npm run audit:docs` produced no output, so its index gaps could not be read.'
            : '`npm run audit:docs` printed no summary line, so its index gaps could not be read: ' + auditTail,
      });
    }
    for (const page of audit.gaps) {
      findings.push({
        kind: 'missing-docs-row',
        path: page,
        message: `Missing row for \`${page}\` in \`${DOCS_README}\` (reported by \`npm run audit:docs\`).`,
      });
    }
  }

  const rules = checkRuleNamedPages(root);
  findings.push(...rules.findings);

  const deduped = new Map<string, DocIndexFinding>();
  for (const finding of findings) {
    const key = `${finding.kind}|${finding.path}|${finding.message}`;
    if (!deduped.has(key)) deduped.set(key, finding);
  }
  const sorted = [...deduped.values()].sort((left, right) => {
    const kindDelta = KIND_ORDER.indexOf(left.kind) - KIND_ORDER.indexOf(right.kind);
    if (kindDelta !== 0) return kindDelta;
    const pathDelta = left.path.localeCompare(right.path);
    return pathDelta !== 0 ? pathDelta : left.message.localeCompare(right.message);
  });

  return {
    checkedAt: options.checkedAt ?? new Date().toISOString().slice(0, 10),
    baseTip: options.baseTip ?? '',
    statePages,
    findingsPages,
    ruleFiles: rules.ruleFiles,
    findings: sorted,
  };
}

function section(title: string, findings: DocIndexFinding[]): string[] {
  if (findings.length === 0) return [];
  return [`## ${title} (${findings.length})`, '', ...findings.map((finding) => `- ${finding.message}`), ''];
}

/** The rolling issue body: a clean report or grouped findings, always in the same shape. */
export function formatIssueBody(report: DocIndexReport): string {
  const byKind = (kind: FindingKind): DocIndexFinding[] =>
    report.findings.filter((finding) => finding.kind === kind);
  const missingAgent = byKind('missing-agent-row');
  const missingDocs = byKind('missing-docs-row');
  const stale = byKind('stale-row');
  const missingRule = byKind('missing-rule-page');
  const toolErrors = byKind('tool-error');
  const clean =
    missingAgent.length === 0 &&
    missingDocs.length === 0 &&
    stale.length === 0 &&
    missingRule.length === 0 &&
    toolErrors.length === 0;

  const lines: string[] = [
    ISSUE_MARKER,
    `# Doc index check — ${report.checkedAt}`,
    '',
    report.baseTip !== ''
      ? `Fresh \`origin/main\` at \`${report.baseTip}\`. Read-only: the job never edits repository files, never pushes to \`main\` and never opens a pull request.`
      : 'Read-only: the job never edits repository files, never pushes to `main` and never opens a pull request.',
    '',
  ];

  if (clean) {
    lines.push(
      'Clean run: every state and findings page has its index row, no row is stale, and every page a rule names exists.',
      ''
    );
  } else {
    const needs: string[] = [];
    const rowCount = missingAgent.length + missingDocs.length + stale.length;
    if (rowCount > 0) needs.push(`${rowCount} missing or stale row(s)`);
    if (missingRule.length > 0) needs.push(`${missingRule.length} missing rule-named page(s)`);
    if (toolErrors.length > 0) needs.push(`${toolErrors.length} failed check(s)`);
    lines.push(`Needs a look: ${needs.join(', ')}.`, '');
  }

  lines.push(
    '## Counts',
    '',
    `- State pages checked: ${report.statePages.length}`,
    `- Findings pages checked: ${report.findingsPages.length}`,
    `- Rule files checked: ${report.ruleFiles}`,
    `- Missing \`${AGENT_README}\` rows: ${missingAgent.length}`,
    `- Missing \`${DOCS_README}\` rows: ${missingDocs.length}`,
    `- Stale rows: ${stale.length}`,
    `- Missing rule-named pages: ${missingRule.length}`,
    `- Failed checks: ${toolErrors.length}`,
    ''
  );

  lines.push(...section(`Missing \`${AGENT_README}\` rows`, missingAgent));
  lines.push(...section(`Missing \`${DOCS_README}\` rows`, missingDocs));
  lines.push(...section('Stale rows', stale));
  lines.push(...section('Missing rule-named pages', missingRule));
  lines.push(...section('Failed checks', toolErrors));

  lines.push(
    '## What the job checked',
    '',
    `- Fresh \`origin/main\`${report.baseTip !== '' ? ` \`${report.baseTip}\`` : ''}: all \`docs/agent/state/*.md\` and \`docs/agent/findings/*.md\` pages.`,
    `- \`${AGENT_README}\` \`state/\` and \`findings/\` tables: one row per page, no stale row.`,
    `- \`${DOCS_README}\`: page entries for state and findings pages via \`npm run audit:docs\`, and no stale state/findings entry.`,
    `- Rule pages in \`docs/agent/rules/\` (${report.ruleFiles} file(s)): every page they name exists.`,
    '',
    'Fix any finding on a branch and land through the Merge Train. This issue stays one rolling issue: the next run edits it in place.'
  );
  lines.push('');
  return lines.join('\n');
}

interface GhResult {
  status: number;
  out: string;
}

/**
 * The `audit:docs` command for this platform. Windows cannot start `npm` directly: it needs
 * `npm.cmd` through a shell. POSIX keeps bare `npm` with no shell. `gh` calls stay shell-free.
 */
export function buildAuditDocsCommand(platform: NodeJS.Platform = process.platform): ProcessCommand {
  return buildNpmCommand(['run', '--silent', 'audit:docs'], platform);
}

function runCmd(cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv, shell = false): GhResult {
  const result = spawnSync(cmd, args, { cwd, encoding: 'utf8', env, shell });
  return {
    status: result.status ?? 1,
    out: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim(),
  };
}

/** Edit the one open rolling issue in place, or open it when none exists. */
export function publishIssue(
  report: DocIndexReport,
  options: { repo: string; dryRun?: boolean; cwd?: string }
): { ok: boolean; detail: string } {
  const body = formatIssueBody(report);
  if (options.dryRun === true) {
    process.stdout.write(`${body}\n`);
    return { ok: true, detail: 'dry run: rolling issue not changed' };
  }
  if (options.repo === '') return { ok: false, detail: 'no REPO or GITHUB_REPOSITORY set' };
  const cwd = options.cwd ?? process.cwd();
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-index-check-'));
  const bodyFile = path.join(tempDir, 'issue.md');
  fs.writeFileSync(bodyFile, body, 'utf8');
  try {
    const listed = runCmd(
      'gh',
      [
        'issue',
        'list',
        '--repo',
        options.repo,
        '--state',
        'open',
        '--search',
        'doc-index-check in:body',
        '--json',
        'number',
        '--jq',
        '.[0].number // empty',
      ],
      cwd,
      env
    );
    const existing = listed.status === 0 ? listed.out.trim() : '';
    if (existing !== '') {
      const edited = runCmd(
        'gh',
        ['issue', 'edit', existing, '--repo', options.repo, '--body-file', bodyFile],
        cwd,
        env
      );
      if (edited.status !== 0) return { ok: false, detail: `gh issue edit ${existing} failed: ${edited.out.slice(-400)}` };
      return { ok: true, detail: `updated rolling issue #${existing} in ${options.repo}` };
    }
    const label = runCmd(
      'gh',
      [
        'label',
        'create',
        ISSUE_LABEL,
        '--repo',
        options.repo,
        '--color',
        '0e8a16',
        '--description',
        'Doc index check rolling report for state and findings rows',
        '--force',
      ],
      cwd,
      env
    );
    const args = [
      'issue',
      'create',
      '--repo',
      options.repo,
      '--title',
      ISSUE_TITLE,
      '--body-file',
      bodyFile,
    ];
    if (label.status === 0) args.push('--label', ISSUE_LABEL);
    const created = runCmd('gh', args, cwd, env);
    if (created.status !== 0) return { ok: false, detail: `gh issue create failed: ${created.out.slice(-400)}` };
    return { ok: true, detail: `opened rolling issue in ${options.repo}: ${created.out.split('\n').filter(Boolean).pop() ?? created.out}` };
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function main(): void {
  const dryRun = process.argv.includes('--dry-run');
  const gate = process.argv.includes('--gate');
  const root = process.cwd();
  const repo = process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? '';
  const checkedAt = process.env.DOC_INDEX_CHECK_DATE ?? new Date().toISOString().slice(0, 10);
  const head = runCmd('git', ['rev-parse', 'HEAD'], root, process.env);
  const baseTip = head.status === 0 ? head.out.slice(0, 9) : '';
  const auditCommand = buildAuditDocsCommand();
  const audit = runCmd(auditCommand.command, auditCommand.args, root, process.env, auditCommand.shell);
  const report = runCheck({
    root,
    checkedAt,
    baseTip,
    auditOutput: audit.out,
    auditStatus: audit.status,
  });

  console.log(
    `[doc-index-check] ${checkedAt} on fresh main${baseTip !== '' ? ` \`${baseTip}\`` : ''}: ` +
      `${report.statePages.length} state page(s), ${report.findingsPages.length} findings page(s), ` +
      `${report.ruleFiles} rule file(s), ${report.findings.length} finding(s).`
  );
  for (const finding of report.findings) console.log(`[doc-index-check] ${finding.kind}: ${finding.message}`);

  if (gate) {
    if (report.findings.length > 0) {
      console.error(
        `[doc-index-check] FAIL — ${report.findings.length} finding(s) in the docs/agent index; ` +
          'add or fix the rows named above in `docs/agent/README.md` or `docs/README.md`.'
      );
      process.exitCode = 1;
    } else {
      console.log(
        '[doc-index-check] PASS — every state and findings page has its index row, no row is stale, and every rule-named page exists.'
      );
    }
    return;
  }

  if (dryRun) {
    publishIssue(report, { repo, dryRun: true, cwd: root });
  } else {
    const result = publishIssue(report, { repo, dryRun: false, cwd: root });
    if (result.ok) console.log(`[doc-index-check] ${result.detail}`);
    else {
      console.error(`[doc-index-check] could not publish the rolling issue: ${result.detail}`);
      process.exitCode = 1;
    }
  }

  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    try {
      fs.appendFileSync(summaryFile, `${formatIssueBody(report)}\n`, 'utf8');
    } catch {
      // The step summary is a convenience; failing to append it must not hide the run's report.
    }
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`[doc-index-check] FATAL: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
