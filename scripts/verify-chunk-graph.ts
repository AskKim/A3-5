/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Catches two built code chunks that import each other, which only breaks the app in production.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-output chunk graph check (`npm run verify:chunks`).
 *
 * Two chunks that import each other leave one side undefined at initialisation. Dev never shows
 * it — Vite serves modules individually — and a chunk split shipped exactly this bug once
 * (parts chunk <-> facade chunk, "not iterable" the moment the panel opened).
 *
 * Cycles that already exist in the bundle graph are frozen in `scripts/chunk-cycle-allowlist.json`
 * (a ratchet, same idea as `layer-allowlist.json`): new cycles fail, and entries that no longer
 * occur must be removed. Keys use chunk base names, so a content hash change does not churn them.
 *
 * A build with modules hidden is a projection of that graph, not a different one: a dropped screen
 * takes the chunks only it imported with it, so a frozen cycle can stop being reported and a longer
 * frozen cycle can collapse into a shorter report of the same violation. Hiding a module therefore
 * allows a cycle to change only when every one of its members already sits together inside a frozen
 * entry, and allows an entry to go stale; a cycle naming a chunk the allowlist has never seen fails
 * in every build. Re-record with `--write-allowlist` from an all-active build once the hidden set
 * settles.
 *
 * The same run pins hard budgets in `scripts/chunk-budget.json`, measured from the build in front of
 * it: total chunk count, total static edges, the largest single chunk, the precache set (`dist/sw.js`,
 * entries and on-disk bytes), and the boot closure — everything reachable through static imports from
 * the entry chunk — as an explicit allowlist plus a byte ceiling. Growth past a budget fails; a boot
 * chunk that appears without the list being declared fails, because a new boot chunk is the
 * regression this ratchet exists to catch. A boot chunk that disappears fails too — unless a module
 * is hidden: a hidden-module release legitimately boots less, so removals warn (re-record with
 * `--write-budget` when the hidden set settles) while the all-active budget stays exact. A budget
 * left far behind the build warns so it gets tightened. Re-measure deliberately with `npm run
 * verify:chunks -- --write-budget` after reading the diff, and test an alternative budget with
 * `--budget <path>`.
 *
 * TWO BUILDS (`devPreview` in the budget): the keeper build — the live site, CI, a local build —
 * reads the numbers at the top of the file, and they are never edited to fit the owner's dev preview.
 * That preview ships the Admin cluster the release omits, so its lazy chunks move its totals; it is
 * measured once into the `devPreview` block, read only when `isDevPreviewRepo()` proves this build is
 * that preview, and it never gives the release more room. What it does not get is a bigger boot: the
 * boot chunk count, the boot allowlist and the keeper boot size still apply, plus the one allowance
 * written beside the number — the measured cost of the Admin screens' icons and their five lazy route
 * entries on the phone. A new boot chunk fails in both builds. Re-record that block on its own with
 * `npm run verify:chunks -- --write-dev-preview-budget` from a dev preview build of **the deploy's own
 * base** (`npx vite build --base /<repo>/`, the tree `verify:bundle-budget` builds): it writes the five
 * `devPreview` totals and nothing else, and refuses any build that is not the dev preview or whose
 * base is not the deploy's, so a keeper ceiling can never be re-recorded by the command that records
 * the preview's numbers, and a root-base build cannot record a precache the deploy never measures.
 *
 * DATA CHUNKS (`dataChunks` in the budget): the prompt corpus is prose data, not code. Every
 * markdown file under `/prompts/` is read by `scripts/vite-plugin-prompts-prose.ts`, gzipped into one
 * payload, and inflated by the Prompts Directory screen, so `prompts-prose` holds it. Counting that
 * as code made the largest-chunk and precache ceilings track
 * prompt prose: each prompt addition needed a measured raise, which turned two guardrails into a
 * rubber stamp. Chunks named there (base names, hash stripped) are excluded from `largestChunkKiB`
 * and `precacheKiB` and get their own ceiling instead, so data growth is still bounded and visible
 * while a code regression is what `largestChunkKiB` and `precacheKiB` report. Every data chunk's
 * size ceiling is **derived** from the source that renders into it, and so is the aggregate
 * precache ceiling (the sum of those ceilings over the chunks actually precached);
 * `dataPrecacheKiB` is a record of the measurement (`DATA_CHUNK_SOURCE_RATIOS`), because a ceiling
 * that has to be raised by hand for every prompt is a rubber stamp, not a ratchet. The
 * `dataChunkKiB` value in `chunk-budget.json` is therefore a record of the last measurement, not the
 * cap. The chunk stays precached on purpose: dropping it broke first-offline-open (IMP-088).
 */
import fs from 'node:fs';
import path from 'node:path';
import { HIDDEN_MODULE_IDS } from '../src/app/moduleHiderIds.ts';
import {
  devPreviewCaps,
  recordDevPreviewBudget,
  type BudgetCaps,
} from './lib/chunk-budget-dev-preview.ts';
import { isDevPreviewRepo, resolveBuiltBase } from './siteIdentity.ts';
import { previewBase, repositoryName } from './verify-bundle-budget.ts';
import { classifyCycles, shortenedCycleWarning, staleEntryWarning } from './chunk-cycle-rules.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS = path.join(ROOT, 'dist', 'assets');
const ALLOWLIST = path.join(ROOT, 'scripts', 'chunk-cycle-allowlist.json');

function argumentValue(flag: string): string | null {
  const index = process.argv.indexOf(flag);
  if (index === -1) return null;
  const value = process.argv[index + 1];
  return value && !value.startsWith('--') ? value : null;
}

const BUDGET = path.resolve(
  ROOT,
  argumentValue('--budget') ?? path.join('scripts', 'chunk-budget.json')
);

if (!fs.existsSync(ASSETS)) {
  console.error('[verify:chunks] FAIL — no dist/assets. Run `npm run build` first.');
  process.exit(1);
}

const files = fs
  .readdirSync(ASSETS)
  .filter((f) => f.endsWith('.js'))
  .sort();

/** Warn (never fail) when the bundles predate the source they came from: a stale dist proves nothing. */
const newestMtime = (dir: string) => {
  let newest = 0;
  for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    newest = Math.max(newest, fs.statSync(path.join(entry.parentPath, entry.name)).mtimeMs);
  }
  return newest;
};
if (newestMtime(ASSETS) < newestMtime(path.join(ROOT, 'src'))) {
  console.warn('[verify:chunks] WARNING — dist/assets is older than src/; rebuild before trusting this result.');
}

/** Static `import ... from './x.js'` and side-effect `import './x.js'`. Dynamic `import()` is lazy by design. */
const STATIC_IMPORT_RE = /\bimport\s*(?:[\w*{}\s,$]+?\s*from\s*)?["'](\.\/[^"']+\.js)["']/g;

const baseName = (file: string) => file.replace(/-[A-Za-z0-9_-]{8}\.js$/, '');

const edges = new Map<string, string[]>();
for (const file of files) {
  const text = fs.readFileSync(path.join(ASSETS, file), 'utf8');
  const targets = new Set<string>();
  for (const match of text.matchAll(STATIC_IMPORT_RE)) targets.add(path.basename(match[1]));
  edges.set(file, [...targets].filter((t) => files.includes(t)));
}

const cycles: string[][] = [];
const state = new Map<string, 'visiting' | 'done'>();

for (const start of files) {
  if (state.get(start)) continue;
  const stack: Array<{ node: string; next: number }> = [{ node: start, next: 0 }];
  const trail: string[] = [start];
  state.set(start, 'visiting');

  while (stack.length) {
    const frame = stack[stack.length - 1];
    const neighbours = edges.get(frame.node) ?? [];
    if (frame.next >= neighbours.length) {
      state.set(frame.node, 'done');
      stack.pop();
      trail.pop();
      continue;
    }
    const target = neighbours[frame.next];
    frame.next += 1;
    const seen = state.get(target);
    if (seen === 'visiting') {
      const at = trail.indexOf(target);
      cycles.push([...trail.slice(at === -1 ? 0 : at), target]);
      continue;
    }
    if (seen === 'done') continue;
    state.set(target, 'visiting');
    trail.push(target);
    stack.push({ node: target, next: 0 });
  }
}

/** Order-independent key: the set of chunk names involved, hashes stripped. */
const keyOf = (cycle: string[]) =>
  [...new Set(cycle.map(baseName))].sort().join(' <-> ');

const found = new Map<string, string[]>();
for (const cycle of cycles) found.set(keyOf(cycle), cycle);

const edgeCount = [...edges.values()].reduce((sum, list) => sum + list.length, 0);
console.log(
  `[verify:chunks] ${files.length} chunks, ${edgeCount} static edges, ${found.size} distinct cycle(s)`
);

if (process.argv.includes('--write-allowlist')) {
  if (process.env.A35_BASELINE_WRITE !== '1') {
    console.error('[verify:chunks] FAIL — baseline was not rewritten: --write-allowlist requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
    process.exit(1);
  }
  fs.writeFileSync(ALLOWLIST, `${JSON.stringify([...found.keys()].sort(), null, 2)}\n`);
  console.log(`[verify:chunks] Wrote ${found.size} baseline cycle(s) to scripts/chunk-cycle-allowlist.json`);
  process.exit(0);
}

const allowlist = new Set<string>(
  fs.existsSync(ALLOWLIST) ? (JSON.parse(fs.readFileSync(ALLOWLIST, 'utf8')) as string[]) : []
);

const fresh = [...found.keys()].filter((key) => !allowlist.has(key)).sort();
const stale = [...allowlist].filter((key) => !found.has(key)).sort();

// The rule lives in `./chunk-cycle-rules.ts`, where a unit test pins it: a hidden build may report a
// frozen cycle in a shorter form, but never one that joins chunks no frozen entry holds together, and
// an all-active build keeps the exact ratchet. This file only prints the verdict.
const cycleOutcome = classifyCycles({
  fresh,
  stale,
  allowlist: [...allowlist],
  hiddenModuleIds: HIDDEN_MODULE_IDS,
});

if (cycleOutcome.failures.length > 0) {
  console.error(`[verify:chunks] FAIL — ${cycleOutcome.failures.length} new circular static chunk import(s):`);
  for (const key of cycleOutcome.failures) {
    console.error(`  + ${key}`);
    console.error(`    path: ${(found.get(key) ?? []).join(' -> ')}`);
  }
  console.error(
    '[verify:chunks] Group the cycle members into one manualChunks rule in vite.config.ts rather than allowlisting it.'
  );
}
for (const key of cycleOutcome.shortened) {
  console.warn(`[verify:chunks] WARNING — ${shortenedCycleWarning(key, HIDDEN_MODULE_IDS)}`);
}
if (cycleOutcome.staleFailures.length > 0) {
  console.error(`[verify:chunks] FAIL — ${cycleOutcome.staleFailures.length} stale allowlist entr(ies); remove them:`);
  for (const key of cycleOutcome.staleFailures) console.error(`  - ${key}`);
}
for (const key of cycleOutcome.staleAllowed) {
  console.warn(`[verify:chunks] WARNING — ${staleEntryWarning(key, HIDDEN_MODULE_IDS)}`);
}
const cycleFailures = cycleOutcome.failureCount;

/** ---------- Hard budgets: chunk count, edges, largest chunk, precache, boot closure ---------- */

interface ChunkBudget {
  chunkCount: number;
  staticEdges: number;
  largestChunkKiB: number;
  precacheEntries: number;
  precacheKiB: number;
  /** Base names (hash stripped) of chunks whose bytes are data, not code; see the header. */
  dataChunks?: string[];
  dataChunkKiB?: number;
  dataPrecacheKiB?: number;
  boot: { maxChunks: number; maxKiB: number; chunks: string[] };
  /**
   * The owner's dev preview build, measured separately: it ships the Admin cluster the release omits.
   *
   * These numbers are read only when `isDevPreviewRepo()` says this build is that preview — the same
   * proof that compiles `MODULE_STATUS.admin` as `active`. A keeper build never reads them, so they
   * cannot become the release's budget. `bootAllowanceKiB` is the one piece of extra boot the dev
   * direction may take, and the boot chunk count stays the keeper's: the allowlist below is enforced
   * unchanged in both builds, because a new boot chunk is the regression this ratchet exists for.
   */
  devPreview?: {
    reason: string;
    /** The deliberate position: at its edge, keeper unchanged, the next change finds its own room. */
    margin?: string;
    chunkCount: number;
    staticEdges: number;
    largestChunkKiB: number;
    precacheEntries: number;
    precacheKiB: number;
    bootAllowanceKiB: number;
  };
}

const readBudget = (): ChunkBudget | null =>
  fs.existsSync(BUDGET) ? (JSON.parse(fs.readFileSync(BUDGET, 'utf8')) as ChunkBudget) : null;
const budgetBefore = readBudget();
/** True when the dist/ in front of this gate was built as the owner's dev preview. */
const devPreviewBuild = isDevPreviewRepo();
const dataChunkNames = budgetBefore?.dataChunks ?? [];
const isDataChunk = (file: string): boolean =>
  dataChunkNames.some((name) => baseName(file).startsWith(name));

const toKiB = (bytes: number) => Math.ceil(bytes / 1024);

/**
 * Every data-chunk ceiling is derived from the source that renders into it, never re-pinned per
 * file. `prompts-prose` holds a base64 gzip payload: gzip sees the whole corpus and returns about
 * 0.33 of the markdown, and base64 adds a third again, so the ratio is 0.5 — a per-file change still
 * moves source and chunk together, and the margin covers gzip's own variance. A bundler change is
 * the only reason to re-derive a ratio, and that is one edit here instead of a
 * `chunk-budget.json` raise per prompt.
 */
const DATA_CHUNK_SOURCE_RATIOS: Record<string, number> = {
  'prompts-prose': 0.5,
};
const PROMPTS_SOURCE_DIR = path.join(ROOT, 'prompts');

function sourceBytes(dir: string, extension: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(extension)) continue;
    if (entry.name.endsWith(`.test${extension}`)) continue;
    if (entry.parentPath.split(path.sep).includes('__tests__')) continue;
    total += fs.statSync(path.join(entry.parentPath, entry.name)).size;
  }
  return total;
}

const promptsSourceTotal = sourceBytes(PROMPTS_SOURCE_DIR, '.md');
const dataChunkSourceTotals: Record<string, number> = {
  'prompts-prose': promptsSourceTotal,
};

interface DataChunkCeiling {
  sourceKiB: number;
  ceilingKiB: number;
  ratio: number;
}

const dataChunkCeilings: Record<string, DataChunkCeiling> = Object.fromEntries(
  Object.entries(DATA_CHUNK_SOURCE_RATIOS).map(([name, ratio]) => {
    const sourceTotal = dataChunkSourceTotals[name] ?? 0;
    return [
      name,
      {
        sourceKiB: toKiB(sourceTotal),
        ceilingKiB: Math.ceil((sourceTotal * ratio) / 1024),
        ratio,
      },
    ];
  })
);

const sizes = new Map<string, number>();
for (const file of files) sizes.set(file, fs.statSync(path.join(ASSETS, file)).size);
const bytesInChunks = (predicate: (file: string) => boolean): number =>
  [...sizes.entries()]
    .filter(([file]) => predicate(file))
    .reduce((sum, [, bytes]) => sum + bytes, 0);
const dataBytes = bytesInChunks((file) => isDataChunk(file));
const dataChunkBytes = (name: string): number => bytesInChunks((file) => baseName(file).startsWith(name));
const dataChunkSummary = (): string =>
  dataChunkNames
    .map((name) => {
      const ceiling = dataChunkCeilings[name];
      const cap = ceiling ? `${ceiling.ceilingKiB} KiB derived ceiling` : 'no derived ceiling';
      return `${name} ${toKiB(dataChunkBytes(name))} KiB of ${cap}`;
    })
    .join(', ') || 'none';
const largest = [...sizes.entries()]
  .filter(([file]) => !isDataChunk(file))
  .sort((a, b) => b[1] - a[1])[0] ?? ['none', 0];

/** Everything the entry chunk pulls in statically: the bytes paid before the first paint. */
const entry = files.find((file) => baseName(file) === 'index');
const bootFiles = new Set<string>();
if (entry) {
  const queue: string[] = [entry];
  bootFiles.add(entry);
  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const next of edges.get(current) ?? []) {
      if (bootFiles.has(next)) continue;
      bootFiles.add(next);
      queue.push(next);
    }
  }
}
const bootChunks = [...bootFiles].map(baseName).sort();
const bootBytes = [...bootFiles].reduce((sum, file) => sum + (sizes.get(file) ?? 0), 0);

const SW_PATH = path.join(ROOT, 'dist', 'sw.js');
const precacheUrls: string[] = fs.existsSync(SW_PATH)
  ? [...fs.readFileSync(SW_PATH, 'utf8').matchAll(/"url":"([^"]+)"/g)].map((match) => match[1])
  : [];
/**
 * Resolves a precache URL against the files on disk, base-independently: the Pages deploy builds
 * with `--base=/<repo>/`, so a URL there may carry a prefix the file does not. A full relative path
 * is tried first (density variants of one icon share a base name, so a base name alone would count
 * the wrong file), then the path with its first segment dropped, and only a base name that is
 * unique in the tree as a last resort.
 */
const DIST = path.join(ROOT, 'dist');
const sizeByRelative = new Map<string, number>();
const sizeByBaseName = new Map<string, number | 'ambiguous'>();
for (const entry of fs.readdirSync(DIST, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const full = path.join(entry.parentPath, entry.name);
  const relative = path.relative(DIST, full).split(path.sep).join('/');
  const size = fs.statSync(full).size;
  sizeByRelative.set(relative, size);
  const base = path.basename(relative);
  sizeByBaseName.set(base, sizeByBaseName.has(base) ? 'ambiguous' : size);
}

function resolvePrecacheSize(url: string): number | null {
  const clean = url.replace(/^\.?\//, '');
  const direct = sizeByRelative.get(clean);
  if (direct !== undefined) return direct;
  const withoutBase = clean.split('/').slice(1).join('/');
  if (withoutBase) {
    const stripped = sizeByRelative.get(withoutBase);
    if (stripped !== undefined) return stripped;
  }
  const byBase = sizeByBaseName.get(path.basename(clean));
  return typeof byBase === 'number' ? byBase : null;
}

const precacheMissing: string[] = [];
const precacheUrlName = (url: string) => path.basename(url);
/** Resolved size per precache URL, so a failure can name the file that grew, not just the total. */
const precacheFileSizes = new Map<string, number>();
let precacheBytes = 0;
let dataPrecacheBytes = 0;
/** Data chunks that actually appear in the precache, so the aggregate ceiling can be derived. */
const precachedDataChunkNames = new Set<string>();
for (const url of precacheUrls) {
  const size = resolvePrecacheSize(url);
  if (size === null) {
    precacheMissing.push(url);
    continue;
  }
  precacheFileSizes.set(url, size);
  if (isDataChunk(precacheUrlName(url))) {
    dataPrecacheBytes += size;
    precachedDataChunkNames.add(baseName(precacheUrlName(url)));
  } else precacheBytes += size;
}

const measured: ChunkBudget = {
  chunkCount: files.length,
  staticEdges: edgeCount,
  largestChunkKiB: toKiB(largest[1]),
  precacheEntries: precacheUrls.length,
  precacheKiB: toKiB(precacheBytes),
  dataChunks: dataChunkNames,
  dataChunkKiB: toKiB(dataBytes),
  dataPrecacheKiB: toKiB(dataPrecacheBytes),
  boot: { maxChunks: bootChunks.length, maxKiB: toKiB(bootBytes), chunks: bootChunks },
};

const existingBudget = (): unknown =>
  fs.existsSync(BUDGET) ? (JSON.parse(fs.readFileSync(BUDGET, 'utf8')) as unknown) : null;

if (process.argv.includes('--write-budget') && devPreviewBuild) {
  console.error(
    '[verify:chunks] REFUSED — this is the dev preview build, and `--write-budget` records the keeper numbers. Build the keeper direction (no DEV_PAGES_REPO) and re-record there; the dev preview has its own block in chunk-budget.json, written by `--write-dev-preview-budget`.'
  );
  process.exit(1);
}

if (process.argv.includes('--write-budget')) {
  if (process.env.A35_BASELINE_WRITE !== '1') {
    console.error('[verify:chunks] FAIL — baseline was not rewritten: --write-budget requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
    process.exit(1);
  }
  // The keeper direction records the keeper numbers and never touches the `devPreview` block: that
  // block belongs to the preview's own measurement, and this build cannot see it.
  const current = existingBudget();
  const devPreviewBlock =
    typeof current === 'object' && current !== null && 'devPreview' in current
      ? (current as { devPreview?: ChunkBudget['devPreview'] }).devPreview
      : undefined;
  const next: ChunkBudget = devPreviewBlock ? { ...measured, devPreview: devPreviewBlock } : measured;
  fs.writeFileSync(BUDGET, `${JSON.stringify(next, null, 2)}\n`);
  console.log(
    `[verify:chunks] Wrote the measured keeper budgets to ${path.relative(ROOT, BUDGET)}${devPreviewBlock ? ' (the `devPreview` block is kept as recorded)' : ''}`
  );
  console.log(
    `[verify:chunks] Data chunks: ${dataChunkSummary()}; each ceiling is derived from its own source, so a prompt addition edits nothing here`
  );
  process.exit(cycleFailures > 0 ? 1 : 0);
}

// The dev preview's five totals, on their own. The pure helper in `lib/chunk-budget-dev-preview.ts`
// does the writing and every refusal: not the dev preview build, no block, no reason or allowance, a
// measured value that is not a whole count, or a change outside `devPreview`.
/** `<url>` entries in `dist/sitemap.xml`; `-1` when the file cannot be read. */
function sitemapUrlCount(): number {
  try {
    const xml = fs.readFileSync(path.join(ROOT, 'dist', 'sitemap.xml'), 'utf8');
    return (xml.match(/<url>/g) ?? []).length;
  } catch {
    // A dist with no sitemap cannot prove its direction; `-1` is the answer the recorder refuses on.
    return -1;
  }
}

if (process.argv.includes('--write-dev-preview-budget')) {
  if (process.env.A35_BASELINE_WRITE !== '1') {
    console.error('[verify:chunks] FAIL — baseline was not rewritten: --write-dev-preview-budget requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
    process.exit(1);
  }
  try {
    const next = recordDevPreviewBudget(
      existingBudget(),
      {
        chunkCount: measured.chunkCount,
        staticEdges: measured.staticEdges,
        largestChunkKiB: measured.largestChunkKiB,
        precacheEntries: measured.precacheEntries,
        precacheKiB: measured.precacheKiB,
      },
      {
        devPreviewBuild,
        // The base this dist was built for, from its own canonical, against the base the deploy uses.
        builtBase: resolveBuiltBase(path.join(ROOT, 'dist')) ?? '/',
        deployBase: previewBase(repositoryName()),
        // The identity empties the sitemap, so the artifact proves which direction built it. The
        // environment at record time cannot: `dist/` may be older than this shell.
        distSitemapUrls: sitemapUrlCount(),
      }
    );
    fs.writeFileSync(BUDGET, `${JSON.stringify(next, null, 2)}\n`);
    console.log(
      `[verify:chunks] Wrote only the \`devPreview\` totals to ${path.relative(ROOT, BUDGET)}: ${measured.chunkCount} chunks, ${measured.staticEdges} edges, largest ${measured.largestChunkKiB} KiB, precache ${measured.precacheEntries} / ${measured.precacheKiB} KiB. The keeper numbers, \`boot\` and the block's reason and allowance are unchanged.`
    );
  } catch (error) {
    console.error(`[verify:chunks] ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
  process.exit(cycleFailures > 0 ? 1 : 0);
}

const budgetFailures: string[] = [];
const budgetWarnings: string[] = [];
/** Set when this build was judged against the dev preview block, for the closing message. */
let devCaps: BudgetCaps | null = null;

// A file listed twice is not a size problem, it is a broken install: Workbox rejects a manifest
// with conflicting entries, the worker never finishes installing, and every cold offline open
// answers 404 while every budget line still reads green. The 2026-12-11 icon duplication did
// exactly that, so the list is checked for repeats, not just counted.
const duplicatePrecacheUrls = [
  ...new Set(precacheUrls.filter((url, index) => precacheUrls.indexOf(url) !== index)),
];
if (duplicatePrecacheUrls.length > 0) {
  budgetFailures.push(
    `precache lists ${duplicatePrecacheUrls.length} file(s) twice (${duplicatePrecacheUrls.slice(0, 3).join(', ')}) — Workbox refuses a manifest with conflicting entries, so the install never finishes and every offline open fails`
  );
}

if (!fs.existsSync(BUDGET)) {
  budgetFailures.push(`missing ${path.relative(ROOT, BUDGET)}; run \`npm run verify:chunks -- --write-budget\``);
} else {
  const budget = budgetBefore ?? (JSON.parse(fs.readFileSync(BUDGET, 'utf8')) as ChunkBudget);

  /**
   * The caps this build is judged against.
   *
   * A keeper build reads the keeper numbers. The dev preview build reads its own measured totals,
   * because it ships the Admin cluster the release drops — and it still reads the KEEPER boot chunk
   * count, the keeper boot allowlist and the keeper boot size plus the allowance written beside
   * them. That allowance is not headroom for the release: it is the measured cost of the Admin
   * screens' icons and their five lazy route entries on the one build that shows them, and a keeper
   * build never reads it.
   */
  const devPreview = budget.devPreview;
  let caps: BudgetCaps;
  try {
    caps = devPreviewCaps(budget, devPreviewBuild);
  } catch (error) {
    // A dev preview build with no block still gets a verdict: it fails, judged against the keeper
    // numbers, rather than crashing the gate with no line naming the cause.
    budgetFailures.push(error instanceof Error ? error.message : String(error));
    caps = devPreviewCaps(budget, false);
  }
  const bootKiBCap = caps.bootMaxKiB;
  if (caps.devPreview && devPreview) {
    devCaps = caps;
    console.log(
      `[verify:chunks] dev preview budget — ${caps.chunkCount} chunks, ${caps.staticEdges} edges, ` +
        `${caps.precacheEntries} precache entries / ${caps.precacheKiB} KiB; boot stays ${caps.bootMaxChunks} chunks and ` +
        `${budget.boot.maxKiB} KiB + ${caps.allowanceKiB} KiB allowance: ${devPreview.reason}`
    );
    if (caps.margin) console.log(`[verify:chunks] dev preview margin — ${caps.margin}`);
  }

  const ceiling = (
    label: string,
    measuredValue: number,
    cap: number,
    unit: string,
    biggest?: string
  ): void => {
    if (!Number.isFinite(cap) || cap <= 0) {
      budgetFailures.push(`${label}: budget is not a positive number (${String(cap)})`);
      return;
    }
    // `biggest` names the file inside the set that carries the most bytes: a total that grew is
    // only actionable once the reader knows what grew, and the train's quarantine line has room for
    // exactly one line — this is the one that answers "where do I look"
    const detail = biggest ? ` — biggest file: ${biggest}` : '';
    if (measuredValue > cap) {
      budgetFailures.push(`${label}: ${measuredValue}${unit} exceeds the ${cap}${unit} budget${detail}`);
      return;
    }
    if (measuredValue < cap * 0.95) {
      budgetWarnings.push(
        `${label}: ${measuredValue}${unit} is well under the ${cap}${unit} budget — tighten it with --write-budget`
      );
    }
  };

  ceiling('chunk count', measured.chunkCount, caps.chunkCount, '');
  ceiling('static edges', measured.staticEdges, caps.staticEdges, '');
  ceiling(
    `largest chunk (${largest[0]})`,
    measured.largestChunkKiB,
    caps.largestChunkKiB,
    'KiB',
    `${largest[0]} (${toKiB(largest[1])} KiB)`
  );
  ceiling('precache entries', measured.precacheEntries, caps.precacheEntries, '');
  const biggestPrecache = [...precacheFileSizes.entries()]
    .filter(([url]) => !isDataChunk(precacheUrlName(url)))
    .sort((a, b) => b[1] - a[1])[0];
  ceiling(
    'precache size',
    measured.precacheKiB,
    caps.precacheKiB,
    'KiB',
    biggestPrecache ? `${path.basename(biggestPrecache[0])} (${toKiB(biggestPrecache[1])} KiB)` : undefined
  );
  // Derived, not pinned: every data chunk sits under a ceiling taken from the source that renders
  // into it, so a ledger entry edits nothing here — see DATA_CHUNK_SOURCE_RATIOS. A declared data
  // chunk with no derived ceiling fails rather than slipping back into the code budgets.
  for (const name of dataChunkNames) {
    const derived = dataChunkCeilings[name];
    if (!derived) {
      budgetFailures.push(
        `data chunk ${name} has no derived ceiling — declare it in DATA_CHUNK_SOURCE_RATIOS instead of counting it as code`
      );
      continue;
    }
    const chunkKiB = toKiB(dataChunkBytes(name));
    if (chunkKiB > derived.ceilingKiB) {
      budgetFailures.push(
        `data chunk ${name}: ${chunkKiB}KiB exceeds the ${derived.ceilingKiB}KiB ceiling derived from ${derived.sourceKiB}KiB of source (x${derived.ratio}) — split or lazy-load what grew; raising the ratio is a deliberate script edit, not a per-entry re-pin`
      );
    }
  }
  // The aggregate cache ceiling is derived too, from the same per-chunk ceilings: it is their sum
  // over the data chunks that are actually precached, so prose landing in the ledger moves the
  // source and the cap together and edits nothing. A pinned aggregate was the last rubber stamp in
  // this file — it went red three times in one session on nothing but other people's prompt prose.
  // `dataPrecacheKiB` in the budget stays a record of the last measurement, like `dataChunkKiB`.
  if ((measured.dataPrecacheKiB ?? 0) > 0) {
    const declared = [...precachedDataChunkNames];
    const derivedPrecacheKiB = declared.reduce(
      (sum, name) => sum + (dataChunkCeilings[name]?.ceilingKiB ?? 0),
      0
    );
    if (derivedPrecacheKiB > 0 && (measured.dataPrecacheKiB ?? 0) > derivedPrecacheKiB) {
      budgetFailures.push(
        `data precache size: ${measured.dataPrecacheKiB}KiB exceeds the ${derivedPrecacheKiB}KiB derived from the ceilings of ${declared.join(', ')} — the aggregate is the sum of those derived ceilings, so only a new precached data chunk or a ratio edit moves it`
      );
    }
  }
  if (dataChunkNames.length === 0) {
    budgetFailures.push(
      'no data chunks declared — the prompt prose chunk would count as code and every prompt addition would need a budget raise'
    );
  }
  // The boot chunk count is the keeper's in both directions: the allowance buys bytes, never a chunk.
  ceiling('boot closure chunks', measured.boot.maxChunks, caps.bootMaxChunks, '');
  const biggestBoot = [...bootFiles].sort((a, b) => (sizes.get(b) ?? 0) - (sizes.get(a) ?? 0))[0];
  ceiling(
    'boot closure size',
    measured.boot.maxKiB,
    bootKiBCap,
    'KiB',
    biggestBoot ? `${biggestBoot} (${toKiB(sizes.get(biggestBoot) ?? 0)} KiB)` : undefined
  );

  const declaredBoot = new Set(budget.boot.chunks ?? []);
  const measuredBoot = new Set(measured.boot.chunks);
  const bootAdded = measured.boot.chunks.filter((name) => !declaredBoot.has(name));
  const bootGone = [...declaredBoot].filter((name) => !measuredBoot.has(name)).sort();
  if (bootAdded.length > 0) {
    budgetFailures.push(
      `boot closure gained ${bootAdded.length} chunk(s) — lazy-load them or declare them: ${bootAdded.join(', ')}`
    );
  }
  if (bootGone.length > 0) {
    const gone = `boot allowlist no longer matches the build; remove: ${bootGone.join(', ')}`;
    // A hidden module takes its screen and boot-resident helpers out of the build, so a release with
    // `MODULE_STATUS` hiding anything legitimately boots fewer chunks. Additions still fail: a new
    // boot chunk is the regression the ratchet is for. With nothing hidden the list must stay exact,
    // so an unexplained disappearance keeps failing until it is recorded.
    if (HIDDEN_MODULE_IDS.length > 0) {
      budgetWarnings.push(
        `${gone} — allowed because ${HIDDEN_MODULE_IDS.length} module(s) are hidden (${HIDDEN_MODULE_IDS.join(', ')}); re-record with --write-budget when that set settles`
      );
    } else {
      budgetFailures.push(gone);
    }
  }
  if (precacheMissing.length > 0) {
    budgetFailures.push(
      `precache manifest names ${precacheMissing.length} file(s) missing from dist: ${precacheMissing.slice(0, 5).join(', ')}`
    );
  }
}

console.log(
  `[verify:chunks] budget — ${measured.chunkCount} chunks, ${measured.staticEdges} static edges, ` +
    `largest code chunk ${measured.largestChunkKiB} KiB (${largest[0]}), precache ${measured.precacheEntries} entries / ` +
    `${measured.precacheKiB} KiB, data ${dataChunkSummary()} / ${measured.dataPrecacheKiB ?? 0} KiB precached, ` +
    `boot ${measured.boot.maxChunks} chunks / ${measured.boot.maxKiB} KiB`
);
for (const warning of budgetWarnings) console.warn(`[verify:chunks] WARNING — ${warning}`);

if (budgetFailures.length > 0) {
  console.error(`[verify:chunks] FAIL — ${budgetFailures.length} bundle budget failure(s):`);
  for (const failure of budgetFailures) console.error(`  - ${failure}`);
  console.error(
    '[verify:chunks] Budgets are measured, not aspirational: justify a raise in the commit that does it (`--write-budget`), otherwise lazy-load or split the chunk.'
  );
  console.error(
    '[verify:chunks] Data (prose) growth belongs in dataChunkKiB / dataPrecacheKiB, not in the code budgets.'
  );
  if (devCaps) {
    console.error(
      '[verify:chunks] This is the dev preview direction and it is over its own recorded block. Do not raise the allowance — it is the owner\'s 4 KiB cap and it is spent to its edge. Free the room inside the Admin cluster (a lazy split, one fewer route entry), then re-record the block alone with `npm run verify:chunks -- --write-dev-preview-budget` on the deploy\'s own `--base /<repo>/` build.'
    );
  }
}

if (cycleFailures > 0 || budgetFailures.length > 0) process.exit(1);

console.log('[verify:chunks] PASS — no new circular chunk imports, every bundle budget held.');
