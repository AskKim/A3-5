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
  moduleKey,
  parseRouteScreens,
  planHiddenOmission,
  resolveScreenPath,
  resolveStubModule,
} from './hidden-omission-plan.ts';
import { bootMapPath, type BootMap } from './vite-plugin-boot-map.ts';
import { resolveBuiltBase } from './siteIdentity.ts';
import {
  bootExemptionReport,
  bootOffenders,
  offenderLine,
  readBootClosure,
  toKiB,
  type BootAsset,
  type BootExemption,
} from './hidden-boot-closure.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS = path.join(ROOT, 'dist', 'assets');
const ALLOWLIST = path.join(ROOT, 'scripts', 'hidden-boot-allowlist.json');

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

// Reading the tree is this gate's job; deciding what it means is `hidden-boot-closure.ts`, so the
// fixture test drives the same rules the build is judged by.
const assets: BootAsset[] = fs
  .readdirSync(ASSETS)
  .filter((file) => file.endsWith('.js'))
  .sort()
  .map((file) => ({
    name: file,
    source: fs.readFileSync(path.join(ASSETS, file), 'utf8'),
    bytes: fs.statSync(path.join(ASSETS, file)).size,
  }));

const closure = readBootClosure(assets, map.chunks);
if (closure.entry === null) fail('no entry chunk named index-*.js in dist/assets, so boot cannot be read.');
const bootChunks = closure.chunks;
const bootBytes = closure.bytes;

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
    const key =
      resolveStubModule(ROOT, spec.modulePath)?.key ??
      moduleKey(path.resolve(ROOT, spec.modulePath));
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

const offenders = bootOffenders(bootChunks, hiddenIds, ownedFiles, ownerOf);

const exemptions: BootExemption[] = fs.existsSync(ALLOWLIST)
  ? (JSON.parse(fs.readFileSync(ALLOWLIST, 'utf8')) as BootExemption[])
  : [];

const { problems: exemptionProblems, unexplained } = bootExemptionReport(
  offenders,
  exemptions,
  hiddenIds
);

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
  for (const offender of unexplained) console.error(offenderLine(offender));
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
