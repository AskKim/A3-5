/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds the source files the keeper build does not ship, so its stylesheet can
 * skip their utility classes without changing the dev preview or audit builds.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `vite-plugin-keeper-css-sources.ts` turns the result into `@source not` lines on `src/index.css`
 * for keeper builds only. A file ships when the app entry can reach it through imports, with the
 * hidden route screens and declared stubs replaced by their empty stand-ins exactly as the hidden
 * omission plugin does. Type-only imports stay in the walk on purpose: that keeps the keeper set a
 * superset of the real bundle, so only files that cannot be reached at all are excluded.
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseAst } from 'vite';
import { hiddenBuildStubs, hiddenModuleIdsForBuild } from '../src/app/moduleHiderIds.ts';
import {
  hiddenRouteIdsFor,
  loadRouteSources,
  parseRouteScreens,
  planHiddenOmission,
  resolveScreenPath,
  resolveStubModule,
} from './hidden-omission-plan.ts';

/** Extensions the walk can parse and follow. */
const MODULE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs'] as const;

/** Extensions Tailwind scans from its TypeScript `@source` allowlist. */
const STYLE_SOURCE_EXTENSIONS = ['.ts', '.tsx'] as const;

/** Resolves one import specifier to an absolute file path, or `null` when it is not a local file. */
export type ImportResolver = (specifier: string, importer: string) => Promise<string | null> | string | null;

export interface KeeperCssExclusionsOptions {
  /** Project root. */
  readonly root: string;
  /** True for the owner's dev preview build, which keeps Admin on. */
  readonly devPreview: boolean;
  /** True for `npm run build:audit`, which ships every hidden module. */
  readonly audit: boolean;
  /** Resolver for an import specifier; the plugin passes Vite's own `this.resolve`. */
  readonly resolveImport: ImportResolver;
}

/** One source file the keeper build leaves out. */
export interface KeeperCssExclusionSet {
  /** Absolute paths of every `.ts`/`.tsx` file outside `__tests__` that is not reachable. */
  readonly excluded: readonly string[];
  /** Absolute paths reachable from the app entry after hidden route screens and stubs are cut. */
  readonly reachable: readonly string[];
}

function isUnder(root: string, file: string): boolean {
  const relative = path.relative(root, file);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function parseLang(file: string): 'tsx' | 'ts' | 'jsx' | 'js' {
  if (file.endsWith('.tsx')) return 'tsx';
  if (file.endsWith('.ts')) return 'ts';
  if (file.endsWith('.jsx')) return 'jsx';
  return 'js';
}

/**
 * Every import-like specifier in one source file: static imports and exports, `import()`,
 * `require()` and `new URL(..., import.meta.url)` worker/asset references.
 */
export function moduleSpecifiers(file: string): readonly string[] {
  const text = fs.readFileSync(file, 'utf8');
  let ast: unknown;
  try {
    ast = parseAst(text, { lang: parseLang(file) });
  } catch (error) {
    throw new Error(
      `keeper-css-sources: cannot parse ${file}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
  const found: string[] = [];
  const add = (node: unknown): void => {
    if (node !== null && typeof node === 'object' && 'value' in node) {
      const value = (node as { value?: unknown }).value;
      if (typeof value === 'string') found.push(value);
    }
  };
  const walk = (node: unknown): void => {
    if (node === null || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    const record = node as Record<string, unknown>;
    const type = record.type;
    if (
      type === 'ImportDeclaration' ||
      type === 'ExportNamedDeclaration' ||
      type === 'ExportAllDeclaration'
    ) {
      add(record.source);
    } else if (type === 'ImportExpression') {
      add(record.source);
    } else if (
      type === 'CallExpression' &&
      record.callee !== null &&
      typeof record.callee === 'object' &&
      (record.callee as { type?: unknown }).type === 'Identifier' &&
      (record.callee as { name?: unknown }).name === 'require'
    ) {
      add((record.arguments as unknown[] | undefined)?.[0]);
    } else if (
      type === 'NewExpression' &&
      record.callee !== null &&
      typeof record.callee === 'object' &&
      (record.callee as { type?: unknown }).type === 'Identifier' &&
      (record.callee as { name?: unknown }).name === 'URL'
    ) {
      add((record.arguments as unknown[] | undefined)?.[0]);
    }
    for (const key of Object.keys(record)) {
      if (key !== 'parent') walk(record[key]);
    }
  };
  walk(ast);
  return found;
}

/** Lists every `.ts`/`.tsx` file Tailwind's `@source` allowlist reads under `src/`. */
export function listStyleSourceFiles(root: string): readonly string[] {
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '__tests__') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!STYLE_SOURCE_EXTENSIONS.some((extension) => entry.name.endsWith(extension))) continue;
      if (entry.name.endsWith('.d.ts')) continue;
      files.push(full);
    }
  };
  walk(path.join(root, 'src'));
  return files.sort();
}

function resolveModuleFile(base: string): string | null {
  const candidates = [
    base,
    ...MODULE_EXTENSIONS.map((extension) => `${base}${extension}`),
    ...MODULE_EXTENSIONS.map((extension) => path.join(base, `index${extension}`)),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // Try the next extension or index file.
    }
  }
  return null;
}

/** Absolute files the hidden omission plugin replaces with empty stubs in this build. */
function hiddenStubFiles(root: string, devPreview: boolean, audit: boolean): Set<string> {
  const hiddenIds = hiddenModuleIdsForBuild(audit, devPreview);
  const parsed = parseRouteScreens(loadRouteSources(root));
  const omitted = planHiddenOmission(parsed, hiddenRouteIdsFor(parsed.routeIds, hiddenIds));
  const stubs = new Set<string>();
  for (const screen of omitted) {
    const resolved = resolveModuleFile(
      resolveScreenPath(root, path.resolve(root, screen.importer), screen.modulePath)
    );
    if (resolved !== null) stubs.add(resolved);
  }
  for (const stub of hiddenBuildStubs(hiddenIds)) {
    const resolved = resolveStubModule(root, stub.modulePath);
    if (resolved !== null) stubs.add(resolved.file);
  }
  return stubs;
}

/**
 * Walks every source file the keeper app entry can reach and returns the `.ts`/`.tsx` files Tailwind
 * should stop scanning for that build.
 *
 * The dev preview and audit builds return no exclusions: a screen that ships in either build must
 * keep its styles.
 */
export async function collectKeeperCssExclusions(
  options: KeeperCssExclusionsOptions
): Promise<KeeperCssExclusionSet> {
  const { root, devPreview, audit, resolveImport } = options;
  if (devPreview || audit) return { excluded: [], reachable: [] };

  const stubs = hiddenStubFiles(root, devPreview, audit);
  const reachableAll = new Set<string>();
  const queue: string[] = [path.resolve(root, 'src/main.tsx')];

  while (queue.length > 0) {
    const file = queue.shift() as string;
    if (reachableAll.has(file) || stubs.has(file)) continue;
    if (!isUnder(root, file)) continue;
    if (!MODULE_EXTENSIONS.some((extension) => file.endsWith(extension))) continue;
    reachableAll.add(file);
    for (const specifier of moduleSpecifiers(file)) {
      const resolved = await resolveImport(specifier, file);
      if (resolved === null) continue;
      const clean = path.resolve(resolved.split('?')[0].split('#')[0]);
      if (isUnder(root, clean) && !reachableAll.has(clean)) queue.push(clean);
    }
  }

  const all = listStyleSourceFiles(root);
  const reachable = all.filter((file) => reachableAll.has(file));
  const reachableSet = new Set(reachable);
  const excluded = all.filter((file) => !reachableSet.has(file));
  return { excluded, reachable };
}

/** The `@source not` directives for `src/index.css`, one per excluded file. */
export function keeperCssSourceNotLines(excluded: readonly string[], root: string): readonly string[] {
  const srcDir = path.join(root, 'src');
  return excluded.map((file) => {
    const relative = path.relative(srcDir, file).split(path.sep).join('/');
    return `@source not "./${relative}";`;
  });
}
