#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A3-5 keeps only docs pages another platform AI needs or something in the repo
 * reads. This check fails when a page under `docs/` is not named on the short live list at
 * `docs/agent/LIVE_DOCS.txt`. The failure names the page, says whether any rule, check, test, poll
 * or live reader was found, and says why it is not listed. A made-up page with no reader fails; the
 * same page passes once it is listed or deleted. Run it with `npm run verify:live-docs`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Live-docs guard (`scripts/verify-live-docs.ts`) for the 2026-12-19 no-reader-docs plan (Tier 3)
 * and decision `2026-12-19-only-what-an-ai-platform-needs-stays` in `docs/decisions/decisions.json`.
 *
 * Read-only and text-only: walks `docs/**\/*.md`, reads one plain list file, and scans the rule,
 * check, test, prompt, workflow, wire/ask/wake and app files for references to an unlisted page.
 * The list file is the allowlist; the scan only gives the failure a truthful reason. No file is
 * moved, written or bundled. `--root <dir>` reads another tree for a deliberate-failure proof.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const LIST_FILE = 'docs/agent/LIVE_DOCS.txt';

interface LiveListEntry {
  path: string;
  reason: string;
  line: number;
}

interface LiveDocsResult {
  docsPages: number;
  listed: number;
  pending: number;
  failures: string[];
  listProblems: string[];
}

/** The running Tier 2 move still has to take these pages out; tolerate them while its audit stays. */
const TIER2_AUDIT = 'docs/agent/findings/docs-no-reader-2026-12-19.md';
const POST_AUDIT_TIER2_PAGES = new Set([
  'docs/agent/findings/docs-no-reader-2026-12-19.md',
]);

/**
 * Pages named in the 2026-12-19 no-reader audit table, plus the state/findings pages added after it.
 * All are still waiting on the running Tier 2 move. The allowance ends when the audit page leaves:
 * a page that comes back after that fails instead of slipping through a permanent exception.
 */
function pendingTier2Pages(root: string, pages: Set<string>): Set<string> {
  const pending = new Set<string>();
  const auditPath = path.join(root, ...TIER2_AUDIT.split('/'));
  if (!fs.existsSync(auditPath)) return pending;
  const auditText = fs.readFileSync(auditPath, 'utf8');
  const audited = new Set<string>();
  for (const match of auditText.matchAll(/^\| `(docs\/[^`]+\.md)` \|/gm)) audited.add(match[1]);
  let tracked: Set<string> | null = null;
  try {
    const output = execFileSync('git', ['-C', root, 'ls-files', '--', 'docs'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    tracked = new Set(output.split(/\r?\n/).filter((line) => line !== ''));
  } catch (error) {
    if (fs.existsSync(path.join(root, '.git'))) {
      throw new Error(
        `[verify:live-docs] could not read tracked docs with git ls-files in ${root}; refusing to treat tracked pages as pending: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
    tracked = null;
  }
  for (const page of pages) {
    if (tracked !== null) {
      const inMoveTarget =
        page.startsWith('docs/agent/state/') ||
        page.startsWith('docs/agent/findings/');
      if (tracked.has(page) && (inMoveTarget || POST_AUDIT_TIER2_PAGES.has(page))) pending.add(page);
    } else if (audited.has(page) || POST_AUDIT_TIER2_PAGES.has(page)) {
      pending.add(page);
    }
  }
  return pending;
}

const toPosix = (value: string): string => value.split(path.sep).join('/');

const walkFiles = (root: string, relativeDir: string, extensions: string[]): string[] => {
  const found: string[] = [];
  const absoluteDir = path.join(root, ...relativeDir.split('/'));
  if (!fs.existsSync(absoluteDir)) return found;
  const walk = (dir: string, relative: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const absolute = path.join(dir, entry.name);
      const rel = relative === '' ? entry.name : `${relative}/${entry.name}`;
      if (entry.isDirectory()) {
        if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist') continue;
        walk(absolute, rel);
      } else if (entry.isFile() && extensions.some((extension) => entry.name.endsWith(extension))) {
        found.push(rel);
      }
    }
  };
  walk(absoluteDir, relativeDir);
  return found;
};

const fileTextCache = new Map<string, string>();
const read = (root: string, relative: string): string => {
  const file = path.join(root, ...relative.split('/'));
  const cached = fileTextCache.get(file);
  if (cached !== undefined) return cached;
  const text = fs.readFileSync(file, 'utf8');
  fileTextCache.set(file, text);
  return text;
};

/** Remove comments outside strings so a filename in a comment is not counted as a reader. */
const withoutComments = (text: string): string => {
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
};

/** Files that mention a docs path in a note or exemption list without reading it. */
const NON_READER_FILES = new Set([
  'scripts/measure.ts',
  'scripts/check-generated-files.ts',
  'scripts/verify-landing-tree.ts',
  'src/domain/__tests__/moveNoReaderDocs.test.ts',
]);

const stripComments = (file: string, text: string): string =>
  /\.(ts|tsx|js|jsx|mjs|sh)$/.test(file) ? withoutComments(text) : text;

/** Parse `docs/<path>.md — <why it stays>` lines; blank lines and `#` comments are ignored. */
function parseLiveList(text: string): { entries: Map<string, LiveListEntry>; problems: string[] } {
  const entries = new Map<string, LiveListEntry>();
  const problems: string[] = [];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index].trim();
    if (raw === '' || raw.startsWith('#')) continue;
    const match = /^(?:-\s+)?`?(docs\/[^`\s]+\.md)`?\s+(?:—|--|-)\s+(.+)$/.exec(raw);
    if (!match) {
      problems.push(`${LIST_FILE}:${index + 1}: expected "docs/<path>.md — <why it stays>"`);
      continue;
    }
    const page = match[1];
    const reason = match[2].trim();
    if (reason === '') {
      problems.push(`${LIST_FILE}:${index + 1}: ${page} has no reason after the dash`);
      continue;
    }
    if (entries.has(page)) {
      problems.push(`${LIST_FILE}:${index + 1}: ${page} is listed more than once`);
      continue;
    }
    entries.set(page, { path: page, reason, line: index + 1 });
  }
  return { entries, problems };
}

const markdownReferences = (text: string, source: string, pages: Set<string>): string[] => {
  const found = new Set<string>();
  const addToken = (rawToken: string): void => {
    const token = rawToken.split('#')[0].split('?')[0].trim();
    if (token === '' || /^[a-z][a-z0-9+.-]*:/i.test(token) || token.includes('<') || token.includes('*')) return;
    let decoded = token;
    try {
      decoded = decodeURIComponent(token);
    } catch {
      // Keep the raw token when it is not valid percent-encoding.
    }
    const candidates = decoded.startsWith('docs/')
      ? [path.posix.normalize(decoded)]
      : [path.posix.normalize(path.posix.join(path.posix.dirname(source), decoded))];
    for (const candidate of candidates) {
      if (pages.has(candidate)) found.add(candidate);
    }
  };
  for (const match of text.matchAll(/\]\(([^)\s]+)(?:\s+[^)]*)?\)/g)) addToken(match[1]);
  for (const match of text.matchAll(/`([^`\s]+\.md)(?:#[^`\s]*)?`/g)) addToken(match[1]);
  for (const page of pages) {
    if (text.includes(page)) found.add(page);
  }
  return [...found];
};

/** Find any rule, check, test, poll or live reader that names each page. */
function findReaders(root: string, pages: Set<string>): Map<string, string> {
  const evidence = new Map<string, string>();
  const add = (page: string, reason: string): void => {
    if (pages.has(page) && !evidence.has(page)) evidence.set(page, reason);
  };

  const ruleSources: { file: string; kind: 'rule' | 'poll' }[] = [];
  for (const file of ['AGENTS.md', 'GEMINI.md', 'FREEBUFF.md', 'CLAUDE.md', 'prompts/master_system_prompt.md']) {
    if (fs.existsSync(path.join(root, file))) ruleSources.push({ file, kind: 'rule' });
  }
  for (const file of walkFiles(root, 'docs/agent/rules', ['.md'])) {
    ruleSources.push({
      file,
      kind: file === 'docs/agent/rules/READING_CYCLE.md' || file === 'docs/agent/rules/AGENT_READING_MAP.md' ? 'poll' : 'rule',
    });
  }
  for (const file of walkFiles(root, 'docs/agent/platforms', ['.md'])) ruleSources.push({ file, kind: 'rule' });
  for (const name of ['README.md', 'ASK.md', 'HANDS_OFF.md']) {
    const file = `docs/agent/team/${name}`;
    if (fs.existsSync(path.join(root, ...file.split('/')))) ruleSources.push({ file, kind: 'rule' });
  }
  for (const file of walkFiles(root, 'prompts', ['.md'])) ruleSources.push({ file, kind: 'rule' });
  for (const { file, kind } of ruleSources) {
    const text = read(root, file);
    for (const page of markdownReferences(text, file, pages)) add(page, `${kind} ${file}`);
  }

  const checkFiles = [
    ...walkFiles(root, 'scripts', ['.ts', '.tsx', '.js', '.mjs', '.sh']).filter(
      (file) => file !== 'scripts/verify-live-docs.ts'
    ),
    ...walkFiles(root, '.github/workflows', ['.yml', '.yaml']),
    ...(fs.existsSync(path.join(root, 'package.json')) ? ['package.json'] : []),
  ];
  for (const file of checkFiles) {
    if (NON_READER_FILES.has(file)) continue;
    const text = stripComments(file, read(root, file));
    for (const page of pages) {
      if (text.includes(page)) add(page, `check ${file}`);
    }
  }

  const testFiles = [
    ...walkFiles(root, 'src', ['.test.ts', '.test.tsx', '.spec.ts', '.spec.tsx']),
  ];
  for (const file of testFiles) {
    if (NON_READER_FILES.has(file)) continue;
    const text = stripComments(file, read(root, file));
    for (const page of pages) {
      if (text.includes(page)) add(page, `test ${file}`);
    }
  }

  const liveFiles = [
    ...walkFiles(root, 'src', ['.ts', '.tsx', '.js', '.jsx', '.mjs']).filter(
      (file) => !/\.(test|spec)\.[cm]?[jt]sx?$/.test(file) && !file.includes('/__tests__/')
    ),
  ];
  for (const file of liveFiles) {
    if (NON_READER_FILES.has(file)) continue;
    const text = stripComments(file, read(root, file));
    for (const page of pages) {
      if (text.includes(page)) add(page, `live reader ${file}`);
    }
  }

  for (const page of pages) {
    if (evidence.has(page)) continue;
    if (page.startsWith('docs/agent/team/wire/')) add(page, 'check verify:wire / verify:wire-index');
    else if (page.startsWith('docs/agent/team/ask/')) add(page, 'check verify:ask / verify:ask-index');
    else if (page.startsWith('docs/agent/team/wake/')) add(page, 'check verify:wake-cards');
    else if (page.startsWith('docs/agent/platforms/')) add(page, 'check verify:agent-config');
    else if (page.startsWith('docs/knowledge/')) add(page, 'check verify:knowledge-base (scripts/knowledge-base.ts CHAPTERS)');
    else if (page === 'docs/fixtures/import-samples/README.md') add(page, 'check verify:fixtures');
  }
  return evidence;
}

function checkLiveDocs(root: string): LiveDocsResult {
  const docsPages = walkFiles(root, 'docs', ['.md']);
  const pages = new Set(docsPages);
  const listPath = path.join(root, ...LIST_FILE.split('/'));
  if (!fs.existsSync(listPath)) {
    return {
      docsPages: docsPages.length,
      listed: 0,
      pending: 0,
      failures: [],
      listProblems: [`${LIST_FILE} is missing; the live list is the one place a docs page says why it stays.`],
    };
  }
  const { entries, problems } = parseLiveList(fs.readFileSync(listPath, 'utf8'));
  const readers = findReaders(root, pages);
  const pendingPages = pendingTier2Pages(root, pages);
  const failures: string[] = [];
  let pending = 0;
  for (const page of docsPages) {
    if (entries.has(page)) continue;
    if (pendingPages.has(page)) {
      pending += 1;
      continue;
    }
    const reader = readers.get(page);
    if (reader) {
      failures.push(
        `${page}: has a reader (${reader}) but is not named in ${LIST_FILE}. Add its line with that reader.`
      );
    } else {
      failures.push(
        `${page}: has no reader and is not named in ${LIST_FILE}. Move it to AskKim/buffy, or add a justified line saying why it stays.`
      );
    }
  }
  return { docsPages: docsPages.length, listed: entries.size, pending, failures, listProblems: problems };
}

function rootArgument(): string {
  const index = process.argv.indexOf('--root');
  if (index === -1) return process.cwd();
  const named = process.argv[index + 1] ?? '';
  return named === '' ? process.cwd() : path.resolve(process.cwd(), named);
}

function main(): void {
  const root = rootArgument();
  const result = checkLiveDocs(root);
  if (result.listProblems.length > 0 || result.failures.length > 0) {
    for (const problem of result.listProblems) console.error(`[verify:live-docs] FAIL ${problem}`);
    for (const failure of result.failures) console.error(`[verify:live-docs] FAIL ${failure}`);
    console.error(
      `[verify:live-docs] FAIL — ${result.failures.length} unlisted docs page(s) and ` +
        `${result.listProblems.length} list problem(s). The live list is ${LIST_FILE}.`
    );
    process.exit(1);
  }
  console.log(
    `[verify:live-docs] PASS — ${result.docsPages} docs page(s) under docs/ are named on ` +
      `${LIST_FILE} (${result.listed} line(s))` +
      (result.pending > 0
        ? `, and ${result.pending} page(s) still waiting on the running Tier 2 move;`
        : ';') +
      ' no Buffy-only page came back.'
  );
}

main();
