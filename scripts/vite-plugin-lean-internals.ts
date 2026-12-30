/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets a packed AI Studio lean snapshot load domain, hooks, and storage files
 * from a single local npm package (`node_modules/@pedigree/lean-internals/src/`) so the dev repo
 * stays under AI Studio's 1,000-file cap while keeping every keeper-facing screen raw and live.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Opt-in Vite resolver plugin (no-op unless `node_modules/@pedigree/lean-internals/src` exists on
 * disk). Mirrors TypeScript's `rootDirs: [".", "./node_modules/@pedigree/lean-internals"]` across
 * both primary and worker builds:
 * - Relative, `@domain/*`, and `@/*` imports that miss in `<root>/src/` fall back to
 *   `<root>/node_modules/@pedigree/lean-internals/src/...`.
 * - Relative imports originating inside `node_modules/@pedigree/lean-internals/src/...` that point
 *   at files remaining in `<root>/src/` (e.g. `src/app/*`) resolve back to `<root>/src/...`.
 * - Query/hash suffixes (`?raw`, `?worker`, etc.) are preserved verbatim.
 */

import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const INTERNALS_PKG_REL = path.join('node_modules', '@pedigree', 'lean-internals');
const RESOLVE_EXTENSIONS = ['', '.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.json'];

function tryResolveFile(basePath: string): string | null {
  for (const ext of RESOLVE_EXTENSIONS) {
    const candidate = basePath + ext;
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  for (const indexName of ['index.ts', 'index.tsx', 'index.js', 'index.mjs']) {
    const candidate = path.join(basePath, indexName);
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function splitQuery(specifier: string): { bare: string; suffix: string } {
  const idx = specifier.search(/[?#]/);
  if (idx < 0) return { bare: specifier, suffix: '' };
  return { bare: specifier.slice(0, idx), suffix: specifier.slice(idx) };
}

function isInsideDir(target: string, dir: string): boolean {
  const rel = path.relative(dir, target);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/**
 * Resolves packed lean-snapshot internals from `node_modules/@pedigree/lean-internals/src/`
 * when that package is installed; completely inert on full checkouts.
 */
export function leanInternalsPlugin(rootDir?: string): Plugin {
  let resolvedRoot = path.resolve(rootDir ?? process.cwd());
  let internalsRoot = path.resolve(resolvedRoot, INTERNALS_PKG_REL);
  let active = existsSync(path.join(internalsRoot, 'src'));

  return {
    name: 'pedigree:lean-internals',
    enforce: 'pre',
    configResolved(config) {
      resolvedRoot = path.resolve(rootDir ?? config.root);
      internalsRoot = path.resolve(resolvedRoot, INTERNALS_PKG_REL);
      active = existsSync(path.join(internalsRoot, 'src'));
    },
    resolveId(source, importer) {
      if (!active || !source || source.startsWith('\0') || source.startsWith('virtual:')) {
        return null;
      }

      const { bare, suffix } = splitQuery(source);
      const cleanImporter = importer ? splitQuery(importer).bare : '';
      const importerInInternals = cleanImporter !== '' && isInsideDir(cleanImporter, internalsRoot);

      let virtualTarget: string | null = null;
      if (bare === '@domain') {
        virtualTarget = path.join(resolvedRoot, 'src', 'domain');
      } else if (bare.startsWith('@domain/')) {
        virtualTarget = path.join(resolvedRoot, 'src', 'domain', bare.slice('@domain/'.length));
      } else if (bare.startsWith('@askkim/pedigree-host/domain/')) {
        virtualTarget = path.join(
          resolvedRoot,
          'src',
          'domain',
          bare.slice('@askkim/pedigree-host/domain/'.length)
        );
      } else if (bare.startsWith('@/')) {
        virtualTarget = path.join(resolvedRoot, bare.slice(2));
      } else if (path.isAbsolute(bare) && isInsideDir(bare, resolvedRoot)) {
        virtualTarget = bare;
      } else if (bare.startsWith('.') && cleanImporter) {
        const virtualImporter = importerInInternals
          ? path.resolve(resolvedRoot, path.relative(internalsRoot, cleanImporter))
          : cleanImporter;
        virtualTarget = path.resolve(path.dirname(virtualImporter), bare);
      }

      if (!virtualTarget || !isInsideDir(virtualTarget, resolvedRoot)) {
        return null;
      }

      const realMatch = tryResolveFile(virtualTarget);
      if (realMatch) {
        return importerInInternals ? realMatch + suffix : null;
      }

      const relFromRoot = path.relative(resolvedRoot, virtualTarget);
      const internalsMatch = tryResolveFile(path.join(internalsRoot, relFromRoot));
      if (internalsMatch) {
        return internalsMatch + suffix;
      }

      return null;
    },
  };
}
