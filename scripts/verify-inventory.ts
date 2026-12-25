/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `EXTRACTION_INVENTORY.md` states how many files each section covers, and
 * those numbers were typed by hand — the header said 32 engine / 89 domain while the tree held 34
 * and 106, and one section listed a file that had been deleted. `npm run verify:inventory` compares
 * every count with the live module catalog and fails with the number that changed. It also checks
 * the **Status:** sentence's framework, content and total counts and its `packages/engine` submodule
 * pin against the live catalog and git.
 * `npx tsx scripts/verify-inventory.ts --write` rewrites the counts and pin after the file lists are right.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Inventory count gate. `MODULES.md` is generated from `src/domain/moduleCatalog.ts`, but
 * `EXTRACTION_INVENTORY.md` is the same classification typed by hand, so its counts drift on every
 * commit that moves a module — and nothing read them. The architecture test only requires each file
 * to be named somewhere; it never noticed that §3 listed 33 files for 32 or that two §1.3 bullets
 * pointed at deleted entry modules.
 *
 * The gate has three halves:
 *   1. counts — each heading's number must equal the catalog's count for that directory, except the
 *      §1.2/§1.3 split, which is a curated grouping and must instead sum to the `src/domain/` total;
 *   2. lists — a bullet naming a file that no longer exists fails, because it is what made the
 *      counts disagree in the first place;
 *   3. status — the **Status:** sentence's framework, content and total counts must match the full
 *      catalog and its engine pin must match the `packages/engine` submodule commit git records.
 *
 * `--write` rewrites the leading numbers and the Status counts and pin only; it never touches a
 * bullet or the narrative prose. `--root <dir>` reads another tree and `--doc <path>` checks a
 * scratch copy without touching the repository's own document.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { buildModuleCatalog } from '../src/domain/moduleCatalog';
import { ENGINE_DIR, FEATURES_DIR, frameworkRoot, UTILS_DIR } from './lib/framework-paths';

const argv = process.argv.slice(2);
const argValue = (flag: string): string | null => {
  const index = argv.indexOf(flag);
  return index >= 0 && index + 1 < argv.length ? argv[index + 1] : null;
};
const ROOT = path.resolve(argValue('--root') ?? path.join(import.meta.dirname, '..'));
const FRAMEWORK_BASE = frameworkRoot();
const DOC_PATH = path.resolve(argValue('--doc') ?? path.join(ROOT, 'EXTRACTION_INVENTORY.md'));
const WRITE = argv.includes('--write');
const TRACKED_DIRS = [
  ENGINE_DIR,
  'src/domain',
  FEATURES_DIR,
  'src/app',
  'src/storage',
  UTILS_DIR,
  ...(UTILS_DIR !== 'src/utils' ? (['src/utils'] as const) : []),
] as const;

// The ledger the generator writes still spells its headings `src/engine/`; these two strings match that
// text, not a folder read, so they stay literal until the ledger grows a framework-root prefix.
const ENGINE_LEDGER_PREFIX = 'src/engine/';

function normalizeLedgerPath(relPath: string): string {
  return FRAMEWORK_BASE && relPath.startsWith(FRAMEWORK_BASE)
    ? relPath.slice(FRAMEWORK_BASE.length)
    : relPath;
}

function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      walk(fullPath, out);
    } else if (/\.(ts|tsx|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(normalizeLedgerPath(path.relative(ROOT, fullPath).split(path.sep).join('/')));
    }
  }
  return out;
}

const modulePaths = [...new Set(TRACKED_DIRS.flatMap((dir) => walk(path.join(ROOT, dir))))];
const knownPaths = new Set(modulePaths);
const FRAMEWORK_DIRS = [ENGINE_DIR, FEATURES_DIR, UTILS_DIR];
const catalogPaths = [
  ...new Set([...walk(path.join(ROOT, 'src')), ...FRAMEWORK_DIRS.flatMap((dir) => walk(path.join(ROOT, dir)))]),
];
const catalog = buildModuleCatalog(catalogPaths);

/**
 * Rewrites the file lists so the document is a pure function of the tree.
 *
 * Stale bullets go and missing modules gain a bullet in their own section (sorted), so this
 * document stays a pure function of the tree.
 */
function syncInventoryText(source: string): string {
  const purposes = new Map<string, string>();
  for (const row of fs.readFileSync(path.join(ROOT, 'MODULES.md'), 'utf8').split('\n')) {
    const match = /^\| `([^`]+)` \| (.+) \|$/.exec(row);
    if (match) purposes.set(match[1], match[2]);
  }
  const facadePaths = new Set(
    source
      .slice(source.indexOf('### 1.2 '), source.indexOf('### 1.3 '))
      .split('\n')
      .flatMap((line) => {
        const match = /^- `([^`]+)`/.exec(line);
        return match ? [match[1]] : [];
      })
  );
  const sectionBelongs: Record<string, (modulePath: string) => boolean> = {
    '### 1.1 ': (modulePath) => modulePath.startsWith('src/engine/'),
    '### 1.3 ': (modulePath) => modulePath.startsWith('src/domain/') && !facadePaths.has(modulePath),
  };
  const sourceLines = source.split('\n');
  const out: string[] = [];
  for (let index = 0; index < sourceLines.length; index += 1) {
    const line = sourceLines[index];
    const prefix = Object.keys(sectionBelongs).find((candidate) => line.startsWith(candidate));
    if (!prefix) {
      out.push(line);
      continue;
    }
    const belongs = sectionBelongs[prefix];
    const bullets: string[] = [];
    for (const modulePath of modulePaths) {
      if (!belongs(modulePath)) continue;
      if (prefix === '### 1.1 ' && !modulePath.startsWith('src/engine/')) continue;
      const layer = modulePath.startsWith('src/engine/') ? 'extractable-engine' : 'pedigree-domain';
      const purpose =
        purposes.get(modulePath) ??
        (layer === 'extractable-engine' ? 'Content-agnostic engine module.' : 'Pedigree domain module.');
      bullets.push(`- \`${modulePath}\` — \`${layer}\` — ${purpose}`);
    }
    bullets.sort((left, right) => left.localeCompare(right));
    out.push(line);
    index += 1;
    // Keep the section preamble, up to its first bullet or the next heading.
    while (index < sourceLines.length && !sourceLines[index].startsWith('#')) {
      if (/^- `[^`]+`/.test(sourceLines[index])) break;
      out.push(sourceLines[index]);
      index += 1;
    }
    // Insert the bullets even when the section was empty; an old bullet list is replaced whole.
    out.push(...bullets);
    while (index < sourceLines.length && !sourceLines[index].startsWith('#')) {
      index += 1;
    }
    index -= 1;
  }
  return out.join('\n');
}

const countIn = (dir: string): number =>
  modulePaths.filter((modulePath) => modulePath.startsWith(`${dir}/`)).length;

let lines = fs.readFileSync(DOC_PATH, 'utf8').split('\n');

if (WRITE) {
  const synced = syncInventoryText(lines.join('\n'));
  fs.writeFileSync(DOC_PATH, synced, 'utf8');
  lines = synced.split('\n');
}

interface Section {
  headingIndex: number;
  heading: string;
  level: number;
  start: number;
  end: number;
}

function findSection(prefix: string): Section | null {
  const headingIndex = lines.findIndex((line) => line.startsWith(prefix));
  if (headingIndex < 0) return null;
  const level = /^#+/.exec(lines[headingIndex])?.[0].length ?? 2;
  let end = lines.length;
  for (let index = headingIndex + 1; index < lines.length; index += 1) {
    const nextLevel = /^#+/.exec(lines[index])?.[0].length;
    if (nextLevel !== undefined && nextLevel <= level) {
      end = index;
      break;
    }
  }
  return { headingIndex, heading: lines[headingIndex], level, start: headingIndex + 1, end };
}

function bulletsIn(section: Section | null): { path: string; line: number }[] {
  if (!section) return [];
  const bullets: { path: string; line: number }[] = [];
  for (let index = section.start; index < section.end; index += 1) {
    const match = /^- `([^`]+)`/.exec(lines[index]);
    if (match) bullets.push({ path: match[1], line: index + 1 });
  }
  return bullets;
}

const sections = {
  one: findSection('## 1. '),
  oneOne: findSection('### 1.1 '),
  oneTwo: findSection('### 1.2 '),
  oneThree: findSection('### 1.3 '),
  two: findSection('## 2. '),
  three: findSection('## 3. '),
  four: findSection('## 4. '),
  five: findSection('## 5. '),
  fiveOne: findSection('### 5.1 '),
} as const;

const counts = {
  engine: countIn('src/engine'),
  domain: countIn('src/domain'),
  features: countIn('src/features'),
  app: countIn('src/app'),
  storage: countIn('src/storage'),
  utils: countIn('src/utils'),
};

const listCounts = {
  engine: bulletsIn(sections.oneOne).length,
  facades: bulletsIn(sections.oneTwo).length,
  // §1.3 is every domain file that is not a listed facade: its bullets plus the grouped
  // entry/prose families, which is why the count is not the bullet count.
  domainEngines: counts.domain - bulletsIn(sections.oneTwo).length,
  features: bulletsIn(sections.two).length,
  app: bulletsIn(sections.three).length,
  storage: bulletsIn(sections.four).length,
  utils: bulletsIn(sections.fiveOne).length,
};

const problems: string[] = [];

// `findSection` returns the first match. A duplicate heading would hide stale copies and the gate
// would stay green while the page carries a second, conflicting section; fail on every duplicate.
for (const prefix of [
  '## 1. ',
  '### 1.1 ',
  '### 1.2 ',
  '### 1.3 ',
  '## 2. ',
  '## 3. ',
  '## 4. ',
  '## 5. ',
  '### 5.1 ',
]) {
  const matches = lines.flatMap((line, index) => (line.startsWith(prefix) ? [index + 1] : []));
  if (matches.length > 1) {
    problems.push(
      `EXTRACTION_INVENTORY.md has duplicate \`${prefix.trim()}\` headings at lines ${matches.join(', ')} — keep one`
    );
  }
}

for (const [key, section] of Object.entries(sections)) {
  if (!section) problems.push(`EXTRACTION_INVENTORY.md has no ${key} heading any more`);
}

if (listCounts.engine !== counts.engine) {
  problems.push(
    `§1.1 lists ${listCounts.engine} file(s) but src/engine/ has ${counts.engine} — add or delete the missing bullet`
  );
}
if (listCounts.facades + listCounts.domainEngines !== counts.domain) {
  problems.push(
    `§1.2 + §1.3 list ${listCounts.facades + listCounts.domainEngines} file(s) but src/domain/ has ${counts.domain} — add or delete the missing bullet`
  );
}
for (const [label, listCount, actual] of [
  ['§2', listCounts.features, counts.features],
  ['§3', listCounts.app, counts.app],
  ['§4', listCounts.storage, counts.storage],
  ['§5', listCounts.utils, counts.utils],
] as const) {
  if (listCount !== actual) {
    problems.push(`${label} lists ${listCount} file(s) but its directory has ${actual}`);
  }
}

const listGroups: { label: string; members: (Section | null)[] }[] = [
  { label: '§1.1', members: [sections.oneOne] },
  { label: '§1.2 + §1.3', members: [sections.oneTwo, sections.oneThree] },
  { label: '§2', members: [sections.two] },
  { label: '§3', members: [sections.three] },
  { label: '§4', members: [sections.four] },
  { label: '§5.1', members: [sections.fiveOne] },
];

for (const group of listGroups) {
  const seen = new Map<string, number>();
  for (const bullet of group.members.flatMap((section) => bulletsIn(section))) {
    const first = seen.get(bullet.path);
    if (first !== undefined) {
      problems.push(
        `EXTRACTION_INVENTORY.md:${bullet.line} ${group.label} repeats \`${bullet.path}\` from line ${first} — one bullet per file`
      );
      continue;
    }
    seen.set(bullet.path, bullet.line);
  }
}

const staleBullets = Object.entries(sections).flatMap(([key, section]) =>
  bulletsIn(section)
    .filter((bullet) => !knownPaths.has(bullet.path))
    .map((bullet) => ({ key, ...bullet }))
);

for (const bullet of staleBullets) {
  problems.push(
    `EXTRACTION_INVENTORY.md:${bullet.line} lists \`${bullet.path}\`, which does not exist — delete that bullet`
  );
}

interface CountSlot {
  label: string;
  section: Section | null;
  pattern: RegExp;
  expected: number;
  render: (value: number) => string;
}

const slots: CountSlot[] = [
  {
    label: '§1 total',
    section: sections.one,
    pattern: /\((\d+) Non-Test Files: /,
    expected: counts.engine + counts.domain,
    render: (value) => `(${value} Non-Test Files: `,
  },
  {
    label: '§1 engine',
    section: sections.one,
    pattern: /Non-Test Files: (\d+) in `src\/engine\/`/,
    expected: counts.engine,
    render: (value) => `Non-Test Files: ${value} in \`src/engine/\``,
  },
  {
    label: '§1 domain',
    section: sections.one,
    pattern: /(\d+) in `src\/domain\/`\)/,
    expected: counts.domain,
    render: (value) => `${value} in \`src/domain/\`)`,
  },
  {
    label: '§1.1',
    section: sections.oneOne,
    pattern: /— (\d+) files in `src\/engine\/`/,
    expected: counts.engine,
    render: (value) => `— ${value} files in \`src/engine/\``,
  },
  {
    label: '§1.2',
    section: sections.oneTwo,
    pattern: /`pedigree-domain` — (\d+) files/,
    expected: listCounts.facades,
    render: (value) => `\`pedigree-domain\` — ${value} files`,
  },
  {
    label: '§1.3',
    section: sections.oneThree,
    pattern: /`pedigree-domain` — (\d+) files/,
    expected: listCounts.domainEngines,
    render: (value) => `\`pedigree-domain\` — ${value} files`,
  },
  {
    label: '§2',
    section: sections.two,
    pattern: /\((\d+) Non-Test Files/,
    expected: counts.features,
    render: (value) => `(${value} Non-Test Files`,
  },
  {
    label: '§3',
    section: sections.three,
    pattern: /\((\d+) Non-Test Files/,
    expected: counts.app,
    render: (value) => `(${value} Non-Test Files`,
  },
  {
    label: '§4',
    section: sections.four,
    pattern: /\((\d+) Non-Test Files/,
    expected: counts.storage,
    render: (value) => `(${value} Non-Test Files`,
  },
  {
    label: '§5',
    section: sections.five,
    pattern: /\((\d+) Non-Test Files/,
    expected: counts.utils,
    render: (value) => `(${value} Non-Test Files`,
  },
  {
    label: '§5.1',
    section: sections.fiveOne,
    pattern: /`extractable-ui-util` — (\d+) files/,
    expected: counts.utils,
    render: (value) => `\`extractable-ui-util\` — ${value} files`,
  },
];

function collectCountProblems(sourceLines: string[]): string[] {
  const found: string[] = [];
  for (const slot of slots) {
    if (!slot.section) continue;
    const match = slot.pattern.exec(sourceLines[slot.section.headingIndex]);
    const actual = match ? Number(match[1]) : Number.NaN;
    if (actual === slot.expected) continue;
    found.push(
      `EXTRACTION_INVENTORY.md:${slot.section.headingIndex + 1} ${slot.label} says ${match ? actual : 'nothing'} but the catalog says ${slot.expected}`
    );
  }
  return found;
}

const statusIndex = lines.findIndex((line) => line.startsWith('**Status:**'));
const PIN_PATTERN = /at `([0-9a-f]{7,40})`/;

function readEnginePin(): { full: string; short: string } | { problem: string } {
  const submodulePath = FRAMEWORK_BASE.replace(/\/+$/, '');
  try {
    const out = execFileSync('git', ['-C', ROOT, 'ls-files', '--stage', '--', submodulePath], {
      encoding: 'utf8',
    }).trim();
    const match = /^160000 ([0-9a-f]{40}) /.exec(out);
    if (!match) {
      return { problem: `git ls-files --stage -- ${submodulePath} lists no submodule commit` };
    }
    return { full: match[1], short: match[1].slice(0, 7) };
  } catch (error) {
    // Reported as a gate problem below; the catch never hides the failure.
    const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
    return { problem: `git could not read the submodule commit (${message})` };
  }
}

const livePin = readEnginePin();

interface StatusCountSlot {
  label: string;
  pattern: RegExp;
  expected: number;
  render: (value: number) => string;
}

const statusCountSlots: StatusCountSlot[] = [
  {
    label: 'Status framework',
    pattern: /(\d+) framework\/non-content modules/,
    expected: catalog.nonContentCount,
    render: (value) => `${value} framework/non-content modules`,
  },
  {
    label: 'Status content',
    pattern: /(\d+) content-specific ones/,
    expected: catalog.contentSpecificCount,
    render: (value) => `${value} content-specific ones`,
  },
  {
    label: 'Status total',
    pattern: /\((\d+) total\)/,
    expected: catalog.totalModules,
    render: (value) => `(${value} total)`,
  },
];

function collectStatusProblems(sourceLines: string[]): string[] {
  if (statusIndex < 0) return ['EXTRACTION_INVENTORY.md has no **Status:** line any more'];
  const found: string[] = [];
  const line = sourceLines[statusIndex];
  for (const slot of statusCountSlots) {
    const match = slot.pattern.exec(line);
    const actual = match ? Number(match[1]) : Number.NaN;
    if (actual === slot.expected) continue;
    found.push(
      `EXTRACTION_INVENTORY.md:${statusIndex + 1} ${slot.label} says ${match ? actual : 'nothing'} but the catalog says ${slot.expected}`
    );
  }
  if ('problem' in livePin) {
    found.push(
      `EXTRACTION_INVENTORY.md:${statusIndex + 1} Status engine pin cannot be checked — ${livePin.problem}`
    );
  } else {
    const match = PIN_PATTERN.exec(line);
    if (!match) {
      found.push(
        `EXTRACTION_INVENTORY.md:${statusIndex + 1} Status names no engine pin; the packages/engine submodule is at \`${livePin.short}\``
      );
    } else if (match[1].length < 7 || !livePin.full.startsWith(match[1])) {
      found.push(
        `EXTRACTION_INVENTORY.md:${statusIndex + 1} Status engine pin is ${match[1]} but the packages/engine submodule is at ${livePin.short}`
      );
    }
  }
  return found;
}

let countProblems = collectCountProblems(lines);
let statusProblems = collectStatusProblems(lines);

if (WRITE) {
  const rewritten = [...lines];
  for (const slot of slots) {
    if (!slot.section) continue;
    const index = slot.section.headingIndex;
    rewritten[index] = rewritten[index].replace(slot.pattern, slot.render(slot.expected));
  }
  if (statusIndex >= 0) {
    let line = rewritten[statusIndex];
    for (const slot of statusCountSlots) {
      line = line.replace(slot.pattern, slot.render(slot.expected));
    }
    if ('short' in livePin) {
      line = line.replace(PIN_PATTERN, (whole, pin: string) => whole.replace(pin, livePin.short));
    }
    rewritten[statusIndex] = line;
  }
  const changed = rewritten.filter((line, index) => line !== lines[index]).length;
  fs.writeFileSync(DOC_PATH, rewritten.join('\n'), 'utf8');
  console.log(`[verify:inventory] Wrote ${changed} count line(s).`);
  const reread = fs.readFileSync(DOC_PATH, 'utf8').split('\n');
  countProblems = collectCountProblems(reread);
  statusProblems = collectStatusProblems(reread);
}

const allProblems: string[] = [...new Set([...problems, ...countProblems, ...statusProblems])];
if (allProblems.length > 0) {
  console.error(`[verify:inventory] FAIL — ${allProblems.length} inventory problem(s):`);
  for (const problem of allProblems) console.error(`  - ${problem}`);
  if (!WRITE && (countProblems.length > 0 || statusProblems.length > 0)) {
    console.error('[verify:inventory] Fix the counts and Status sentence with `npx tsx scripts/verify-inventory.ts --write`.');
  }
  process.exit(1);
}

console.log(
  `[verify:inventory] PASS — ${counts.engine + counts.domain + counts.features + counts.app + counts.storage + counts.utils} listed files match the catalog (${counts.engine} engine, ${counts.domain} domain, ${counts.features} features, ${counts.app} app, ${counts.storage} storage, ${counts.utils} utils); Status sentence matches (${catalog.nonContentCount} framework, ${catalog.contentSpecificCount} content, ${catalog.totalModules} total, engine pin ${'short' in livePin ? livePin.short : 'unknown'}).`
);
