#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The work `.github/workflows/orphan-docs-retired-cards.yml` does each Sunday
 * on fresh `main`. It lists tracked Markdown pages under `docs/` that no other tracked page links
 * to and that no index names, and wake cards in `docs/agent/team/wake/` whose chat label is retired
 * — not used by any chat in the wire `chats.md` file or by any plan claim. It writes the findings
 * with each path and the reason it is listed to one rolling GitHub issue labelled
 * `orphan-docs-retired-cards`. When nothing is found, it updates the same issue with a short clean
 * result. It never edits a repository file, never pushes to `main` and never opens a pull request.
 *
 * Run it by hand with `npx tsx scripts/orphan-docs-retired-cards.ts --dry-run` to scan the tree and
 * print the issue text without changing the issue.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Orchestrator for the Orphan Docs and Retired Wake Cards workflow. The orphan rule matches
 * `docs/agent/findings/DOC_REACHABILITY_2026-12-16.md`: a page under `docs/` has an inbound link
 * when any other tracked Markdown file has a non-image inline link that resolves to it (fences and
 * inline code spans are skipped, as in `scripts/verify-agent-doc-links.ts`); it is named by an index
 * when `docs/README.md`, `docs/agent/README.md` or `docs/agent/MEMORY_JOGGER.md` links to it or
 * carries a path-like `.md` token for it. An orphan has neither. A wake card is retired when its
 * heading label (or file stem when the heading is missing) is not a live chat label: a `- Chat:`
 * label in `docs/agent/team/wire/chats.md` or the `label` field in a `docs/plans/claims/*.json`
 * file. Labels are compared case-insensitively; live labels are derived, never hardcoded.
 *
 * Exported pure functions `linksIn`, `scanOrphanDocsAndRetiredCards`, `deriveLiveChatLabels`,
 * `findRetiredWakeCards`, `formatOrphanDocsReport` and `summariseOrphanDocsRetiredCards` follow
 * `scripts/weekly-doc-sweep.ts`; tests in `src/domain/__tests__/orphanDocsRetiredCards.test.ts`
 * drive them with simulated trees and never touch GitHub.
 *
 * Rolling issue: label and body marker `orphan-docs-retired-cards`; an open issue carrying the
 * marker is edited in place, and a new one is opened only when none exists. Every run updates the
 * issue, clean or not, matching the `weekly-doc-sweep` and `failed-branch-cleanup` pattern. The
 * script only reads the repository and exits 0 on findings, so `main` never goes red.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ISSUE_MARKER = '<!-- orphan-docs-retired-cards -->';
export const ISSUE_LABEL = 'orphan-docs-retired-cards';
export const ISSUE_TITLE = 'Orphan docs and retired wake cards';

/** The three standing index pages named in DOC_REACHABILITY_2026-12-16. */
export const INDEX_FILES = [
  'docs/README.md',
  'docs/agent/README.md',
  'docs/agent/MEMORY_JOGGER.md',
] as const;

/** The wake-card home; README.md and TEMPLATE.md are not cards. */
export const WAKE_DIR = 'docs/agent/team/wake';
const WAKE_FIXED_FILES = new Set(['README.md', 'TEMPLATE.md']);

/** The wire file agent chats write their live labels into. */
export const WIRE_CHATS = 'docs/agent/team/wire/chats.md';
/** Plan claim files carry a live chat label while a chat holds a claim. */
export const CLAIM_FILE = /^docs\/plans\/claims\/[^/]+\.json$/;

/** Most findings shown in a section of the issue body before a pointer. */
const MAX_LISTED = 100;

export interface OrphanFinding {
  path: string;
  reason: string;
}

export interface RetiredCardFinding {
  path: string;
  label: string;
  reason: string;
}

export interface OrphanDocsScan {
  /** Every tracked Markdown file in the repo, repo-relative and posix. */
  trackedMarkdown: string[];
  /** File text keyed by repo-relative posix path; includes Markdown pages and claim JSON files. */
  contents: Record<string, string>;
}

export interface OrphanScanResult {
  trackedPages: number;
  trackedMarkdown: number;
  liveLabels: Set<string>;
  orphans: OrphanFinding[];
  retiredCards: RetiredCardFinding[];
}

export interface OrphanDocsRetiredCardsSummary {
  date: string;
  finishedAt: string;
  baseSha: string;
  dryRun: boolean;
  trackedPages: number;
  trackedMarkdown: number;
  liveLabelCount: number;
  orphans: OrphanFinding[];
  retiredCards: RetiredCardFinding[];
  totalFindings: number;
  clean: boolean;
}

export interface OrphanDocsRetiredCardsOptions {
  cwd: string;
  baseSha?: string;
  /** Override the clock (milliseconds since epoch) for deterministic tests. */
  now?: number;
  dryRun?: boolean;
  /** Override the tracked-tree input (tests pass a simulated tree). */
  scan?: OrphanDocsScan;
  /** Override the rolling-issue publisher (tests capture the summary). */
  publishReport?: (summary: OrphanDocsRetiredCardsSummary) => Promise<void> | void;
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

function tailOf(out: string): string {
  const flat = out.replace(/\s+/g, ' ').trim();
  return flat.length > 240 ? `…${flat.slice(-240)}` : flat;
}

/** The path part of a link destination: `<angle brackets>` win, then everything before a title. */
function destination(raw: string): string {
  const angled = /^<([^>]*)>/.exec(raw.trim());
  if (angled !== null) return angled[1].trim();
  return raw.trim().split(/\s+/)[0] ?? '';
}

/**
 * Non-image Markdown link destinations in a file, ignoring anything inside a fence or an inline
 * code span, with the same fence and code rules as `scripts/verify-agent-doc-links.ts`.
 */
export function linksIn(text: string): string[] {
  const links: string[] = [];
  const lines = text.split(/\r?\n/);
  let fenced = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const withoutCode = line.replace(/`[^`]*`/g, '');
    for (const match of withoutCode.matchAll(/(!?)\[[^\]]*\]\(([^)\n]*)\)/g)) {
      if (match[1] === '!') continue;
      links.push(destination(match[2]));
    }
  }
  return links;
}

/** Resolve a link target from `sourceFile` to a repo-relative posix path, or null. */
function resolveLink(sourceFile: string, rawTarget: string): string | null {
  const target = rawTarget.trim();
  if (target === '') return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) return null;
  if (target.startsWith('/')) return null;
  const hash = target.indexOf('#');
  const plain = (hash >= 0 ? target.slice(0, hash) : target).split('?')[0];
  let decoded = plain;
  try {
    decoded = decodeURIComponent(plain);
  } catch {
    // Keep a malformed escape as written; it will not match a tracked page.
  }
  if (decoded === '') return null;
  const base = path.posix.dirname(sourceFile);
  const resolved = path.posix.normalize(path.posix.join(base, decoded));
  if (resolved.startsWith('..') || resolved.startsWith('/')) return null;
  return resolved;
}

/** Resolve a path-like `.md` token in an index page to a tracked page, if it names one. */
function resolveIndexToken(indexFile: string, token: string, known: Set<string>): string | null {
  const clean = token.replace(/^\(+/, '').replace(/\)+$/, '');
  if (clean.startsWith('./') || clean.startsWith('../')) {
    const relative = resolveLink(indexFile, clean);
    return relative !== null && known.has(relative) ? relative : null;
  }
  const fromRoot = path.posix.normalize(clean.replace(/^\/+/, ''));
  if (known.has(fromRoot)) return fromRoot;
  const relative = resolveLink(indexFile, clean);
  if (relative !== null && known.has(relative)) return relative;
  return null;
}

/** Pages linked or named in the three standing index pages. */
function indexMentionedPages(scan: OrphanDocsScan, pages: Set<string>): Set<string> {
  const mentioned = new Set<string>();
  for (const indexFile of INDEX_FILES) {
    const text = scan.contents[indexFile];
    if (text === undefined) continue;
    for (const target of linksIn(text)) {
      const resolved = resolveLink(indexFile, target);
      if (resolved !== null && pages.has(resolved)) mentioned.add(resolved);
    }
    for (const match of text.matchAll(/(?:\.\.?\/)?[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\.md/g)) {
      const resolved = resolveIndexToken(indexFile, match[0], pages);
      if (resolved !== null) mentioned.add(resolved);
    }
  }
  return mentioned;
}

/** Live chat labels from the wire chats file and every plan claim `label` field. */
export function deriveLiveChatLabels(scan: OrphanDocsScan): Set<string> {
  const labels = new Set<string>();
  const chats = scan.contents[WIRE_CHATS] ?? '';
  for (const match of chats.matchAll(/^\s*-\s*Chat:\s*(.+?)\s*$/gm)) {
    const label = match[1].trim().toLowerCase();
    if (label !== '') labels.add(label);
  }
  for (const match of chats.matchAll(/\(chat:\s*([^)]+?)\s*\)/g)) {
    const label = match[1].trim().toLowerCase();
    if (label !== '') labels.add(label);
  }
  for (const [file, text] of Object.entries(scan.contents)) {
    if (!CLAIM_FILE.test(file)) continue;
    try {
      const data = JSON.parse(text) as { label?: unknown };
      if (typeof data.label === 'string' && data.label.trim() !== '') {
        labels.add(data.label.trim().toLowerCase());
      }
    } catch {
      // A malformed claim file is not a live label; other gates report it.
    }
  }
  return labels;
}

/** Wake cards in `docs/agent/team/wake/` whose chat label is not live. */
export function findRetiredWakeCards(
  scan: OrphanDocsScan,
  liveLabels: Set<string>
): RetiredCardFinding[] {
  const retired: RetiredCardFinding[] = [];
  for (const file of scan.trackedMarkdown) {
    const prefix = `${WAKE_DIR}/`;
    if (!file.startsWith(prefix)) continue;
    const rest = file.slice(prefix.length);
    if (rest.includes('/') || !rest.endsWith('.md') || WAKE_FIXED_FILES.has(rest)) continue;
    const text = scan.contents[file] ?? '';
    const heading = /^# Wake card — (.+)$/m.exec(text);
    const label = (heading?.[1] ?? rest.replace(/\.md$/, '')).trim();
    if (!liveLabels.has(label.toLowerCase())) {
      retired.push({
        path: file,
        label,
        reason: `chat label "${label}" is not named in ${WIRE_CHATS} or any docs/plans/claims/*.json`,
      });
    }
  }
  return retired;
}

/** Run both scans over a tracked tree; pure and deterministic. */
export function scanOrphanDocsAndRetiredCards(scan: OrphanDocsScan): OrphanScanResult {
  const trackedMarkdown = [...new Set(scan.trackedMarkdown)]
    .map((file) => file.split('\\').join('/'))
    .sort();
  const pages = trackedMarkdown.filter((file) => file.startsWith('docs/'));
  const pageSet = new Set(pages);
  const inbound = new Set<string>();
  for (const source of trackedMarkdown) {
    const text = scan.contents[source];
    if (text === undefined) continue;
    for (const target of linksIn(text)) {
      const resolved = resolveLink(source, target);
      if (resolved !== null && resolved !== source && pageSet.has(resolved)) inbound.add(resolved);
    }
  }
  const mentioned = indexMentionedPages(scan, pageSet);
  const orphans: OrphanFinding[] = [];
  for (const page of pages) {
    if (inbound.has(page) || mentioned.has(page)) continue;
    orphans.push({
      path: page,
      reason: `no inbound link from any tracked Markdown page and no mention in ${INDEX_FILES.join(
        ', '
      )}`,
    });
  }
  const liveLabels = deriveLiveChatLabels(scan);
  const retiredCards = findRetiredWakeCards(scan, liveLabels);
  return {
    trackedPages: pages.length,
    trackedMarkdown: trackedMarkdown.length,
    liveLabels,
    orphans,
    retiredCards,
  };
}

/** Markdown body of the rolling issue, clean or with findings. */
export function formatOrphanDocsReport(summary: OrphanDocsRetiredCardsSummary): string {
  const sha = summary.baseSha === '' ? 'unknown' : summary.baseSha;
  const lines: string[] = [
    ISSUE_MARKER,
    `# Orphan docs and retired wake cards — ${summary.date}`,
    '',
    `Base: fresh \`main\` at \`${sha}\`. Finished: ${summary.finishedAt}.${
      summary.dryRun ? ' Dry run: the rolling issue was not changed.' : ''
    }`,
    '',
  ];
  if (summary.clean) {
    lines.push(
      'Clean result: no orphan docs pages and no retired wake cards — every tracked `docs/**/*.md` page has an inbound link or an index mention, and every wake card names a live chat label.'
    );
  } else {
    lines.push(
      `Findings: ${summary.totalFindings} item(s) — ${summary.orphans.length} orphan docs page(s) and ${summary.retiredCards.length} retired wake card(s), each naming its path and why it is listed.`
    );
  }
  lines.push(
    '',
    '## Counts',
    '',
    '| Check | Result |',
    '| --- | ---: |',
    `| Tracked \`docs/**/*.md\` pages scanned | ${summary.trackedPages} |`,
    `| Orphan docs pages | ${summary.orphans.length} |`,
    `| Wake cards with a retired chat label | ${summary.retiredCards.length} |`,
    '',
    '## Orphan docs pages',
    ''
  );
  if (summary.orphans.length === 0) {
    lines.push('_None._');
  } else {
    for (const orphan of summary.orphans.slice(0, MAX_LISTED)) {
      lines.push(`- \`${orphan.path}\` — ${singleLine(orphan.reason)}`);
    }
    if (summary.orphans.length > MAX_LISTED) {
      lines.push(
        `- … and ${summary.orphans.length - MAX_LISTED} more orphan page(s); run \`npx tsx scripts/orphan-docs-retired-cards.ts --dry-run\` to list them all.`
      );
    }
  }
  lines.push('', '## Retired wake cards', '');
  if (summary.retiredCards.length === 0) {
    lines.push('_None._');
  } else {
    for (const card of summary.retiredCards.slice(0, MAX_LISTED)) {
      lines.push(`- \`${card.path}\` — ${singleLine(card.reason)}`);
    }
    if (summary.retiredCards.length > MAX_LISTED) {
      lines.push(
        `- … and ${summary.retiredCards.length - MAX_LISTED} more retired card(s); run \`npx tsx scripts/orphan-docs-retired-cards.ts --dry-run\` to list them all.`
      );
    }
  }
  lines.push(
    '',
    '## What the job checked',
    '',
    `- Fresh \`main\` at \`${sha}\`.`,
    `- ${summary.trackedMarkdown} tracked Markdown file(s) as link sources; ${summary.trackedPages} tracked \`docs/**/*.md\` page(s).`,
    `- Index mentions in ${INDEX_FILES.map((file) => `\`${file}\``).join(', ')}.`,
    `- Wake cards in \`${WAKE_DIR}/\` against ${summary.liveLabelCount} live chat label(s) derived from \`${WIRE_CHATS}\` and \`docs/plans/claims/*.json\`.`,
    '',
    'This job never edits repository files, never pushes to `main` and never opens a pull request.'
  );
  return `${lines.join('\n')}\n`;
}

/** One line per fact the run log carries. */
export function summariseOrphanDocsRetiredCards(
  summary: OrphanDocsRetiredCardsSummary
): string[] {
  const sha = summary.baseSha === '' ? 'unknown' : summary.baseSha.slice(0, 9);
  const lines = [
    `[orphan-docs-retired-cards] ${
      summary.clean ? 'Clean' : `Done — ${summary.totalFindings} finding(s)`
    } on main \`${sha}\` (${summary.finishedAt})${summary.dryRun ? ' (dry run)' : ''}.`,
    `[orphan-docs-retired-cards] ${summary.trackedPages} docs page(s) scanned, ${summary.orphans.length} orphan(s); ${summary.retiredCards.length} retired wake card(s); ${summary.liveLabelCount} live chat label(s).`,
  ];
  for (const orphan of summary.orphans) {
    lines.push(`[orphan-docs-retired-cards] orphan: ${orphan.path} — ${orphan.reason}`);
  }
  for (const card of summary.retiredCards) {
    lines.push(`[orphan-docs-retired-cards] retired-wake-card: ${card.path} — ${card.reason}`);
  }
  return lines;
}

function collectDefaultScan(cwd: string): OrphanDocsScan {
  const all = runCmd('git', ['ls-files', '-z'], cwd);
  if (all.status !== 0) {
    throw new Error(`git ls-files failed: ${tailOf(all.stderr || all.stdout)}`);
  }
  const files = all.stdout.split('\0').filter((file) => file !== '');
  const trackedMarkdown = files
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.split('\\').join('/'));
  const extra = files
    .filter((file) => CLAIM_FILE.test(file))
    .map((file) => file.split('\\').join('/'));
  const contents: Record<string, string> = {};
  for (const file of [...trackedMarkdown, ...extra]) {
    const absolute = path.join(cwd, file);
    if (!fs.existsSync(absolute)) continue;
    contents[file] = fs.readFileSync(absolute, 'utf8');
  }
  return { trackedMarkdown, contents };
}

/** Write the report body to the one open rolling issue carrying the marker, or open it. */
function publishRollingIssueBody(body: string): void {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) {
    console.log('[orphan-docs-retired-cards] No GH_TOKEN and REPO set; the rolling issue was not updated.');
    return;
  }
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'orphan-docs-retired-cards-'));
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
      console.log(`[orphan-docs-retired-cards] Updated rolling issue #${existing} in ${repo}.`);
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
        'Weekly orphan docs page and retired wake card report',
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
    console.log(`[orphan-docs-retired-cards] Opened rolling issue in ${repo}: ${create.stdout.trim()}`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function defaultPublishReport(summary: OrphanDocsRetiredCardsSummary): void {
  publishRollingIssueBody(formatOrphanDocsReport(summary));
}

/** Scan the tree and update the rolling issue unless it is a dry run. */
export async function orphanDocsRetiredCards(
  options: OrphanDocsRetiredCardsOptions
): Promise<OrphanDocsRetiredCardsSummary> {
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

  const scan = options.scan ?? collectDefaultScan(cwd);
  const result = scanOrphanDocsAndRetiredCards(scan);
  const totalFindings = result.orphans.length + result.retiredCards.length;
  const summary: OrphanDocsRetiredCardsSummary = {
    date,
    finishedAt,
    baseSha: baseSha ?? '',
    dryRun,
    trackedPages: result.trackedPages,
    trackedMarkdown: result.trackedMarkdown,
    liveLabelCount: result.liveLabels.size,
    orphans: result.orphans,
    retiredCards: result.retiredCards,
    totalFindings,
    clean: totalFindings === 0,
  };

  const publish = options.publishReport ?? (dryRun ? undefined : defaultPublishReport);
  if (publish) await publish(summary);
  return summary;
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run') || (process.env.DRY_RUN ?? 'false') === 'true';
  const summary = await orphanDocsRetiredCards({ cwd: process.cwd(), dryRun });
  for (const line of summariseOrphanDocsRetiredCards(summary)) console.log(line);
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    fs.appendFileSync(summaryFile, `${formatOrphanDocsReport(summary)}\n`, 'utf8');
  }
  if (dryRun) {
    console.log(formatOrphanDocsReport(summary));
    console.log(
      '[orphan-docs-retired-cards] Dry run complete; nothing was edited and the rolling issue was not changed.'
    );
  }
  process.exitCode = 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    const message = err instanceof Error ? err.stack ?? err.message : String(err);
    console.error(`[orphan-docs-retired-cards] FATAL: ${message}`);
    if (!process.argv.includes('--dry-run')) {
      try {
        publishRollingIssueBody(
          `${ISSUE_MARKER}\n# Orphan docs and retired wake cards — ${new Date()
            .toISOString()
            .slice(0, 10)}\n\n` +
            `Needs a look: the orphan docs and retired wake card job failed before it could finish.\n\n\`\`\`text\n${message.slice(
              0,
              2000
            )}\n\`\`\`\n`
        );
      } catch (publishError) {
        console.error(
          `[orphan-docs-retired-cards] Could not report the crash to the rolling issue: ${
            publishError instanceof Error ? publishError.message : String(publishError)
          }`
        );
      }
    }
    process.exitCode = 0;
  });
}
