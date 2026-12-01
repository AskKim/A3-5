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
 * it — Vite serves modules individually — and the registry split shipped exactly this bug once
 * (parts chunk <-> facade chunk, "not iterable" the moment the improvements panel opened).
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
 * DATA CHUNKS (`dataChunks` in the budget): the improvement registry is generated data, fetched
 * only when the diagnostics panel opens, so it grows with each recorded fix. Counting it as code
 * made the largest-chunk and precache ceilings track ledger content: every entry needed a measured
 * raise, which turned two guardrails into a rubber stamp. Chunks named there (base names, hash
 * stripped) are excluded from `largestChunkKiB` and `precacheKiB` and get their own ceilings
 * instead, so data growth is still bounded and visible while a code regression is what
 * `largestChunkKiB` and `precacheKiB` report. `dataPrecacheKiB` stays a measured pin; `dataChunkKiB`
 * is **derived** from the registry source size (`DATA_CHUNK_SOURCE_RATIO`), because a ceiling that
 * has to be raised by hand for every ledger entry is a rubber stamp, not a ratchet — `main` went red
 * twice that way. A normal entry grows source and chunk together and edits nothing; only chunk
 * growth with no matching source growth can break the ceiling. The `dataChunkKiB` value in
 * `chunk-budget.json` is therefore a record of the last measurement, not the cap. These chunks stay
 * precached on purpose: dropping them broke first-offline-open (IMP-088).
 *
 * LAZY PROSE CHUNK (`proseChunks` in the budget): `ledger-prose` is the same kind of data one step
 * further out — prose that only the diagnostics panel imports, precache-ignored so it never rides in
 * the boot closure. While it counted as code it *was* the largest chunk, so `largestChunkKiB`
 * measured prose and a regression in the real entry chunk could hide underneath it. Chunks named
 * there (base names, hash stripped) are excluded from `largestChunkKiB` and `precacheKiB`, get their
 * own measured `proseChunkKiB` ceiling, must stay out of the boot closure, and are reported
 * separately. `proseChunkKiB` is a pin, not a derived ratio: prose bytes have no single source file
 * shape to derive from, and the chunk changes only when entries are added or rewritten.
 */
import fs from 'node:fs';
import path from 'node:path';
import { IMPROVEMENTS_REGISTRY } from '../src/domain/improvementRegistry';
import { HIDDEN_MODULE_IDS } from '../src/app/moduleHiderIds.ts';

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
  fs.writeFileSync(ALLOWLIST, `${JSON.stringify([...found.keys()].sort(), null, 2)}\n`);
  console.log(`[verify:chunks] Wrote ${found.size} baseline cycle(s) to scripts/chunk-cycle-allowlist.json`);
  process.exit(0);
}

const allowlist = new Set<string>(
  fs.existsSync(ALLOWLIST) ? (JSON.parse(fs.readFileSync(ALLOWLIST, 'utf8')) as string[]) : []
);

const fresh = [...found.keys()].filter((key) => !allowlist.has(key)).sort();
const stale = [...allowlist].filter((key) => !found.has(key)).sort();

/**
 * A build with modules hidden is a projection of the all-active graph, not a different design: a
 * dropped screen removes the chunks only it imported, so a frozen cycle that ran through that screen
 * is no longer reported, and a longer frozen cycle can collapse into a shorter one that is the same
 * violation with fewer chunks in it. Boot-chunk removals are softened for exactly that reason.
 *
 * So while modules are hidden a cycle change is allowed only when it stays inside a frozen cycle:
 * every member of a newly reported cycle must already sit together in one allowlisted entry. A cycle
 * that brings a chunk the allowlist has never seen fails in every build.
 */
const hiddenBuild = HIDDEN_MODULE_IDS.length > 0;
const frozenSets = [...allowlist].map((key) => new Set(key.split(' <-> ')));
const shrunkIntoFrozen = (key: string): boolean => {
  const members = key.split(' <-> ');
  return frozenSets.some((set) => members.every((member) => set.has(member)));
};
const hiddenNote = `${HIDDEN_MODULE_IDS.length} module(s) are hidden (${HIDDEN_MODULE_IDS.join(', ')})`;

const freshFailures = hiddenBuild ? fresh.filter((key) => !shrunkIntoFrozen(key)) : fresh;
if (freshFailures.length > 0) {
  console.error(`[verify:chunks] FAIL — ${freshFailures.length} new circular static chunk import(s):`);
  for (const key of freshFailures) {
    console.error(`  + ${key}`);
    console.error(`    path: ${(found.get(key) ?? []).join(' -> ')}`);
  }
  console.error(
    '[verify:chunks] Group the cycle members into one chunk (see the `improvement-registry` group in vite.config.ts) rather than allowlisting it.'
  );
}
for (const key of fresh) {
  if (freshFailures.includes(key)) continue;
  console.warn(
    `[verify:chunks] WARNING — ${key} — a frozen cycle shortened by a hidden build; every member is already inside an allowlisted cycle (${hiddenNote})`
  );
}
if (stale.length > 0) {
  if (hiddenBuild) {
    for (const key of stale) {
      console.warn(
        `[verify:chunks] WARNING — ${key} — stale allowlist entry, allowed because ${hiddenNote}; re-record with --write-allowlist when that set settles`
      );
    }
  } else {
    console.error(`[verify:chunks] FAIL — ${stale.length} stale allowlist entr(ies); remove them:`);
    for (const key of stale) console.error(`  - ${key}`);
  }
}
const cycleFailures = freshFailures.length + (hiddenBuild ? 0 : stale.length);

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
  /** Base names of the lazily imported prose chunk(s); measured separately, never code budgets. */
  proseChunks?: string[];
  proseChunkKiB?: number;
  prosePrecacheKiB?: number;
  boot: { maxChunks: number; maxKiB: number; chunks: string[] };
}

const readBudget = (): ChunkBudget | null =>
  fs.existsSync(BUDGET) ? (JSON.parse(fs.readFileSync(BUDGET, 'utf8')) as ChunkBudget) : null;
const budgetBefore = readBudget();
const dataChunkNames = budgetBefore?.dataChunks ?? [];
const isDataChunk = (file: string): boolean =>
  dataChunkNames.some((name) => baseName(file).startsWith(name));
const proseChunkNames = budgetBefore?.proseChunks ?? [];
const isProseChunk = (file: string): boolean =>
  proseChunkNames.some((name) => baseName(file).startsWith(name));
const isDataOrProse = (file: string): boolean => isDataChunk(file) || isProseChunk(file);

const toKiB = (bytes: number) => Math.ceil(bytes / 1024);

/**
 * The data-chunk ceiling is derived from the registry source it renders, never re-pinned per entry.
 * Measured 2026-12-01 after the ledger prose split: 785,546 bytes under `src/domain/improvements`
 * (tests and the lazily loaded `prose/` modules excluded) render as 518,402 bytes of
 * `improvement-registry` chunk — a ratio of 0.660, held at a 522 KiB ceiling. `prose/` is excluded
 * on purpose: those strings leave in the separate `ledger-prose` chunk, so counting them would
 * inflate a ceiling they no longer feed. The ratio carries the minifier's constant factor; 0.68
 * leaves room for the wrapper one more entry adds beyond its own bytes. A bundler change or a new registry
 * shape is the only reason to re-derive this, and it is one edit here instead of a
 * `chunk-budget.json` raise plus a registry pin on every ledger entry (IMP-384).
 */
const DATA_CHUNK_SOURCE_RATIO = 0.68;
const REGISTRY_SOURCE_DIR = path.join(ROOT, 'src', 'domain', 'improvements');
const REGISTRY_PROSE_DIR = path.join(REGISTRY_SOURCE_DIR, 'prose');

function registrySourceBytes(): number {
  let total = 0;
  for (const entry of fs.readdirSync(REGISTRY_SOURCE_DIR, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.ts') || entry.name.endsWith('.test.ts')) continue;
    const full = path.join(entry.parentPath, entry.name);
    if (entry.parentPath.split(path.sep).includes('__tests__')) continue;
    if (full.startsWith(`${REGISTRY_PROSE_DIR}${path.sep}`)) continue;
    total += fs.statSync(full).size;
  }
  return total;
}

const registrySourceTotal = registrySourceBytes();
const registrySourceKiB = toKiB(registrySourceTotal);
const dataCeilingKiB = Math.ceil((registrySourceTotal * DATA_CHUNK_SOURCE_RATIO) / 1024);

const sizes = new Map<string, number>();
for (const file of files) sizes.set(file, fs.statSync(path.join(ASSETS, file)).size);
const dataBytes = [...sizes.entries()]
  .filter(([file]) => isDataChunk(file))
  .reduce((sum, [, bytes]) => sum + bytes, 0);
const proseBytes = [...sizes.entries()]
  .filter(([file]) => isProseChunk(file))
  .reduce((sum, [, bytes]) => sum + bytes, 0);
/** Code only: data and lazy prose are budgeted on their own, so this tracks what ships as code. */
const largest = [...sizes.entries()]
  .filter(([file]) => !isDataOrProse(file))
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
let precacheBytes = 0;
let dataPrecacheBytes = 0;
let prosePrecacheBytes = 0;
for (const url of precacheUrls) {
  const size = resolvePrecacheSize(url);
  if (size === null) {
    precacheMissing.push(url);
    continue;
  }
  if (isDataChunk(precacheUrlName(url))) dataPrecacheBytes += size;
  else if (isProseChunk(precacheUrlName(url))) prosePrecacheBytes += size;
  else precacheBytes += size;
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
  proseChunks: proseChunkNames,
  proseChunkKiB: toKiB(proseBytes),
  prosePrecacheKiB: toKiB(prosePrecacheBytes),
  boot: { maxChunks: bootChunks.length, maxKiB: toKiB(bootBytes), chunks: bootChunks },
};

/**
 * The improvement registry pins the budget it protects as literal tokens (`"precacheKiB": 6450`).
 * When a measurement moves them the fix is a registry edit, so print the exact tokens instead of
 * leaving the author to diff JSON by hand — that friction is how one pin was once loosened to the
 * bare prefix `"dataChunkKiB": `, which then enforced nothing. Tokens without a number are skipped:
 * they are the entry's own choice, but they are worth neither a warning nor a failure here.
 */
const BUDGET_KEYS: Record<string, number> = {
  chunkCount: measured.chunkCount,
  staticEdges: measured.staticEdges,
  largestChunkKiB: measured.largestChunkKiB,
  precacheEntries: measured.precacheEntries,
  precacheKiB: measured.precacheKiB,
  // `dataChunkKiB` is absent on purpose: its ceiling is derived (DATA_CHUNK_SOURCE_RATIO), so no
  // registry entry should pin it to a number again.
  dataPrecacheKiB: measured.dataPrecacheKiB ?? 0,
  proseChunkKiB: measured.proseChunkKiB ?? 0,
  prosePrecacheKiB: measured.prosePrecacheKiB ?? 0,
  maxChunks: measured.boot.maxChunks,
  maxKiB: measured.boot.maxKiB,
};

function pinnedTokenDrift(): string[] {
  const drift: string[] = [];
  for (const entry of IMPROVEMENTS_REGISTRY) {
    for (const invariant of entry.invariants) {
      if (invariant.filePath !== 'scripts/chunk-budget.json') continue;
      for (const token of invariant.requiredSubstrings) {
        const match = /^"([^"]+)":\s*(\d+)$/.exec(token);
        if (!match) continue;
        const [, key, value] = match;
        const actual = BUDGET_KEYS[key];
        if (actual !== undefined && Number(value) !== actual) {
          drift.push(`[${entry.id}] "${key}": ${value} → ${actual}`);
        }
      }
    }
  }
  return drift;
}

function reportPinnedDrift(): void {
  const drift = pinnedTokenDrift();
  if (drift.length === 0) return;
  console.log(
    '[verify:chunks] Update these pinned tokens in the improvements registry so the ratchet matches:'
  );
  for (const line of drift) console.log(`  ${line}`);
}

if (process.argv.includes('--write-budget')) {
  fs.writeFileSync(BUDGET, `${JSON.stringify(measured, null, 2)}\n`);
  console.log(`[verify:chunks] Wrote the measured budgets to ${path.relative(ROOT, BUDGET)}`);
  console.log(
    `[verify:chunks] Data chunk recorded at ${measured.dataChunkKiB ?? 0} KiB; its ceiling is derived from ${registrySourceKiB} KiB of registry source (${dataCeilingKiB} KiB)`
  );
  console.log(
    `[verify:chunks] Prose chunk recorded at ${measured.proseChunkKiB ?? 0} KiB across ${proseChunkNames.join(', ') || 'none'}`
  );
  reportPinnedDrift();
  process.exit(cycleFailures > 0 ? 1 : 0);
}

const budgetFailures: string[] = [];
const budgetWarnings: string[] = [];

if (!fs.existsSync(BUDGET)) {
  budgetFailures.push(`missing ${path.relative(ROOT, BUDGET)}; run \`npm run verify:chunks -- --write-budget\``);
} else {
  const budget = JSON.parse(fs.readFileSync(BUDGET, 'utf8')) as ChunkBudget;

  const ceiling = (
    label: string,
    measuredValue: number,
    cap: number,
    unit: string
  ): void => {
    if (!Number.isFinite(cap) || cap <= 0) {
      budgetFailures.push(`${label}: budget is not a positive number (${String(cap)})`);
      return;
    }
    if (measuredValue > cap) {
      budgetFailures.push(`${label}: ${measuredValue}${unit} exceeds the ${cap}${unit} budget`);
      return;
    }
    if (measuredValue < cap * 0.95) {
      budgetWarnings.push(
        `${label}: ${measuredValue}${unit} is well under the ${cap}${unit} budget — tighten it with --write-budget`
      );
    }
  };

  ceiling('chunk count', measured.chunkCount, budget.chunkCount, '');
  ceiling('static edges', measured.staticEdges, budget.staticEdges, '');
  ceiling(
    `largest chunk (${largest[0]})`,
    measured.largestChunkKiB,
    budget.largestChunkKiB,
    'KiB'
  );
  ceiling('precache entries', measured.precacheEntries, budget.precacheEntries, '');
  ceiling('precache size', measured.precacheKiB, budget.precacheKiB, 'KiB');
  // Derived, not pinned: the registry renders its own prose, so the ceiling tracks the source that
  // produced it. A ledger entry therefore edits nothing here — see DATA_CHUNK_SOURCE_RATIO.
  const dataChunkKiB = measured.dataChunkKiB ?? 0;
  if (dataChunkKiB > dataCeilingKiB) {
    budgetFailures.push(
      `data chunk size: ${dataChunkKiB}KiB exceeds the ${dataCeilingKiB}KiB ceiling derived from ${registrySourceKiB}KiB of registry source (x${DATA_CHUNK_SOURCE_RATIO}) — split or lazy-load what grew; raising the ratio is a deliberate script edit, not a per-entry re-pin`
    );
  }
  // A data chunk that is precached gets its own cache ceiling; one cached on first use (the
  // registry, since IMP-243) has nothing to cap here and must not carry a stale budget.
  if ((measured.dataPrecacheKiB ?? 0) > 0) {
    ceiling('data precache size', measured.dataPrecacheKiB ?? 0, budget.dataPrecacheKiB ?? 0, 'KiB');
  }
  if (dataChunkNames.length === 0) {
    budgetFailures.push(
      'no data chunks declared — the registry prose chunk would count as code and every ledger entry would need a budget raise'
    );
  }
  // The lazy prose chunk is data too: budget it on its own, and never let it stand in for code.
  if (proseChunkNames.length === 0) {
    budgetFailures.push(
      'no prose chunks declared — the lazily loaded ledger prose would be measured as the largest code chunk, hiding growth in the entry chunk'
    );
  } else {
    ceiling('prose chunk size', measured.proseChunkKiB ?? 0, budget.proseChunkKiB ?? 0, 'KiB');
    if ((measured.prosePrecacheKiB ?? 0) > 0) {
      ceiling('prose precache size', measured.prosePrecacheKiB ?? 0, budget.prosePrecacheKiB ?? 0, 'KiB');
    }
  }
  ceiling('boot closure chunks', measured.boot.maxChunks, budget.boot.maxChunks, '');
  ceiling('boot closure size', measured.boot.maxKiB, budget.boot.maxKiB, 'KiB');
  const bootProse = measured.boot.chunks.filter((name) =>
    proseChunkNames.some((proseName) => name.startsWith(proseName))
  );
  if (bootProse.length > 0) {
    budgetFailures.push(
      `prose chunk(s) reached the boot closure: ${bootProse.join(', ')} — they must stay behind a dynamic import`
    );
  }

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
    `${measured.precacheKiB} KiB, data ${dataChunkNames.join(', ') || 'none'} ` +
    `${measured.dataChunkKiB ?? 0} KiB of a ${dataCeilingKiB} KiB derived ceiling ` +
    `(${registrySourceKiB} KiB source x${DATA_CHUNK_SOURCE_RATIO}) / ${measured.dataPrecacheKiB ?? 0} KiB precached, ` +
    `prose ${proseChunkNames.join(', ') || 'none'} ${measured.proseChunkKiB ?? 0} KiB (lazy) / ` +
    `${measured.prosePrecacheKiB ?? 0} KiB precached, ` +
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
  reportPinnedDrift();
}

if (cycleFailures > 0 || budgetFailures.length > 0) process.exit(1);

console.log('[verify:chunks] PASS — no new circular chunk imports, every bundle budget held.');
