/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Moves one batch of old no-reader state or findings pages from `AskKim/A3-5`
 * to `AskKim/buffy` under `agent/archive/`. It takes a source folder and a target folder, moves the
 * oldest pages by page date first (up to `--limit`, default 50), deletes the A3-5 copies, and
 * rewrites every relative Markdown link that the move breaks in both repos. It also removes the
 * moved pages' rows from `docs/README.md` and `docs/agent/README.md` and records them in buffy's
 * `agent/MOVED_FROM_A3_5.md`. Pages that a check, a rule, a test or the poll reads stay in A3-5:
 * the script names each skipped page and its reason. Run with `--dry-run` to see the batch without
 * writing anything.
 *
 * Usage:
 *   npx tsx scripts/move-no-reader-docs.ts docs/agent/state agent/archive/state \
 *     --buffy-root ../buffy --limit 50 --dry-run
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Tier 2 move tool for `AskKim/buffy` `agent/team/no-reader-docs-plan.md` and the 2026-12-19
 * `docs-no-reader-2026-12-19.md` audit. Source and target are repo-relative folders; direct `.md`
 * files in the source folder are candidates and subfolders stay where they are. The protected-page
 * detector reads the real anchors in `src/domain/humanAttentionRegister.ts`, the real test reads
 * under `src/`, check scripts and workflows, and rule/poll Markdown. Protected pages are
 * known skips with exit code 0; any other skip (such as an already-existing buffy target) is an
 * unknown skip and exits 1. Relative links in an A3-5 page that point at a moved page become
 * `https://github.com/AskKim/buffy/blob/main/<new path>`; relative links in a moved buffy page that
 * point at an A3-5 page become `https://github.com/AskKim/A3-5/blob/main/<old path>` (or `tree/`
 * for a directory), and links to another moved buffy page become a working buffy-relative link.
 * Dry run computes the same selection and prints the same move/skip lines without touching disk.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const A3_BLOB = 'https://github.com/AskKim/A3-5/blob/main/';
const A3_TREE = 'https://github.com/AskKim/A3-5/tree/main/';
const BUFFY_BLOB = 'https://github.com/AskKim/buffy/blob/main/';
const AGENT_STATE_FINDINGS_PATH = /docs\/agent\/(?:state|findings)\/[A-Za-z0-9._-]+\.md/g;
const PAGE_DATE = /(20\d{2}-\d{2}-\d{2})/;
const MOVED_MAP = 'agent/MOVED_FROM_A3_5.md';
const LIVE_LIST = 'docs/agent/LIVE_DOCS.txt';
const INDEX_FILES = ['docs/README.md', 'docs/agent/README.md'] as const;
const SKIP_WALK_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  '.buffy-scratch',
  'sites',
  'old',
  'import',
  'export',
  'upload',
  '.wrangler',
  '.next',
]);
/** Scripts that mention a state page in a note or exemption list without ever reading it. */
const NON_READER_FILES = new Set([
  'scripts/measure.ts',
  'scripts/check-generated-files.ts',
  'scripts/verify-landing-tree.ts',
  'src/domain/__tests__/moveNoReaderDocs.test.ts',
]);

export interface MoveOptions {
  a3Root: string;
  buffyRoot: string;
  source: string;
  target: string;
  limit?: number;
  dryRun?: boolean;
  date?: string;
  note?: string;
}

export interface MovedPage {
  from: string;
  to: string;
}

export interface SkippedPage {
  path: string;
  reason: string;
  known: boolean;
}

export interface MoveResult {
  moved: MovedPage[];
  skipped: SkippedPage[];
  unknownSkips: number;
  exitCode: number;
  lines: string[];
  indexRowsRemoved: number;
  linksRewritten: number;
}

interface SelectedPage {
  from: string;
  to: string;
  content: string;
}

const toPosix = (value: string): string => value.split(path.sep).join('/');

const normalizeRepoPath = (value: string, label: string): string => {
  const cleaned = value.replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/\/+$/, '');
  if (cleaned === '' || cleaned.startsWith('/') || cleaned.split('/').includes('..')) {
    throw new Error(`${label} must be a folder relative to its repo root: ${value}`);
  }
  return path.posix.normalize(cleaned);
};

const absoluteOf = (root: string, relative: string): string =>
  path.join(root, ...relative.split('/'));

export const walkFiles = (
  root: string,
  options: { extensions?: string[]; skipAbs?: string; skipDirs?: Set<string>; relativeDir?: string } = {}
): string[] => {
  const found: string[] = [];
  const extensions = options.extensions;
  const skipDirs = options.skipDirs ?? SKIP_WALK_DIRS;
  const walk = (absoluteDir: string, relativeDir: string): void => {
    if (!fs.existsSync(absoluteDir)) return;
    const entries = fs
      .readdirSync(absoluteDir, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const absolute = path.join(absoluteDir, entry.name);
      if (options.skipAbs && (absolute === options.skipAbs || absolute.startsWith(`${options.skipAbs}${path.sep}`))) {
        continue;
      }
      const relative = relativeDir === '' ? entry.name : `${relativeDir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (skipDirs.has(entry.name)) continue;
        walk(absolute, relative);
      } else if (
        entry.isFile() &&
        (extensions === undefined || extensions.some((extension) => entry.name.endsWith(extension)))
      ) {
        found.push(relative);
      }
    }
  };
  walk(absoluteOf(root, options.relativeDir ?? ''), options.relativeDir ?? '');
  return found;
};

/** Removes `//` and block comments outside single, double and backtick strings. */
function stripCodeComments(text: string): string {
  let out = '';
  let index = 0;
  let quote: string | null = null;
  while (index < text.length) {
    const char = text[index];
    const next = text[index + 1];
    if (quote !== null) {
      out += char;
      if (char === '\\') {
        out += next ?? '';
        index += 2;
        continue;
      }
      if (char === quote) quote = null;
      index += 1;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char;
      out += char;
      index += 1;
      continue;
    }
    if (char === '/' && next === '/') {
      index += 2;
      while (index < text.length && text[index] !== '\n') index += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      index += 2;
      while (index < text.length && !(text[index] === '*' && text[index + 1] === '/')) {
        if (text[index] === '\n') out += '\n';
        index += 1;
      }
      index += 2;
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}

function stripHashComments(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      let quote: string | null = null;
      for (let index = 0; index < line.length; index += 1) {
        const char = line[index];
        if (quote !== null) {
          if (char === '\\') index += 1;
          else if (char === quote) quote = null;
          continue;
        }
        if (char === '"' || char === "'") {
          quote = char;
          continue;
        }
        if (char === '#' && (index === 0 || /\s/.test(line[index - 1]))) {
          return line.slice(0, index);
        }
      }
      return line;
    })
    .join('\n');
}

function codePaths(text: string): string[] {
  const paths: string[] = [];
  for (const match of text.matchAll(new RegExp(AGENT_STATE_FINDINGS_PATH.source, 'g'))) {
    paths.push(match[0]);
  }
  return paths;
}

function markdownPaths(text: string, relFile: string, candidates: Set<string>): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(new RegExp(AGENT_STATE_FINDINGS_PATH.source, 'g'))) {
    if (candidates.has(match[0])) found.add(match[0]);
  }
  let fenced = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    for (const match of line.matchAll(/[A-Za-z0-9_./-]+\.md/g)) {
      const token = match[0].split('#')[0].split('?')[0];
      if (token === '' || token.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(token)) continue;
      let decoded = token;
      try {
        decoded = decodeURIComponent(token);
      } catch {
        // Keep the raw path so an unresolved escape cannot hide a protected page.
      }
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(relFile), decoded));
      if (candidates.has(resolved)) found.add(resolved);
    }
  }
  return [...found];
}

function detectLivePages(
  a3Root: string,
  candidatePaths: string[],
  nowMs: number = Date.now()
): Map<string, string> {
  const reasons = new Map<string, string>();
  const cutoffMs = nowMs - 60 * 60 * 1000;
  for (const relative of candidatePaths) {
    let output = '';
    try {
      output = execFileSync(
        'git',
        ['-C', a3Root, 'log', '--all', '-1', '--format=%ct %h', '--', relative],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
      ).trim();
    } catch {
      // A non-git fixture has no live history; keep the static protection checks.
      continue;
    }
    if (output === '') continue;
    const [seconds, short] = output.split(' ');
    const commitMs = Number(seconds) * 1000;
    if (Number.isFinite(commitMs) && commitMs >= cutoffMs) {
      reasons.set(relative, `changed in the last hour (commit ${short}) — looks live`);
    }
  }
  return reasons;
}

export function detectProtectedPages(a3Root: string, candidatePaths: string[]): Map<string, string> {
  const candidates = new Set(candidatePaths);
  const reasons = new Map<string, string>();
  const add = (page: string, reason: string): void => {
    if (candidates.has(page) && !reasons.has(page)) reasons.set(page, reason);
  };

  const attentionFile = 'src/domain/humanAttentionRegister.ts';
  const attentionAbs = absoluteOf(a3Root, attentionFile);
  if (fs.existsSync(attentionAbs)) {
    const text = stripCodeComments(fs.readFileSync(attentionAbs, 'utf8'));
    for (const page of codePaths(text)) add(page, `anchored in ${attentionFile}`);
  }

  const testFiles = walkFiles(a3Root, {
    relativeDir: 'src',
    extensions: ['.test.ts', '.test.tsx', '.spec.ts', '.spec.tsx'],
  });
  const readCall =
    /(?:readRepoFile|readFileSync|readFile)\s*\(\s*['"`](docs\/agent\/(?:state|findings)\/[A-Za-z0-9._-]+\.md)/g;
  for (const rel of testFiles) {
    if (NON_READER_FILES.has(rel)) continue;
    const text = stripCodeComments(fs.readFileSync(absoluteOf(a3Root, rel), 'utf8'));
    for (const match of text.matchAll(readCall)) {
      add(match[1], `read by test ${rel}`);
    }
  }

  const checkFiles = [
    ...walkFiles(a3Root, {
      relativeDir: 'scripts',
      extensions: ['.ts', '.tsx', '.js', '.mjs', '.sh'],
    }),
    ...walkFiles(a3Root, { relativeDir: '.github/workflows', extensions: ['.yml', '.yaml'] }),
  ];
  for (const rel of checkFiles) {
    if (NON_READER_FILES.has(rel)) continue;
    const raw = fs.readFileSync(absoluteOf(a3Root, rel), 'utf8');
    const text =
      rel.endsWith('.sh') || rel.endsWith('.yml') || rel.endsWith('.yaml')
        ? stripHashComments(raw)
        : stripCodeComments(raw);
    for (const page of codePaths(text)) add(page, `read by check ${rel}`);
  }

  const ruleFiles = new Set<string>([
    'AGENTS.md',
    'GEMINI.md',
    'FREEBUFF.md',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
    'docs/agent/MEMORY_JOGGER.md',
  ]);
  for (const dir of ['docs/agent/rules', 'docs/agent/platforms']) {
    for (const file of walkFiles(a3Root, { relativeDir: dir, extensions: ['.md'] })) {
      ruleFiles.add(file);
    }
  }
  for (const file of ['README.md', 'ASK.md', 'HANDS_OFF.md', 'DECISIONS.md']) {
    const rel = `docs/agent/team/${file}`;
    if (fs.existsSync(absoluteOf(a3Root, rel))) ruleFiles.add(rel);
  }
  for (const rel of ruleFiles) {
    const absolute = absoluteOf(a3Root, rel);
    if (!fs.existsSync(absolute)) continue;
    const paths = markdownPaths(fs.readFileSync(absolute, 'utf8'), rel, candidates);
    const reason =
      rel === 'docs/agent/MEMORY_JOGGER.md' || rel === 'docs/agent/rules/READING_CYCLE.md'
        ? `read by poll ${rel}`
        : `read by rule ${rel}`;
    for (const page of paths) add(page, reason);
  }

  const decisionsAbs = absoluteOf(a3Root, 'docs/decisions/decisions.json');
  if (fs.existsSync(decisionsAbs)) {
    try {
      const ledger = JSON.parse(fs.readFileSync(decisionsAbs, 'utf8')) as {
        decisions?: Array<{ where?: unknown }>;
      };
      const rows = Array.isArray(ledger.decisions) ? ledger.decisions : [];
      for (const row of rows) {
        if (typeof row.where !== 'string' || row.where.trim() === '') continue;
        const where = row.where.split('#')[0].trim();
        add(where, 'read by check docs/decisions/decisions.json (verify:decisions)');
      }
    } catch {
      // A malformed ledger fails verify:decisions; keep scanning the other protections.
    }
  }

  for (const page of candidatePaths) {
    if (/handoff/i.test(path.posix.basename(page))) {
      add(page, 'handoff page — Bo is moving handoffs to AskKim/staging');
    }
  }

  const liveListAbs = absoluteOf(a3Root, LIVE_LIST);
  if (fs.existsSync(liveListAbs)) {
    for (const line of fs.readFileSync(liveListAbs, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed === '' || trimmed.startsWith('#')) continue;
      const match = /^(docs\/\S+\.md)/.exec(trimmed);
      if (match !== null) add(match[1], 'listed in docs/agent/LIVE_DOCS.txt');
    }
  }

  return reasons;
}

function gitAddedDates(a3Root: string, source: string): Map<string, string> {
  const dates = new Map<string, string>();
  let output = '';
  try {
    output = execFileSync(
      'git',
      ['-C', a3Root, 'log', '--reverse', '--diff-filter=A', '--format=@%as', '--name-only', '--', source],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024 }
    );
  } catch {
    // A non-git fixture or shallow checkout has no add history; page-name dates and mtime still sort the batch.
    return dates;
  }
  let currentDate = '';
  for (const line of output.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^@\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      currentDate = trimmed.slice(1);
      continue;
    }
    if (currentDate !== '' && trimmed.startsWith(`${source}/`) && trimmed.endsWith('.md')) {
      if (!dates.has(trimmed)) dates.set(trimmed, currentDate);
    }
  }
  return dates;
}

function listOldestPages(a3Root: string, source: string): string[] {
  const sourceAbs = absoluteOf(a3Root, source);
  if (fs.existsSync(sourceAbs) && fs.statSync(sourceAbs).isFile() && source.endsWith('.md')) {
    return [source];
  }
  if (!fs.existsSync(sourceAbs) || !fs.statSync(sourceAbs).isDirectory()) {
    throw new Error(`source folder not found in A3-5: ${source}`);
  }
  const pages = fs
    .readdirSync(sourceAbs, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => `${source}/${entry.name}`);
  const added = gitAddedDates(a3Root, source);
  const dateOf = (relative: string): string => {
    const name = path.posix.basename(relative);
    const inName = PAGE_DATE.exec(name);
    if (inName !== null) return inName[1];
    const fromGit = added.get(relative);
    if (fromGit !== undefined) return fromGit;
    try {
      return fs.statSync(absoluteOf(a3Root, relative)).mtime.toISOString().slice(0, 10);
    } catch {
      // A page that vanished between readdir and stat sorts last so the next run reports it.
      return '9999-99-99';
    }
  };
  return pages.sort((left, right) => {
    const dateOrder = dateOf(left).localeCompare(dateOf(right));
    return dateOrder !== 0 ? dateOrder : left.localeCompare(right);
  });
}

function readMovedMap(buffyRoot: string): Map<string, string> {
  const map = new Map<string, string>();
  const absolute = absoluteOf(buffyRoot, MOVED_MAP);
  if (!fs.existsSync(absolute)) return map;
  for (const match of fs.readFileSync(absolute, 'utf8').matchAll(/^\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|/gm)) {
    map.set(match[1], match[2]);
  }
  return map;
}

function parseLinkDestination(rawDestination: string): {
  leading: string;
  angle: boolean;
  token: string;
  tail: string;
} | null {
  const leading = /^\s*/.exec(rawDestination)?.[0] ?? '';
  let body = rawDestination.slice(leading.length);
  let angle = false;
  if (body.startsWith('<')) {
    angle = true;
    body = body.slice(1);
  }
  if (angle) {
    const end = body.indexOf('>');
    if (end < 0) return null;
    return { leading, angle, token: body.slice(0, end), tail: `>${body.slice(end + 1)}` };
  }
  const match = /^(\S+)([\s\S]*)$/.exec(body);
  if (match === null) return null;
  return { leading, angle, token: match[1], tail: match[2] };
}

function rewriteDestination(
  rawDestination: string,
  resolver: (decodedPath: string) => string | null
): string | null {
  const parsed = parseLinkDestination(rawDestination);
  if (parsed === null) return null;
  const { leading, angle, token, tail } = parsed;
  if (
    token === '' ||
    /^[a-z][a-z0-9+.-]*:/i.test(token) ||
    token.startsWith('//') ||
    token.startsWith('/') ||
    token.startsWith('#')
  ) {
    return null;
  }
  const suffixIndex = token.search(/[#?]/);
  const pathToken = suffixIndex >= 0 ? token.slice(0, suffixIndex) : token;
  const suffix = suffixIndex >= 0 ? token.slice(suffixIndex) : '';
  if (pathToken === '') return null;
  let decoded = pathToken;
  try {
    decoded = decodeURIComponent(pathToken);
  } catch {
    // Keep the raw path; a malformed escape stays visible rather than being silently changed.
  }
  const replacement = resolver(decoded);
  if (replacement === null) return null;
  return `${leading}${angle ? '<' : ''}${replacement}${suffix}${tail}`;
}

function rewriteMarkdownLinks(
  text: string,
  resolver: (decodedPath: string) => string | null
): { text: string; count: number } {
  let count = 0;
  const lines = text.split('\n');
  let fenced = false;
  const rewritten = lines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return line;
    }
    if (fenced) return line;
    const codeSpans: string[] = [];
    const masked = line.replace(/`[^`]*`/g, (span) => {
      const token = `\u0000CODE${codeSpans.length}\u0000`;
      codeSpans.push(span);
      return token;
    });
    let rewrittenLine = masked.replace(/(!?\[[^\]\n]*\]\()([^)\n]*)(\))/g, (full, prefix: string, rawDestination: string, suffix: string) => {
      const next = rewriteDestination(rawDestination, resolver);
      if (next === null || next === rawDestination) return full;
      count += 1;
      return `${prefix}${next}${suffix}`;
    });
    for (const [index, span] of codeSpans.entries()) {
      rewrittenLine = rewrittenLine.replace(`\u0000CODE${index}\u0000`, span);
    }
    return rewrittenLine;
  });
  return { text: rewritten.join('\n'), count };
}

function relativeBuffyLink(fromNewPath: string, toNewPath: string): string {
  const relative = path.posix.relative(path.posix.dirname(fromNewPath), toNewPath);
  return relative.startsWith('.') ? relative : `./${relative}`;
}

export function rewriteBuffyContent(
  content: string,
  oldPath: string,
  newPath: string,
  batchMap: Map<string, string>,
  existingMovedMap: Map<string, string>,
  a3Root: string
): { text: string; count: number } {
  return rewriteMarkdownLinks(content, (decodedPath) => {
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(oldPath), decodedPath));
    if (resolved.startsWith('..')) return null;
    const inBatch = batchMap.get(resolved);
    if (inBatch !== undefined) return relativeBuffyLink(newPath, inBatch);
    const alreadyMoved = existingMovedMap.get(resolved);
    if (alreadyMoved !== undefined) return relativeBuffyLink(newPath, alreadyMoved);
    const absolute = absoluteOf(a3Root, resolved);
    if (!fs.existsSync(absolute)) return null;
    let prefix = A3_BLOB;
    try {
      if (fs.statSync(absolute).isDirectory()) prefix = A3_TREE;
    } catch {
      // Treat unreadable targets as files; the link still opens the repository path.
    }
    return `${prefix}${resolved}`;
  });
}

export function rewriteA3Content(
  content: string,
  fromFile: string,
  batchMap: Map<string, string>
): { text: string; count: number } {
  return rewriteMarkdownLinks(content, (decodedPath) => {
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), decodedPath));
    if (resolved.startsWith('..')) return null;
    const newPath = batchMap.get(resolved);
    if (newPath === undefined) return null;
    return `${BUFFY_BLOB}${newPath}`;
  });
}

function removeIndexRows(
  text: string,
  fromFile: string,
  movedPaths: Set<string>
): { text: string; removed: number } {
  let removed = 0;
  const kept: string[] = [];
  for (const line of text.split('\n')) {
    let remove = false;
    for (const match of line.matchAll(/\]\(([^)\n]*)\)/g)) {
      const parsed = parseLinkDestination(match[1]);
      if (parsed === null) continue;
      const token = parsed.token;
      if (
        token === '' ||
        /^[a-z][a-z0-9+.-]*:/i.test(token) ||
        token.startsWith('//') ||
        token.startsWith('/') ||
        token.startsWith('#')
      ) {
        continue;
      }
      const pathToken = token.split('#')[0].split('?')[0];
      let decoded = pathToken;
      try {
        decoded = decodeURIComponent(pathToken);
      } catch {
        // Keep raw path.
      }
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), decoded));
      if (movedPaths.has(resolved)) {
        remove = true;
        break;
      }
    }
    if (remove) removed += 1;
    else kept.push(line);
  }
  return { text: kept.join('\n'), removed };
}

function appendMovedRows(
  existingText: string | null,
  moved: MovedPage[],
  date: string,
  note = 'Moved as-is; relative links adjusted for buffy.'
): string {
  const header = [
    'SPDX-FileCopyrightText: 2024-2026 AskKim',
    'SPDX-License-Identifier: AGPL-3.0-or-later',
    '',
    '# Moved from AskKim/A3-5',
    '',
    `**Last-Edited Timestamp:** ${date}`,
    '',
    '| Old A3-5 path | New buffy path | Batch | Notes |',
    '| --- | --- | --- | --- |',
  ].join('\n');
  let text = existingText ?? header;
  if (existingText !== null) {
    text = text.replace(/\*\*Last-Edited Timestamp:\*\*.*/, `**Last-Edited Timestamp:** ${date}`);
  }
  let maxBatch = 0;
  for (const match of text.matchAll(/Batch\s+(\d+)/g)) {
    maxBatch = Math.max(maxBatch, Number(match[1]));
  }
  const batch = maxBatch + 1;
  const rows = moved.map(
    (page) => `| \`${page.from}\` | \`${page.to}\` | Batch ${batch}, ${date} | ${note} |`
  );
  const lines = text.split('\n');
  let lastRow = -1;
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].trim().startsWith('|')) lastRow = index;
  }
  if (lastRow >= 0) {
    lines.splice(lastRow + 1, 0, '', ...rows);
    return lines.join('\n');
  }
  return `${text.trimEnd()}\n\n${rows.join('\n')}\n`;
}

function updateBuffyReadme(buffyRoot: string): void {
  const absolute = absoluteOf(buffyRoot, 'README.md');
  if (!fs.existsSync(absolute)) return;
  const text = fs.readFileSync(absolute, 'utf8');
  if (text.includes('agent/archive/')) return;
  const bullet =
    '- `agent/archive/` — old state and findings history moved from `AskKim/A3-5` `docs/agent/`, oldest first; the old-to-new map is in `agent/MOVED_FROM_A3_5.md`.';
  const marker = '## Sanitize before you write';
  const next = text.includes(marker)
    ? text.replace(marker, `${bullet}\n\n${marker}`)
    : `${text.trimEnd()}\n\n${bullet}\n`;
  fs.writeFileSync(absolute, next);
}

function ensureArchiveReadme(buffyRoot: string, target: string): void {
  if (!target.startsWith('agent/archive/')) return;
  const segments = target.split('/');
  const sectionIndex = segments.indexOf('archive');
  const sectionRoot = sectionIndex >= 0 ? segments.slice(0, sectionIndex + 1).join('/') : 'agent/archive';
  const readme = `${sectionRoot}/README.md`;
  const absolute = absoluteOf(buffyRoot, readme);
  if (fs.existsSync(absolute)) return;
  const body = [
    '# Agent archive',
    '',
    'Old state and findings history moved from `AskKim/A3-5` `docs/agent/` under the Tier 2',
    'no-reader-docs plan. Pages are kept as they were when moved, with their relative links adjusted',
    'for this repo. The full old-path to new-path map is in [`../MOVED_FROM_A3_5.md`](../MOVED_FROM_A3_5.md).',
    '',
    '- `state/` — old `AskKim/A3-5` `docs/agent/state/` pages.',
    '- `findings/` — old `AskKim/A3-5` `docs/agent/findings/` pages.',
    '',
  ].join('\n');
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, body);
}

export function runMoveBatch(options: MoveOptions): MoveResult {
  const a3Root = path.resolve(options.a3Root);
  const buffyRoot = path.resolve(options.buffyRoot);
  if (!fs.existsSync(a3Root) || !fs.statSync(a3Root).isDirectory()) {
    throw new Error(`A3-5 root not found: ${options.a3Root}`);
  }
  if (!fs.existsSync(buffyRoot) || !fs.statSync(buffyRoot).isDirectory()) {
    throw new Error(`buffy root not found: ${options.buffyRoot}`);
  }
  const source = normalizeRepoPath(options.source, 'source');
  const target = normalizeRepoPath(options.target, 'target');
  const limit = options.limit ?? 50;
  if (!Number.isInteger(limit) || limit < 1) throw new Error(`--limit must be a positive integer: ${limit}`);
  const dryRun = options.dryRun === true;
  const date = options.date ?? new Date().toISOString().slice(0, 10);

  const candidates = listOldestPages(a3Root, source);
  const protectedPages = detectProtectedPages(a3Root, candidates);
  const livePages = source.endsWith('.md') ? new Map<string, string>() : detectLivePages(a3Root, candidates);
  const existingMovedMap = readMovedMap(buffyRoot);
  const lines: string[] = [];
  const selected: SelectedPage[] = [];
  const skipped: SkippedPage[] = [];

  for (const from of candidates) {
    if (selected.length >= limit) break;
    const protectedReason = protectedPages.get(from);
    if (protectedReason !== undefined) {
      skipped.push({ path: from, reason: protectedReason, known: true });
      lines.push(`skip ${from}: ${protectedReason}`);
      continue;
    }
    const liveReason = livePages.get(from);
    if (liveReason !== undefined) {
      skipped.push({ path: from, reason: liveReason, known: true });
      lines.push(`skip ${from}: ${liveReason}`);
      continue;
    }
    const to = `${target}/${path.posix.basename(from)}`;
    if (fs.existsSync(absoluteOf(buffyRoot, to))) {
      const mapped = existingMovedMap.get(from) === to;
      const reason = mapped
        ? 'already in AskKim/buffy map'
        : 'target already exists in AskKim/buffy';
      skipped.push({ path: from, reason, known: mapped });
      lines.push(`skip ${from}: ${reason}`);
      continue;
    }
    let content: string;
    try {
      content = fs.readFileSync(absoluteOf(a3Root, from), 'utf8');
    } catch {
      // Unreadable pages are skipped as an unknown reason below, which makes the command exit non-zero.
      const reason = 'cannot read source page';
      skipped.push({ path: from, reason, known: false });
      lines.push(`skip ${from}: ${reason}`);
      continue;
    }
    selected.push({ from, to, content });
    lines.push(`${dryRun ? 'would move' : 'move'} ${from} -> ${to}`);
  }

  const batchMap = new Map(selected.map((page) => [page.from, page.to]));
  const moved = selected.map((page) => ({ from: page.from, to: page.to }));
  const unknownSkips = skipped.filter((page) => !page.known).length;
  let indexRowsRemoved = 0;
  let linksRewritten = 0;

  if (!dryRun && selected.length > 0) {
    for (const page of selected) {
      const next = rewriteBuffyContent(
        page.content,
        page.from,
        page.to,
        batchMap,
        existingMovedMap,
        a3Root
      );
      linksRewritten += next.count;
      const targetAbs = absoluteOf(buffyRoot, page.to);
      fs.mkdirSync(path.dirname(targetAbs), { recursive: true });
      fs.writeFileSync(targetAbs, next.text);
    }
    for (const page of selected) fs.unlinkSync(absoluteOf(a3Root, page.from));

    const movedSet = new Set(moved.map((page) => page.from));
    for (const indexFile of INDEX_FILES) {
      const absolute = absoluteOf(a3Root, indexFile);
      if (!fs.existsSync(absolute)) continue;
      const current = fs.readFileSync(absolute, 'utf8');
      const cleaned = removeIndexRows(current, indexFile, movedSet);
      if (cleaned.removed > 0) {
        fs.writeFileSync(absolute, cleaned.text);
        indexRowsRemoved += cleaned.removed;
      }
    }

    const markdownFiles = walkFiles(a3Root, { extensions: ['.md'], skipAbs: buffyRoot });
    for (const relative of markdownFiles) {
      if (movedSet.has(relative)) continue;
      const absolute = absoluteOf(a3Root, relative);
      const current = fs.readFileSync(absolute, 'utf8');
      const next = rewriteA3Content(current, relative, batchMap);
      if (next.count > 0) {
        fs.writeFileSync(absolute, next.text);
        linksRewritten += next.count;
      }
    }

    const movedMapAbs = absoluteOf(buffyRoot, MOVED_MAP);
    const existingMap = fs.existsSync(movedMapAbs) ? fs.readFileSync(movedMapAbs, 'utf8') : null;
    fs.writeFileSync(movedMapAbs, appendMovedRows(existingMap, moved, date, options.note));
    ensureArchiveReadme(buffyRoot, target);
    updateBuffyReadme(buffyRoot);
  }

  const knownSkips = skipped.length - unknownSkips;
  lines.push(
    `summary: ${moved.length} ${dryRun ? 'would move' : 'moved'}, ${knownSkips} protected skipped, ${unknownSkips} unknown skipped`
  );
  return {
    moved,
    skipped,
    unknownSkips,
    exitCode: unknownSkips > 0 ? 1 : 0,
    lines,
    indexRowsRemoved,
    linksRewritten,
  };
}

interface CliOptions extends MoveOptions {
  help: boolean;
}

function parseArguments(argv: string[]): CliOptions {
  let source = '';
  let target = '';
  let limit = 50;
  let dryRun = false;
  let buffyRoot = process.env.BUFFY_ROOT ?? path.resolve(process.cwd(), '../buffy');
  let a3Root = process.cwd();
  let date: string | undefined;
  let note: string | undefined;
  let help = false;
  const positionals: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const valueOf = (flag: string): string => {
      const next = argv[index + 1];
      if (next === undefined) throw new Error(`${flag} needs a value`);
      index += 1;
      return next;
    };
    if (argument === '--help' || argument === '-h') help = true;
    else if (argument === '--dry-run') dryRun = true;
    else if (argument === '--limit') limit = Number(valueOf('--limit'));
    else if (argument.startsWith('--limit=')) limit = Number(argument.slice('--limit='.length));
    else if (argument === '--buffy-root') buffyRoot = valueOf('--buffy-root');
    else if (argument.startsWith('--buffy-root=')) buffyRoot = argument.slice('--buffy-root='.length);
    else if (argument === '--a3-root') a3Root = valueOf('--a3-root');
    else if (argument.startsWith('--a3-root=')) a3Root = argument.slice('--a3-root='.length);
    else if (argument === '--date') date = valueOf('--date');
    else if (argument.startsWith('--date=')) date = argument.slice('--date='.length);
    else if (argument === '--note') note = valueOf('--note');
    else if (argument.startsWith('--note=')) note = argument.slice('--note='.length);
    else if (argument.startsWith('-')) throw new Error(`unknown option: ${argument}`);
    else positionals.push(argument);
  }
  if (positionals.length > 2) throw new Error(`too many positional arguments: ${positionals.join(' ')}`);
  source = positionals[0] ?? '';
  target = positionals[1] ?? '';
  return { a3Root, buffyRoot, source, target, limit, dryRun, date, note, help };
}

function usage(): string {
  return [
    'Usage: npx tsx scripts/move-no-reader-docs.ts <source-folder> <target-folder> [options]',
    '',
    'Moves one batch of old A3-5 no-reader pages into AskKim/buffy.',
    '',
    'Options:',
    '  --limit N          maximum pages to move in this batch (default 50)',
    '  --dry-run          print the move/skip lines without changing any file',
    '  --buffy-root PATH  local AskKim/buffy checkout (default: $BUFFY_ROOT or ../buffy)',
    '  --a3-root PATH     local AskKim/A3-5 checkout (default: current directory)',
    '  --date YYYY-MM-DD  batch date for buffy MOVED_FROM_A3_5.md (default: today UTC)',
    '  --note TEXT       notes cell for the buffy MOVED_FROM_A3_5.md rows',
    '  --help             show this help',
    '',
    'Example:',
    '  npx tsx scripts/move-no-reader-docs.ts docs/agent/state agent/archive/state --buffy-root ../buffy --dry-run',
  ].join('\n');
}

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  try {
    const options = parseArguments(process.argv.slice(2));
    if (options.help) {
      console.log(usage());
    } else {
      if (options.source === '' || options.target === '') throw new Error('source and target folders are required');
      const result = runMoveBatch(options);
      for (const line of result.lines) console.log(line);
      process.exitCode = result.exitCode;
    }
  } catch (error) {
    console.error(`[move-no-reader-docs] ${error instanceof Error ? error.message : String(error)}`);
    console.error(usage());
    process.exitCode = 2;
  }
}
