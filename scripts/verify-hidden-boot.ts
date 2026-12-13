/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails the build when a module marked `hidden` still sends code to the browser
 * before the first paint. A switched-off screen must cost boot nothing: loading its code and then
 * not showing it is the defect this gate exists to catch.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Boot-closure check for hidden modules (`npm run verify:hidden-boot`). Reads the keeper build in
 * `dist/` (base `/`), the chunk → source map the build wrote (`node_modules/.cache/pedigree/
 * boot-map.json`, see `vite-plugin-boot-map.ts`), and the module registry — `HIDDEN_MODULE_IDS`
 * plus `MODULE_OWNERS` from `@app/moduleHiderIds` — never a list kept here.
 *
 * THE RULE: a module whose status is `hidden` must not put a chunk into the boot closure. Boot is
 * everything the entry chunk reaches through static imports, so it is what the first paint pays for;
 * a hidden screen that is merely not rendered has already been paid for.
 *
 * WHICH CODE IS A MODULE'S: the files the registry already says it owns — `MODULE_BUILD_STUBS` and
 * `MODULE_MOUNTED_PANELS` (the panels the build replaces with `() => null`), the lazy screen of a
 * hidden route, and any source file under a folder named for the module (`src/domain/genetics/`,
 * `src/features/ocr-parser/`). Matching is on the module graph, not on chunk names: a chunk name is
 * the name of one seed module, so `calendarExport` is the `.ics` builder of an ACTIVE module and a
 * hidden panel merged into a shared chunk would not be named after it at all.
 *
 * AN EXEMPTION IS EXPLICIT AND NAMED. When a hidden module's code must boot — a shared primitive many
 * staying screens read, a formatter the export registry calls — name the chunk and the module in
 * `scripts/hidden-boot-allowlist.json` with the reason. A stale entry fails, a missing or one-line
 * reason fails: the list is a record of decisions, not a way to quiet the gate. It is the boot half of
 * `MODULE_SHARED_CODE`, which answers the same question for the whole build.
 *
 * The exemption is not a loosening: the rule stays "hidden costs boot nothing", and every exception
 * is a sentence a reader can argue with.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  HIDDEN_MODULE_IDS,
  MODULE_BUILD_STUBS,
  MODULE_MOUNTED_PANELS,
  MODULE_OWNERS,
  hiddenModuleIdsWithOwners,
  type AppModuleId,
} from '../src/app/moduleHiderIds.ts';
import {
  loadRouteSources,
  parseRouteScreens,
  planHiddenOmission,
  resolveScreenPath,
} from './hidden-omission-plan.ts';
import { bootMapPath, type BootMap } from './vite-plugin-boot-map.ts';
import { resolveBuiltBase } from './siteIdentity.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS = path.join(ROOT, 'dist', 'assets');
const ALLOWLIST = path.join(ROOT, 'scripts', 'hidden-boot-allowlist.json');
const MIN_REASON = 40;

/** Static `import ... from './x.js'` and side-effect `import './x.js'`; a dynamic import is lazy. */
const STATIC_IMPORT_RE = /\bimport\s*(?:[\w*{}$\s,]+?\s*from\s*)?["'](\.\/[^"']+\.js)["']/g;

const baseName = (file: string) => file.replace(/-[A-Za-z0-9_-]{8}\.js$/, '');
const toKiB = (bytes: number) => Math.ceil(bytes / 1024);
const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

/** One chunk of the boot closure, with the source modules it holds. */
interface BootChunk {
  readonly fileName: string;
  readonly name: string;
  readonly bytes: number;
  readonly modules: readonly string[];
}

/** An exemption as written in `scripts/hidden-boot-allowlist.json`. */
interface BootExemption {
  readonly module: string;
  readonly chunk: string;
  readonly reason: string;
}

/** One hidden module found in the boot closure: who owns it, and what it costs. */
interface Offender {
  readonly module: AppModuleId;
  readonly owner: AppModuleId | null;
  readonly chunk: string;
  readonly kiB: number;
  readonly modules: readonly string[];
}

function fail(message: string, details: readonly string[] = []): never {
  console.error(`[verify:hidden-boot] FAIL — ${message}`);
  for (const line of details) console.error(`  ${line}`);
  process.exit(1);
}

if (!fs.existsSync(ASSETS)) {
  fail('no dist/assets. Run `npm run build` first — this gate reads the keeper build, not the source.');
}

// The keeper build is the one measured, and its base is part of that: a subpath build has its own
// addresses, and a boot number taken from the wrong build is not a number anyone should act on.
const builtBase = resolveBuiltBase(path.join(ROOT, 'dist'));
if (builtBase !== '/') {
  fail(
    `dist was built at base "${builtBase ?? 'unknown'}", not "/". Rebuild with \`npm run build\` and run this again.`
  );
}

const map: BootMap | null = fs.existsSync(bootMapPath(ROOT))
  ? (JSON.parse(fs.readFileSync(bootMapPath(ROOT), 'utf8')) as BootMap)
  : null;
if (map === null) {
  fail(
    'no build map. The build writes node_modules/.cache/pedigree/boot-map.json; run `npm run build` in this tree, then this gate.'
  );
}

const files = fs.readdirSync(ASSETS).filter((file) => file.endsWith('.js')).sort();
const edges = new Map<string, string[]>();
const sizes = new Map<string, number>();
for (const file of files) {
  const text = fs.readFileSync(path.join(ASSETS, file), 'utf8');
  const targets = new Set<string>();
  for (const match of text.matchAll(STATIC_IMPORT_RE)) targets.add(path.basename(match[1]));
  edges.set(file, [...targets].filter((target) => files.includes(target)));
  sizes.set(file, fs.statSync(path.join(ASSETS, file)).size);
}

const entry = files.find((file) => baseName(file) === 'index');
if (entry === undefined) fail('no entry chunk named index-*.js in dist/assets, so boot cannot be read.');

const bootFiles = new Set<string>([entry]);
const queue: string[] = [entry];
while (queue.length > 0) {
  const current = queue.shift() as string;
  for (const next of edges.get(current) ?? []) {
    if (bootFiles.has(next)) continue;
    bootFiles.add(next);
    queue.push(next);
  }
}

const bootChunks: BootChunk[] = [...bootFiles]
  .map((file) => ({
    fileName: file,
    name: baseName(file),
    bytes: sizes.get(file) ?? 0,
    modules: map.chunks[`assets/${file}`] ?? [],
  }))
  .sort((a, b) => b.bytes - a.bytes);
const bootBytes = bootChunks.reduce((sum, chunk) => sum + chunk.bytes, 0);

/**
 * The source files each hidden module owns.
 *
 * Three declared sources, all already in the registry: the panels the build stubs for a hidden
 * module, the lazy screen of a hidden route, and the module's own folder. A folder named for the
 * module (`src/domain/genetics/`, `src/features/ocr-parser/`) is owned code by construction; nothing
 * outside it can be claimed by the id without an exemption.
 */
const hiddenIds = hiddenModuleIdsWithOwners(HIDDEN_MODULE_IDS);
const screens = planHiddenOmission(
  parseRouteScreens(loadRouteSources(ROOT)),
  hiddenIds as readonly string[]
);

const ownedFiles = new Map<AppModuleId, string[]>();
for (const id of hiddenIds as readonly AppModuleId[]) {
  const owned = new Set<string>();
  for (const spec of [...(MODULE_MOUNTED_PANELS[id] ?? []), ...(MODULE_BUILD_STUBS[id] ?? [])]) {
    const key = path.resolve(ROOT, spec.modulePath).replace(/\.tsx?$/, '');
    owned.add(path.relative(ROOT, key).split(path.sep).join('/'));
  }
  const screen = screens.find((candidate) => candidate.id === id);
  if (screen) {
    const resolved = resolveScreenPath(ROOT, path.resolve(ROOT, screen.importer), screen.modulePath);
    owned.add(path.relative(ROOT, resolved).split(path.sep).join('/'));
  }
  ownedFiles.set(id, [...owned].sort());
}

/** Every module id the hidden set answers for: the hidden ids, each child's own word folded in. */
const ownerOf = (id: AppModuleId): AppModuleId | null => {
  const owner = MODULE_OWNERS[id];
  return owner !== undefined && owner !== id ? owner : null;
};

/** True when one source module belongs to a hidden id. */
function belongsTo(modulePath: string, id: AppModuleId): boolean {
  const withoutExtension = modulePath.replace(/\.tsx?$/, '');
  const folder = withoutExtension.split('/').slice(0, -1).map(normalise);
  if (folder.includes(normalise(id))) return true;
  return ownedFiles.get(id)?.includes(withoutExtension) ?? false;
}

const offenders: Offender[] = [];
for (const chunk of bootChunks) {
  const attributed = new Map<AppModuleId, string[]>();
  for (const modulePath of chunk.modules) {
    for (const id of hiddenIds as readonly AppModuleId[]) {
      if (!belongsTo(modulePath, id)) continue;
      const list = attributed.get(id) ?? [];
      list.push(modulePath);
      attributed.set(id, list);
    }
  }
  for (const [id, modules] of attributed) {
    offenders.push({
      module: id,
      owner: ownerOf(id),
      chunk: chunk.name,
      kiB: toKiB(chunk.bytes),
      modules: modules.sort(),
    });
  }
}

const exemptions: BootExemption[] = fs.existsSync(ALLOWLIST)
  ? (JSON.parse(fs.readFileSync(ALLOWLIST, 'utf8')) as BootExemption[])
  : [];

const exemptionProblems: string[] = [];
const used = new Set<number>();
for (const [index, exemption] of exemptions.entries()) {
  const intent =
    `${exemption.module ?? ''}/${exemption.chunk ?? ''}`.trim() === '/' ? '(empty)' : `${exemption.module} in ${exemption.chunk}`;
  if (typeof exemption.reason !== 'string' || exemption.reason.trim().length < MIN_REASON) {
    exemptionProblems.push(`${intent}: the reason must be a sentence, not a label.`);
  }
  if (typeof exemption.module !== 'string' || !(hiddenIds as readonly string[]).includes(exemption.module)) {
    exemptionProblems.push(`${intent}: "${String(exemption.module)}" is not a hidden module.`);
  }
  const match = offenders.findIndex(
    (offender) => offender.module === exemption.module && offender.chunk === exemption.chunk
  );
  if (match === -1) {
    exemptionProblems.push(`${intent}: no such offender in this build. Remove the entry.`);
    continue;
  }
  used.add(match);
}

const unexplained = offenders.filter((_, index) => !used.has(index));

console.log(
  `[verify:hidden-boot] boot ${bootChunks.length} chunks / ${toKiB(bootBytes)} KiB, ${hiddenIds.length} hidden module(s)`
);

let failures = 0;
if (exemptionProblems.length > 0) {
  failures += exemptionProblems.length;
  console.error(`[verify:hidden-boot] ${exemptionProblems.length} allowlist problem(s):`);
  for (const problem of exemptionProblems) console.error(`  - ${problem}`);
}
if (unexplained.length > 0) {
  failures += unexplained.length;
  console.error(
    `[verify:hidden-boot] ${unexplained.length} hidden module(s) in the boot closure — a switched-off module must cost the first paint nothing:`
  );
  for (const offender of unexplained) {
    const owner = offender.owner ? `owner ${offender.owner}` : 'no owner';
    console.error(
      `  - ${offender.module} (${owner}) puts ${offender.chunk} (${offender.kiB} KiB) into boot: ${offender.modules.join(', ')}`
    );
  }
  console.error(
    '  Load it at the click (a dynamic `import()` in the handler that opens it), stop re-exporting it from a boot module, or — when the code must boot for a staying screen — name the chunk in scripts/hidden-boot-allowlist.json with the reason.'
  );
}

if (failures > 0) process.exit(1);

for (const exemption of exemptions) {
  console.log(
    `[verify:hidden-boot] exempt: ${exemption.module} in ${exemption.chunk} — ${exemption.reason}`
  );
}
console.log('[verify:hidden-boot] PASS — no hidden module costs the first paint.');
