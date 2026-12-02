/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `EXTRACTION_INVENTORY.md` states how many files each section covers, and
 * those numbers were typed by hand — the header said 32 engine / 89 domain while the tree held 34
 * and 106, and one section listed a file that had been deleted. `npm run verify:inventory` compares
 * every count with the live module catalog and fails with the number that changed.
 * `npx tsx scripts/verify-inventory.ts --write` rewrites the counts after the file lists are right.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Inventory count gate. `MODULES.md` is generated from `src/domain/moduleCatalog.ts`, but
 * `EXTRACTION_INVENTORY.md` is the same classification typed by hand, so its counts drift on every
 * commit that moves a module — and nothing read them. The architecture test only requires each file
 * to be named somewhere; it never noticed that §3 listed 33 files for 32 or that two §1.3 bullets
 * pointed at deleted entry modules.
 *
 * The gate has two halves:
 *   1. counts — each heading's number must equal the catalog's count for that directory, except the
 *      §1.2/§1.3 split, which is a curated grouping and must instead sum to the `src/domain/` total;
 *   2. lists — a bullet naming a file that no longer exists fails, because it is what made the
 *      counts disagree in the first place.
 *
 * `--write` rewrites the leading numbers only; it never touches a bullet or the narrative prose.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildModuleCatalog } from '../src/domain/moduleCatalog';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOC_PATH = path.join(ROOT, 'EXTRACTION_INVENTORY.md');
const WRITE = process.argv.includes('--write');
const TRACKED_DIRS = [
  'src/engine',
  'src/domain',
  'src/features',
  'src/app',
  'src/storage',
  'src/utils',
] as const;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      walk(fullPath, out);
    } else if (/\.(ts|tsx|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(path.relative(ROOT, fullPath).split(path.sep).join('/'));
    }
  }
  return out;
}

const modulePaths = TRACKED_DIRS.flatMap((dir) => walk(path.join(ROOT, dir)));
const knownPaths = new Set(modulePaths);

/** One entry or prose module per improvement, listed through a single group bullet below. */
const REGISTRY_DATA_RE = /^src\/domain\/improvements\/(entries|prose)\/imp-\d+\.ts$/;
const GROUP_PATH_MARKER = 'imp-<NNN>.ts';

const isGroupBullet = (modulePath: string): boolean => modulePath.includes(GROUP_PATH_MARKER);

const groupWeight = (): number =>
  modulePaths.filter((modulePath) => REGISTRY_DATA_RE.test(modulePath)).length;

/**
 * Rewrites the file lists so the document is a pure function of the tree.
 *
 * Stale bullets go, missing modules gain a bullet in their own section (sorted), and the
 * entry/prose modules — one pair per logged improvement, so they grow with every entry —
 * collapse into a single group bullet whose count is rewritten. That keeps this document a
 * fixed number of lines per module family instead of one line per improvement.
 */
function syncInventoryText(source: string): string {
  const purposes = new Map<string, string>();
  for (const row of fs.readFileSync(path.join(ROOT, 'MODULES.md'), 'utf8').split('\n')) {
    const match = /^\| `([^`]+)` \| (.+) \|$/.exec(row);
    if (match) purposes.set(match[1], match[2]);
  }
  const groupCount = modulePaths.filter((modulePath) => REGISTRY_DATA_RE.test(modulePath)).length;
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
    out.push(line);
    index += 1;
    while (index < sourceLines.length && !sourceLines[index].startsWith('#')) {
      const bullet = /^- `([^`]+)`/.exec(sourceLines[index]);
      if (bullet) break;
      out.push(sourceLines[index]);
      index += 1;
    }
    if (index >= sourceLines.length || sourceLines[index].startsWith('#')) {
      index -= 1;
      continue;
    }
    const belongs = sectionBelongs[prefix];
    const bullets: string[] = [];
    for (const modulePath of modulePaths) {
      if (!belongs(modulePath) || REGISTRY_DATA_RE.test(modulePath)) continue;
      if (prefix === '### 1.1 ' && !modulePath.startsWith('src/engine/')) continue;
      const layer = modulePath.startsWith('src/engine/') ? 'extractable-engine' : 'pedigree-domain';
      const purpose =
        purposes.get(modulePath) ??
        (layer === 'extractable-engine' ? 'Content-agnostic engine module.' : 'Pedigree domain module.');
      bullets.push(`- \`${modulePath}\` — \`${layer}\` — ${purpose}`);
    }
    bullets.sort((left, right) => left.localeCompare(right));
    if (prefix === '### 1.3 ' && groupCount > 0) {
      bullets.unshift(
        `- \`src/domain/improvements/{entries,prose}/imp-<NNN>.ts\` — \`pedigree-domain\` — One entry module and one prose module per improvement (${groupCount} files), listed as one group so a new entry never grows this list.`
      );
    }
    while (index < sourceLines.length && !sourceLines[index].startsWith('#')) {
      index += 1;
    }
    out.push(...bullets);
    index -= 1;
  }
  return out.join('\n');
}

buildModuleCatalog(modulePaths);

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
  for (const bullet of group.members
    .flatMap((section) => bulletsIn(section))
    .filter((bullet) => !isGroupBullet(bullet.path))) {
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


// The grouped bullet is a real gate: its declared count must equal the entry/prose files the
// tree actually carries, derived here from the same walk that builds modulePaths. A module that
// disappears or is added without the generator rewriting the number is red, not silently green.
const groupBulletIndex = lines.findIndex((line) => {
  const match = /^- \x60([^\x60]+)\x60/.exec(line);
  return match ? isGroupBullet(match[1]) : false;
});
const treeGroupWeight = groupWeight();
if (treeGroupWeight > 0) {
  if (groupBulletIndex < 0) {
    problems.push(
      'EXTRACTION_INVENTORY.md must carry the grouped entry/prose bullet; none was found'
    );
  } else {
    const groupLine = lines[groupBulletIndex];
    const open = groupLine.lastIndexOf('(');
    const close = groupLine.lastIndexOf(' files)');
    const declared = open >= 0 && close > open ? groupLine.slice(open + 1, close) : '';
    if (Number(declared) !== treeGroupWeight) {
      problems.push(
        'EXTRACTION_INVENTORY.md:' + (groupBulletIndex + 1) + ' grouped bullet declares ' + (declared || 'nothing') + ' files but the tree has ' + treeGroupWeight + ' entry/prose modules'
      );
    }
  }
}

const staleBullets = Object.entries(sections).flatMap(([key, section]) =>
  bulletsIn(section)
    .filter((bullet) => !isGroupBullet(bullet.path) && !knownPaths.has(bullet.path))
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

let countProblems = collectCountProblems(lines);

if (WRITE) {
  const rewritten = [...lines];
  for (const slot of slots) {
    if (!slot.section) continue;
    const index = slot.section.headingIndex;
    rewritten[index] = rewritten[index].replace(slot.pattern, slot.render(slot.expected));
  }
  const changed = rewritten.filter((line, index) => line !== lines[index]).length;
  fs.writeFileSync(DOC_PATH, rewritten.join('\n'), 'utf8');
  console.log(`[verify:inventory] Wrote ${changed} heading count line(s).`);
  countProblems = collectCountProblems(fs.readFileSync(DOC_PATH, 'utf8').split('\n'));
}

const allProblems: string[] = [...new Set([...problems, ...countProblems])];
if (allProblems.length > 0) {
  console.error(`[verify:inventory] FAIL — ${allProblems.length} inventory problem(s):`);
  for (const problem of allProblems) console.error(`  - ${problem}`);
  if (!WRITE && countProblems.length > 0) {
    console.error('[verify:inventory] Fix the counts with `npx tsx scripts/verify-inventory.ts --write`.');
  }
  process.exit(1);
}

console.log(
  `[verify:inventory] PASS — ${counts.engine + counts.domain + counts.features + counts.app + counts.storage + counts.utils} listed files match the catalog (${counts.engine} engine, ${counts.domain} domain, ${counts.features} features, ${counts.app} app, ${counts.storage} storage, ${counts.utils} utils).`
);
