/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds a sentence in the docs, or in a check's own pass line, that promises a
 * file, a command, a link address or a whole screen the tree does not have. On 2026-12-13 three such
 * sentences — the decisions ledger, the `moduleHiderIds` header and the `verify-dev-preview-admin`
 * pass line — promised an Admin "Storage Stress" page that lived only in an unmerged pull request.
 * Nothing noticed until a browser was opened and the page was missing. Run
 * `npm run check:doc-claims`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Documentation claim report (`scripts/check-doc-claims.ts`). Read-only, exits 1 on any claim.
 *
 * It reads two surfaces and asks the same question of both:
 *   - Markdown pages: `docs/**` (minus `docs/archive` and `docs/plans`, which describe work that is
 *     not done yet on purpose) and the top-level `*.md` pages;
 *   - the strings a check reports with: every `console.log(` line under `scripts/` and `src/`, and
 *     the header comment block of each of those files, where the same promises are written down.
 *
 * The four claim shapes, and every skip that keeps a false alarm out, are in
 * `scripts/lib/doc-claims.ts` — that half is pure and its test proves both directions.
 *
 * A path claim is judged against every file a reader can open, an archived one included: the source
 * walk skips `archive/` so archive prose is not read, and that same skip used to make a true claim to
 * an archived page read as a file the tree does not have (`treeFiles` is the wider set).
 *
 * **Not in `scripts/gates.json`, and it should stay out.** A text check cannot tell a real sentence
 * from a quoted one, or from one describing what used to be true. As a gate it would make every
 * landing depend on phrasing, and teach an agent to write less rather than truer. It is a report a
 * person or a chat runs after a sweep, a rename or a deleted screen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../src/domain/deepLinkRoutes';
import { ROUTE_PATH_SLUGS } from '../src/domain/routePaths';
import {
  claimsOnLine,
  normalise,
  saysAbsent,
  renderClaim,
  summary,
  type Claim,
  type World,
} from './lib/doc-claims';

const ROOT = process.cwd();
const TAG = '[check:doc-claims]';
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  'old',
  'import',
  'export',
  'upload',
  'archive',
  'sites',
  '.wrangler',
]);
/**
 * Pages whose names are not claims: a plan and an archived page describe work not done yet, and a
 * page under `docs/specs/` is a plan for the product: the V4 concept set says in its own header that
 * it carries "proposals, not decisions", so the check a proposal names is the one the owner has not
 * built.
 */
const SKIP_PAGES = [/^docs\/plans\//, /^docs\/archive\//, /^docs\/specs\//];
/** The header block of a source file, where a promise is often written. */
const HEADER_LINES = 40;

function walk(directory: string, out: string[] = [], skip: Set<string> = SKIP_DIRS): string[] {
  for (const entry of fs.readdirSync(path.join(ROOT, directory), { withFileTypes: true })) {
    const relative = directory ? `${directory}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (skip.has(entry.name)) continue;
      walk(relative, out, skip);
    } else {
      out.push(relative);
    }
  }
  return out;
}

const files = walk('');
/**
 * Every file a reader can open, an archived page included. The source walk above skips `archive/` so
 * archive prose is never read as a promise; without this wider set the same skip made a true path
 * claim to an archived page fail as if the file were gone.
 */
const treeFiles = walk(
  '',
  [],
  new Set([...SKIP_DIRS].filter((directory) => directory !== 'archive'))
);
const packages = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};

const routeNames = new Set<string>([
  ...DEEP_LINKABLE_ROUTE_NAMES,
  ...Object.values(ROUTE_PATH_SLUGS).filter((slug): slug is string => typeof slug === 'string'),
]);

/**
 * Every line of `src/`, normalised, is the evidence that a named screen is drawn somewhere — minus
 * the lines that say a thing is absent. "The Storage Stress page is not in this tree" must not
 * become the evidence that a Storage Stress page exists.
 */
const srcText = files
  .filter((file) => file.startsWith('src/') && /\.(?:tsx?|md|json)$/.test(file))
  .flatMap((file) =>
    fs
      .readFileSync(path.join(ROOT, file), 'utf8')
      .split('\n')
      .filter((line) => !saysAbsent(line))
  )
  .map(normalise)
  .join(' ');

const world: World = {
  files: new Set(treeFiles),
  baseNames: new Set(treeFiles.map((file) => file.slice(file.lastIndexOf('/') + 1))),
  scripts: new Set(Object.keys(packages.scripts)),
  routeNames,
  srcText,
};

/** A line this report reads, with the number a reader can open it at. */
interface SourceLine {
  number: number;
  text: string;
}

/** The pages and the reporting strings this report reads, in a stable order. */
const sources: { file: string; lines: SourceLine[] }[] = [];
for (const file of files.sort()) {
  if (file.endsWith('.md') && (file.startsWith('docs/') || !file.includes('/'))) {
    if (SKIP_PAGES.some((pattern) => pattern.test(file))) continue;
    const lines = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n');
    // A fenced block is an example — a command written out to copy, a sentence quoted to show what a
    // lie looks like — so it is not a promise the page makes.
    let fenced = false;
    const read = lines.map((text, index) => {
      if (/^\s*(?:```|~~~)/.test(text)) {
        fenced = !fenced;
        return null;
      }
      return fenced ? null : { number: index + 1, text };
    });
    sources.push({ file, lines: read.filter((line): line is SourceLine => line !== null) });
    continue;
  }
  if (!/^(?:scripts|src)\/.*\.tsx?$/.test(file)) continue;
  // A test names fixtures, outputs and renamed paths on purpose; it is not a promise to a reader.
  if (/\/__tests__\/|\.(?:test|spec)\.tsx?$/.test(file)) continue;
  const lines = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n');
  const read = new Set<number>();
  lines.forEach((text, index) => {
    if (index < HEADER_LINES || text.includes('console.log(')) read.add(index);
  });
  sources.push({
    file,
    lines: [...read].sort((left, right) => left - right).map((index) => ({
      number: index + 1,
      text: lines[index],
    })),
  });
}

/** The paragraph or table row a line sits in: consecutive lines with no blank line between them. */
function blocksOf(lines: SourceLine[]): SourceLine[][] {
  const blocks: SourceLine[][] = [];
  let current: SourceLine[] = [];
  for (const line of lines) {
    if (line.text.trim() === '') {
      if (current.length > 0) blocks.push(current);
      current = [];
      continue;
    }
    current.push(line);
  }
  if (current.length > 0) blocks.push(current);
  return blocks;
}

const claims: Claim[] = [];
for (const { file, lines } of sources) {
  for (const block of blocksOf(lines)) {
    const context = block.map((line) => line.text).join(' ');
    for (const { number, text } of block) {
      claims.push(...claimsOnLine(world, file, number, text, context));
    }
  }
}

const result = summary(claims, sources.length);
for (const claim of claims) console.log(`${TAG} ${renderClaim(claim)}`);
console.log(`${TAG} ${result.line}`);
process.exit(result.ok ? 0 : 1);
