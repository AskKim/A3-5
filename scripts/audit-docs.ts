/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints every place the docs have fallen behind the code — a module no README names, a file with no plain-English header, an internal page written for only one audience, or a README pointing at a file that no longer exists — so a documentation sweep starts from a list instead of a search.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Documentation drift report (`npm run audit:docs`, add `--check` to exit 1).
 *
 * Seven read-only checks:
 *   1. a module in a `src/` folder that neither its own README nor an ancestor README names;
 *   2. a code file anywhere without the `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` pair;
 *   3. a `src/**` README or a `docs/**` page missing from `docs/README.md`, or an `npm run verify:*`
 *      / `audit:*` script missing from `scripts/README.md`;
 *   4. a README citing a code file (`ts`, `tsx`, `mjs`, `js`, `kt`, `kts`, `swift`, `sh`, `gradle`,
 *      `html`) that exists nowhere in the repo;
 *   5. a line in the rendered copy (`prompts/**`, `src/app/adminDocs/*.md`) that tells a reader to
 *      push, pin or tag the release — the rule is `src/domain/releaseCopyAudit.ts`;
 *   6. an internal documentation page (Markdown under `docs/`, minus generated, portable, archive, plan
 *      and wake-card files) whose header lacks `PART 1 — FOR HUMANS` or `PART 2 — FOR AI / DEVELOPERS`,
 *      or that puts Part 2 above Part 1;
 *   7. a `Wiring:` head pointer that names a section number `docs/WIRING_GUIDE.md` does not have, or a
 *      README link to that guide that does not resolve (path or `#anchor`).
 *
 * Runs inside `npm run verify` with `--check`, so a new undocumented module, a header-less file, an
 * index omission or a stale citation fails the build instead of waiting for the next sweep. The
 * boot-locked entries are excluded by name, and a folder is legitimately documented by its parent's
 * table, so the check follows the repo's own conventions rather than demanding a README per folder.
 */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { findPushTagInstructions } from '../src/domain/releaseCopyAudit';

const ROOT = process.cwd();
const SKIP_DIRS = new Set([
  'node_modules',
  'packages',
  '.git',
  'dist',
  'coverage',
  '.next',
  'old',
  'import',
  'export',
  'upload',
  'archive',
  // Vendored tesseract.js assets (minified worker + wasm core) copied into `public/ocr/`; they are
  // third-party bundles, so the PART 1 / PART 2 module header cannot apply to them.
  'ocr',
  // Build output staged for the Freebuff Sites upload (`npm run sites:stage`). It is gitignored,
  // regenerated from `dist/`, and holds no source of its own, so it is scanned nowhere else either.
  'sites/public',
  // Wrangler's own bundle/dev scratch space (`sites/.wrangler/`), regenerated on every `wrangler dev`.
  '.wrangler',
]);
/** SHA-256 locked by `BOOT_ENTRY_LOCK_CHECKSUMS`; adding a header would break the lock. */
const BOOT_LOCKED = new Set(['index.html', 'src/main.tsx', 'src/App.tsx']);
// Stylesheets are excluded on purpose: the header convention describes a module's contract, and CSS has none.
const CODE_EXT = /\.(tsx?|mjs|js|kt|kts|swift|sh|gradle|html)$/;
const ELISION =
  /([A-Za-z0-9_.-]*?)(\d+)\.(tsx?)[\s`]{0,12}(?:…|\.\.\.|–|—|~|to)[\s`]{0,12}([A-Za-z0-9_.-]*?)(\d+)\.\3/g;
const MODULE_EXT = /\.tsx?$/;
const TEST_FILE = /\.(?:test|spec)\.tsx?$/;
const CITED = /`([A-Za-z0-9_][\w.-]*\.(?:tsx?|mjs|kt|kts|swift|sh|gradle|html))`/g;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || SKIP_DIRS.has(rel)) continue;
      walk(full, out);
    } else {
      out.push(rel);
    }
  }
  return out;
}

const files = walk(ROOT);
const fileset = new Set(files);
const baseNames = new Set(files.map((file) => path.basename(file)));
if (fs.existsSync(path.join(ROOT, 'packages', 'engine', 'src'))) {
  for (const engineFile of walk('packages/engine/src')) {
    baseNames.add(path.basename(engineFile));
  }
}
const readmes = files.filter((file) => /README\.md$/i.test(file));
const readmeText = new Map(readmes.map((file) => [file, fs.readFileSync(path.join(ROOT, file), 'utf8')]));

/**
 * The pages treated as internal documentation. A generated page is owned by its renderer, the
 * portable skill mirrors are published verbatim outside this repo, archive material is superseded and
 * a plan is claim-managed — a hand edit in any of them is drift, not documentation.
 */
const DOC_AUDIENCE_EXCLUDE = new Set([
  'docs/FULL_SWEEP_SKILL.md',
  'docs/RECEIPTS_SKILL.md',
]);
/**
 * The per-chat wake cards are machine-shaped records, not prose pages: one heading and exactly three
 * single-line fields, enforced by `npm run verify:wake-cards`. The folder's own README stays a docs
 * page; `TEMPLATE.md` and every `<chat-label>.md` card are skipped here like plan files so the card
 * can hold three fields and nothing else.
 */
const WAKE_CARD_HOME = 'docs/agent/team/wake/';
const WAKE_CARD_HOME_README = `${WAKE_CARD_HOME}README.md`;
const docPages = files.filter(
  (file) =>
    file.startsWith('docs/') &&
    file.endsWith('.md') &&
    !file.startsWith('docs/archive/') &&
    !file.startsWith('docs/plans/') &&
    !DOC_AUDIENCE_EXCLUDE.has(file) &&
    (!file.startsWith(WAKE_CARD_HOME) || file === WAKE_CARD_HOME_README)
);

/** The plain-English sentence a module's header carries, if any. */
function hasDualHeader(rel: string): boolean {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n').slice(0, 40).join('\n');
  return text.includes('PART 1 — FOR HUMANS') && text.includes('PART 2 — FOR AI / DEVELOPERS');
}

/**
 * A README may summarise a numbered family as `part-01.ts … part-05.ts`; that names every member.
 * `verify:readmes` expands the same elisions, so the two reports agree on what is documented.
 */
function namedBy(text: string, stem: string): boolean {
  if (text.includes(stem)) return true;
  for (const match of text.matchAll(ELISION)) {
    const [, prefix, rawStart, , prefix2, rawEnd] = match;
    if (prefix !== prefix2) continue;
    const start = Number(rawStart);
    const end = Number(rawEnd);
    if (!Number.isInteger(start) || !Number.isInteger(end)) continue;
    if (end < start || end - start > 50) continue;
    for (let value = start; value <= end; value += 1) {
      if (`${prefix}${String(value).padStart(rawStart.length, '0')}` === stem) return true;
    }
  }
  return false;
}

/** Coverage for a folder's module: its own README or any ancestor's. */
function ancestorText(rel: string): string {
  const parts = rel.split('/').slice(0, -1);
  let text = '';
  for (let depth = parts.length; depth >= 0; depth -= 1) {
    const candidate = [...parts.slice(0, depth), 'README.md'].join('/');
    text += readmeText.get(candidate) ?? '';
  }
  return text;
}

const sections: { title: string; findings: string[] }[] = [];

/** 1. Modules no README names (own README or an ancestor table). */
const unnamed: string[] = [];
for (const file of files) {
  if (!file.startsWith('src/') || !MODULE_EXT.test(file)) continue;
  if (TEST_FILE.test(file) || file.includes('__tests__')) continue;
  const stem = path.basename(file).replace(MODULE_EXT, '');
  if (!namedBy(ancestorText(file), stem)) unnamed.push(file);
}
sections.push({ title: 'modules no README names', findings: unnamed.sort() });

/** 2. Code files without the dual-audience header. */
const headerless: string[] = [];
for (const file of files) {
  if (!CODE_EXT.test(file) || BOOT_LOCKED.has(file)) continue;
  if (TEST_FILE.test(file) || file.includes('__tests__')) continue;
  if (!hasDualHeader(file)) headerless.push(file);
}
sections.push({ title: 'code files without the PART 1 / PART 2 header', findings: headerless.sort() });

/** 3. Index completeness: src READMEs in docs/README.md, gate scripts in scripts/README.md. */
const indexGaps: string[] = [];
const docsIndex = readmeText.get('docs/README.md') ?? '';
for (const readme of readmes.filter((file) => file.startsWith('src/'))) {
  if (!docsIndex.includes(readme)) indexGaps.push(`${readme} missing from docs/README.md`);
}
const gatesIndex = readmeText.get('scripts/README.md') ?? '';
const scripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts as Record<
  string,
  string
>;
for (const name of Object.keys(scripts)) {
  if (!/^(verify|audit|list|regen):/.test(name)) continue;
  if (!gatesIndex.includes(name)) indexGaps.push(`npm run ${name} missing from scripts/README.md`);
}
for (const page of docPages) {
  if (page === 'docs/README.md') continue;
  const relativeToDocs = page.slice('docs/'.length);
  if (!docsIndex.includes(`./${relativeToDocs}`)) {
    indexGaps.push(`${page} missing from docs/README.md`);
  }
}
sections.push({ title: 'index gaps', findings: indexGaps.sort() });

/** 4. Stale citations: a README naming a code file the repo does not own. */
const stale: string[] = [];
for (const [readme, text] of readmeText) {
  for (const match of text.matchAll(CITED)) {
    const cited = match[1];
    const at = match.index ?? 0;
    if (text.slice(Math.max(0, at - 2), at) === '*.') continue;
    if (TEST_FILE.test(cited)) continue;
    if (!baseNames.has(cited) && !fileset.has(cited)) stale.push(`${readme} cites ${cited}`);
  }
}
sections.push({ title: 'stale README citations', findings: [...new Set(stale)].sort() });

/**
 * Rendered copy: the rule itself lives in `src/domain/releaseCopyAudit.ts`, which is pure so a unit
 * test can prove it fails on an instruction and passes on a warning. This block only walks the two
 * surfaces the app renders — `prompts/**` (built into `dist/prompts-manifest.json` and listed by the
 * Prompts screen) and `src/app/adminDocs/*.md` (imported with `?raw` into the Admin chunk) — and
 * hands their text to that scanner.
 */
const RELEASE_COPY_SCOPES = ['prompts', 'src/app/adminDocs'];
const renderedFiles: string[] = [];
const collectRendered = (relative: string): void => {
  const absolute = path.join(ROOT, relative);
  if (!fs.existsSync(absolute)) return;
  if (fs.statSync(absolute).isFile()) {
    if (relative.endsWith('.md')) renderedFiles.push(relative);
    return;
  }
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    collectRendered(path.join(relative, entry.name));
  }
};
for (const scope of RELEASE_COPY_SCOPES) collectRendered(scope);

const pushTag = findPushTagInstructions(
  renderedFiles.map((file) => ({
    path: file,
    text: fs.readFileSync(path.join(ROOT, file), 'utf8'),
  }))
).map((finding) => `${finding.path}:${finding.line} — ${finding.why}: "${finding.excerpt}"`);
sections.push({
  title: `rendered copy telling a reader to push a tag (${renderedFiles.length} files)`,
  findings: [...new Set(pushTag)].sort(),
});

/**
 * Buffy copy drift (warn-only): the three team pages under src/app/adminDocs/team/ are copied
 * from AskKim/buffy. They are fetched from buffy's main branch and compared by sha256. A mismatch
 * is reported but never fails the run, because buffy moves most days and a hard stop would block
 * every landing. Buffy source: https://raw.githubusercontent.com/AskKim/buffy/main/<path>; chosen
 * because audit-docs.ts has no existing git/network helper, and fetch + raw URL needs no dependency.
 */
const BUFFY_COPIES = [
  { copy: 'src/app/adminDocs/team/STATE_OF_PLAY.md', buffy: 'agent/team/STATE_OF_PLAY.md' },
  { copy: 'src/app/adminDocs/team/OWNERSHIP.md', buffy: 'agent/team/OWNERSHIP.md' },
  { copy: 'src/app/adminDocs/team/LANDED.md', buffy: 'agent/team/LANDED.md' },
];
const buffyDrift = [];
try {
  for (const item of BUFFY_COPIES) {
    const response = await fetch('https://raw.githubusercontent.com/AskKim/buffy/main/' + item.buffy, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const buffyText = await response.text();
    const copyHash = createHash('sha256').update(fs.readFileSync(path.join(ROOT, item.copy))).digest('hex');
    const buffyHash = createHash('sha256').update(buffyText).digest('hex');
    if (copyHash !== buffyHash) {
      buffyDrift.push(item.copy + ' ' + copyHash.slice(0, 8) + ' vs ' + buffyHash.slice(0, 8) + ' copy differs from buffy, re-copy before release');
    }
  }
} catch {
  console.log('[audit:docs] WARN — buffy copy compare skipped (network unreachable)');
}
if (buffyDrift.length > 0) {
  console.log('[audit:docs] ' + buffyDrift.length + ' — buffy copy drift (warn-only):');
  for (const line of buffyDrift) console.log('  - ' + line);
}

/** 6. Documentation pages carrying both halves, with Part 1 first. */
const PART1_DOC = /^#{2,3} PART 1 — FOR HUMANS\b/m;
const PART2_DOC = /^#{2,3} PART 2 — FOR AI \/ DEVELOPERS\b/m;
const singleAudience: string[] = [];
for (const page of docPages) {
  const text = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const part1 = text.search(PART1_DOC);
  const part2 = text.search(PART2_DOC);
  if (part1 === -1 || part2 === -1) {
    const missing = part1 === -1 ? 'PART 1 — FOR HUMANS' : 'PART 2 — FOR AI / DEVELOPERS';
    singleAudience.push(`${page} is missing ${missing}`);
  } else if (part1 > part2) {
    singleAudience.push(`${page} has Part 2 above Part 1; the plain-English half must come first`);
  }
}
sections.push({
  title: `documentation pages without both halves (${docPages.length} pages)`,
  findings: singleAudience.sort(),
});

/** 7. Wiring guide: pointers name real sections, and README links to it resolve. */
const WIRING_GUIDE = 'docs/WIRING_GUIDE.md';
const wiringText = fileset.has(WIRING_GUIDE)
  ? fs.readFileSync(path.join(ROOT, WIRING_GUIDE), 'utf8')
  : '';
const wiringSections = new Set<string>();
const wiringSlugs = new Set<string>();
const slugify = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
for (const match of wiringText.matchAll(/^#{2,3}\s+(.+)$/gm)) {
  const heading = match[1].trim();
  const number = /^(\d+)\.\s/.exec(heading);
  if (number) wiringSections.add(number[1]);
  wiringSlugs.add(slugify(heading));
}
const wiringFindings: string[] = [];
const SECTION = /§\s*(\d+)/g;
for (const file of files) {
  if (!CODE_EXT.test(file)) continue;
  const head = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n').slice(0, 40).join('\n');
  for (const line of head.split('\n')) {
    if (!line.includes('Wiring:') || !line.includes(WIRING_GUIDE)) continue;
    for (const match of line.matchAll(SECTION)) {
      if (!wiringSections.has(match[1])) {
        wiringFindings.push(`${file} points at § ${match[1]}, which ${WIRING_GUIDE} does not define`);
      }
    }
  }
}
const MARKDOWN_LINK = /\]\(([^)\s]+)\)/g;
for (const [readme, text] of readmeText) {
  for (const match of text.matchAll(MARKDOWN_LINK)) {
    const target = match[1];
    if (!target.includes('WIRING_GUIDE') || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    const [rawPath, anchor] = target.split('#');
    const resolved = path
      .relative(ROOT, path.resolve(ROOT, path.dirname(readme), rawPath || WIRING_GUIDE))
      .split(path.sep)
      .join('/');
    if (!fileset.has(resolved)) {
      wiringFindings.push(`${readme} links ${target}, which does not resolve`);
      continue;
    }
    if (resolved === WIRING_GUIDE && anchor && !wiringSlugs.has(anchor)) {
      wiringFindings.push(`${readme} links ${target}, but ${WIRING_GUIDE} has no such heading`);
    }
  }
}
sections.push({
  title: `wiring-guide references (${wiringSections.size} sections)`,
  findings: [...new Set(wiringFindings)].sort(),
});

let total = 0;
for (const { title, findings } of sections) {
  total += findings.length;
  if (findings.length === 0) {
    console.log(`[audit:docs] OK — ${title}`);
    continue;
  }
  console.log(`[audit:docs] ${findings.length} — ${title}:`);
  for (const finding of findings) console.log(`  - ${finding}`);
}
console.log(`[audit:docs] ${files.length} files scanned, ${readmes.length} README(s), ${total} finding(s).`);

if (process.argv.includes('--check') && total > 0) process.exit(1);
