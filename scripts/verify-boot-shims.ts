/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two files that start the app (`src/main.tsx` and `src/App.tsx`) are
 * locked, so they import five small files that can change. This gate keeps that promise: each of the
 * five must exist, and each must still export every name the boot files ask it for. When those five
 * become one-line re-export stubs over the shared `@engine` framework, this proves the app still
 * starts, before a build has to tell us.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `verify:boot-shims` — static, no `dist/`, so it runs in the `verify:gates` chain. The SHA-256
 * `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts` pin `src/main.tsx`, `src/App.tsx`
 * and `index.html`; the five relative targets those files import are the seam the V4 extraction
 * moves through:
 *
 *   `./utils/es2018Shims`, `./hooks/useKeyboardInset`, `./utils/lazyRoute`,
 *   `./utils/useAccessibleDialog`, `./utils/useAsyncSubmitLock`
 *
 * The check is on the export surface, not on the file text, so a file may be a real implementation
 * today and `export * from '@engine/react/...'` tomorrow. It reads the boot files, resolves each
 * import that lands on one of the five, and walks that module's exports — declarations,
 * `export { … }` and `export * as ns`, following `export … from` through the `tsconfig.json` `paths`
 * aliases (`@engine/*` and its peers) so a re-export stub is checked where its symbols actually live.
 * A specifier that does not resolve to a file is a failure rather than a skip: a boot target nobody
 * can resolve is the state this gate exists to refuse.
 *
 * Why a text reader and not the TypeScript parser: this repo's `typescript` package (7.x) publishes
 * `lib/version.cjs` at `"."` and only unstable AST entry points besides, so the compiler API is not
 * importable from a script. The grammar read here is the import/export header of two entry files and
 * five small modules, comments are stripped first, and the shapes are matched exactly rather than
 * loosely — a missed shape fails loudly, because `checkedFiles` may not be zero.
 *
 * It does not check the checksums themselves; any edit to a boot file already fails the app's own
 * boot-lock check, and this gate is about the seam, not the lock.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

/** The files whose imports this gate protects: changing one means changing the boot-lock checksum. */
const BOOT_FILES: readonly string[] = ['src/main.tsx', 'src/App.tsx'];

/** The five relative import targets the boot files keep, in the order the plan names them. */
const LOCKED_TARGETS: readonly string[] = [
  'src/utils/es2018Shims.ts',
  'src/hooks/useKeyboardInset.ts',
  'src/utils/lazyRoute.tsx',
  'src/utils/useAccessibleDialog.ts',
  'src/utils/useAsyncSubmitLock.ts',
];

/** Extensions tried when a specifier names no file, in the order the bundler tries them. */
const EXTENSIONS: readonly string[] = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx'];

/** How far `export … from` chains are followed before the gate gives up and says so. */
const MAX_REEXPORT_DEPTH = 4;

interface PathAlias {
  readonly prefix: string;
  readonly targets: readonly string[];
}

const failures: string[] = [];

/** Strips comments so a commented-out import cannot read as a live one. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
}

/** Reads `compilerOptions.paths` out of `tsconfig.json`, longest prefix first. */
function loadAliases(): readonly PathAlias[] {
  const raw = stripComments(fs.readFileSync(path.join(ROOT, 'tsconfig.json'), 'utf8'));
  const parsed = JSON.parse(raw) as {
    compilerOptions?: { baseUrl?: string; paths?: Record<string, readonly string[]> };
  };
  const baseUrl = path.resolve(ROOT, parsed.compilerOptions?.baseUrl ?? '.');
  return Object.entries(parsed.compilerOptions?.paths ?? {})
    .map(([key, values]) => ({
      prefix: key.replace(/\*$/, ''),
      targets: values.map((value) => path.resolve(baseUrl, value.replace(/\*$/, ''))),
    }))
    .sort((left, right) => right.prefix.length - left.prefix.length);
}

const ALIASES = loadAliases();

/** Absolute candidate file paths for a specifier, so an extension can be picked. */
function candidates(specifier: string, fromFile: string): readonly string[] {
  if (specifier.startsWith('.')) {
    const base = path.resolve(path.dirname(fromFile), specifier);
    return EXTENSIONS.map((extension) => `${base}${extension}`);
  }
  const alias = ALIASES.find((entry) => specifier.startsWith(entry.prefix));
  if (!alias) return [];
  const rest = specifier.slice(alias.prefix.length);
  const tail = rest ? `/${rest.replace(/^\/+/, '')}` : '';
  return alias.targets.flatMap((target) =>
    EXTENSIONS.map((extension) => `${target}${tail}${extension}`)
  );
}

/** The first candidate that exists as a file, or null when the specifier leaves this repo. */
function resolveFile(specifier: string, fromFile: string): string | null {
  return (
    candidates(specifier, fromFile).find(
      (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()
    ) ?? null
  );
}

/** The repo-relative form used in messages, so a failure names a path a reader can open. */
function relative(absolute: string): string {
  return path.relative(ROOT, absolute).split(path.sep).join('/');
}

/** The names inside one `import { … }` / `export { … }` clause, left side of `as`. */
function clauseNames(clause: string): readonly string[] {
  return clause
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.split(/\s+as\s+/)[0].trim())
    .filter((part) => /^[A-Za-z_$][\w$]*$/.test(part));
}

interface ImportSpec {
  readonly symbols: readonly string[];
  readonly specifier: string;
  readonly line: number;
}

/** Every import in one file: `import { a, b } from 'x'`, `import d from 'x'`, `import 'x'`, `import * as n`. */
function importsOf(file: string): readonly ImportSpec[] {
  const source = stripComments(fs.readFileSync(file, 'utf8'));
  const found: ImportSpec[] = [];
  const pattern = /import\s+(?:(type\s+)?([^'";]*?)\s+from\s+)?['"]([^'"]+)['"]\s*;?/g;
  for (const match of source.matchAll(pattern)) {
    const clause = (match[2] ?? '').trim();
    const symbols: string[] = [];
    const named = clause.match(/\{([\s\S]*?)\}/);
    if (named) symbols.push(...clauseNames(named[1]));
    const namespace = clause.match(/\*\s*as\s+[A-Za-z_$][\w$]*/);
    if (namespace) symbols.push('*');
    const defaultBinding = clause.replace(/\{[\s\S]*?\}/g, '').replace(/\*\s*as\s+[A-Za-z_$][\w$]*/g, '').replace(/,/g, '').trim();
    if (defaultBinding && /^[A-Za-z_$][\w$]*$/.test(defaultBinding)) symbols.push('default');
    found.push({
      symbols,
      specifier: match[3],
      line: source.slice(0, match.index ?? 0).split('\n').length,
    });
  }
  return found;
}

interface ExportSurface {
  readonly names: Set<string>;
  /** Problems that make the surface untrustworthy, already phrased for the reader. */
  readonly problems: string[];
  /** `export * from "pkg"` targets this repo cannot resolve, listed for the failure message. */
  readonly opaqueStars: string[];
}

/**
 * The names a module exports, following `export … from` through this repo.
 *
 * @param file Absolute path of the module
 * @param depth Re-export chain depth, bounded by `MAX_REEXPORT_DEPTH`
 * @returns Export names plus whatever could not be followed
 */
function exportSurface(file: string, depth = 0): ExportSurface {
  const names = new Set<string>();
  const problems: string[] = [];
  const opaqueStars: string[] = [];
  if (depth > MAX_REEXPORT_DEPTH) {
    problems.push(`${relative(file)} is more than ${MAX_REEXPORT_DEPTH} re-exports deep`);
    return { names, problems, opaqueStars };
  }
  const source = stripComments(fs.readFileSync(file, 'utf8'));

  const declarations =
    /export\s+(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?:const|let|var|function|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g;
  for (const match of source.matchAll(declarations)) names.add(match[1]);
  if (/export\s+default\b/.test(source)) names.add('default');

  const reExports = /export\s*\{([\s\S]*?)\}\s*(?:from\s*['"]([^'"]+)['"])?/g;
  for (const match of source.matchAll(reExports)) {
    for (const name of clauseNames(match[1])) names.add(name);
    const specifier = match[2];
    if (specifier === undefined) continue;
    const target = resolveFile(specifier, file);
    if (target === null) {
      if (clauseNames(match[1]).length > 0) {
        problems.push(
          `${relative(file)} re-exports "${specifier}", which this gate cannot resolve to a file — point it at a file this repo resolves so the boot symbols stay checkable`
        );
      }
      continue;
    }
    const followed = exportSurface(target, depth + 1);
    followed.names.forEach((name) => names.add(name));
    problems.push(...followed.problems);
    opaqueStars.push(...followed.opaqueStars);
  }

  const starExports = /export\s*\*\s*(?:as\s+([A-Za-z_$][\w$]*)\s*)?from\s*['"]([^'"]+)['"]/g;
  for (const match of source.matchAll(starExports)) {
    if (match[1]) {
      names.add(match[1]);
      continue;
    }
    const specifier = match[2];
    const target = resolveFile(specifier, file);
    if (target === null) {
      opaqueStars.push(`${relative(file)} → "${specifier}"`);
      continue;
    }
    const followed = exportSurface(target, depth + 1);
    followed.names.forEach((name) => names.add(name));
    problems.push(...followed.problems);
    opaqueStars.push(...followed.opaqueStars);
  }

  return { names, problems, opaqueStars };
}

const lockedByAbsolutePath = new Map(
  LOCKED_TARGETS.map((target) => [path.resolve(ROOT, target), target])
);

let checkedImports = 0;
let checkedSymbols = 0;

for (const target of LOCKED_TARGETS) {
  if (!fs.existsSync(path.resolve(ROOT, target))) {
    failures.push(`\`${target}\` is a boot-locked import target and is missing: the app cannot start.`);
  }
}

for (const bootFile of BOOT_FILES) {
  const absoluteBoot = path.resolve(ROOT, bootFile);
  if (!fs.existsSync(absoluteBoot)) {
    failures.push(`\`${bootFile}\` is missing, and it is one of the boot-locked entry files.`);
    continue;
  }
  for (const spec of importsOf(absoluteBoot)) {
    const resolved = resolveFile(spec.specifier, absoluteBoot);
    if (resolved === null || !lockedByAbsolutePath.has(resolved)) continue;
    const target = lockedByAbsolutePath.get(resolved) as string;
    const surface = exportSurface(resolved);
    checkedImports += 1;
    failures.push(...surface.problems);
    const named = spec.symbols.filter((symbol) => symbol !== '*' && symbol !== 'default');
    const missing = named.filter((symbol) => !surface.names.has(symbol));
    for (const symbol of missing) {
      const opaque =
        surface.opaqueStars.length > 0
          ? ` (it also re-exports ${surface.opaqueStars.join(', ')}, which this gate cannot read)`
          : '';
      failures.push(
        `\`${bootFile}:${spec.line}\` imports \`${symbol}\` from "${spec.specifier}", but \`${target}\` does not export it${opaque}.`
      );
    }
    if (spec.symbols.includes('default') && !surface.names.has('default') && !surface.opaqueStars.length) {
      failures.push(
        `\`${bootFile}:${spec.line}\` imports a default from "${spec.specifier}", but \`${target}\` has none.`
      );
    }
    checkedSymbols += named.length + (spec.symbols.includes('default') ? 1 : 0);
  }
}

if (checkedImports === 0) {
  failures.push(
    `no boot-locked import was found in ${BOOT_FILES.join(' or ')}: the gate would pass while checking nothing, so it fails instead — a renamed or deleted import target needs this list updated on purpose.`
  );
}

if (failures.length > 0) {
  console.error(`[verify:boot-shims] FAIL — ${failures.length} problem(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(
  `[verify:boot-shims] PASS — ${checkedImports} boot-locked import(s) across ${BOOT_FILES.length} entry file(s) resolve, and each of the ${checkedSymbols} name(s) they import is exported by the file the boot lock keeps.`
);
