/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds source files that import each other in a loop, so the compiler, the bundler and a reader can all follow the code in one direction.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The one static-module-graph cycle finder. `scripts/audit-layers.ts` fails the pre-landing
 * `verify:layers` gate on what this returns, and
 * `src/domain/__tests__/modularLayerArchitecture.test.ts` asserts the same list is empty, so the
 * two can never disagree about whether the tree is acyclic.
 *
 * It reads `import`/`export … from` specifiers only: a type-only import still counts, because the
 * cycle it creates is a real ordering problem for the module graph even when it erases at compile
 * time — that is exactly how `herdBossTables.ts` re-entered `herdBossImporter.ts`. Aliases
 * (`@engine/…`, `@features/…`, `@app/…`) resolve the same way the bundler resolves them.
 */

import fs from 'node:fs';
import path from 'node:path';
import { ENGINE_DIR, FEATURES_DIR, UTILS_DIR } from './framework-paths';

/** Directories whose modules are held to one direction; relative to the repository root. */
const MODULE_CYCLE_DIRS = [
  ENGINE_DIR,
  'src/domain',
  FEATURES_DIR,
  'src/app',
  'src/hooks',
  UTILS_DIR,
  'src/storage',
  'src/components',
  'src/native',
] as const;

const SKIPPED_DIRS = new Set(['__tests__', 'node_modules', 'dist']);
const IMPORT_SPECIFIER = /(?:import|export)\s+(?:type\s+)?[\s\S]*?from\s+['"]([^'"]+)['"]/g;

function walkNonTestSources(rootDir: string, relDir: string): string[] {
  const absDir = path.join(rootDir, relDir);
  if (!fs.existsSync(absDir)) return [];
  const found: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const childRel = path.posix.join(relDir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) found.push(...walkNonTestSources(rootDir, childRel));
      continue;
    }
    if (!/\.tsx?$/.test(entry.name)) continue;
    if (/\.(test|spec)\.tsx?$/.test(entry.name)) continue;
    found.push(childRel);
  }
  return found;
}

function resolveSpecifier(absFile: string, rootDir: string, spec: string): string | null {
  if (spec.startsWith('@engine/')) return path.join(rootDir, ENGINE_DIR, spec.slice(8));
  if (spec === '@engine') return path.join(rootDir, ENGINE_DIR, 'index');
  if (spec.startsWith('@features/')) return path.join(rootDir, FEATURES_DIR, spec.slice(10));
  if (spec === '@features') return path.join(rootDir, FEATURES_DIR, 'index');
  if (spec.startsWith('@utils/')) return path.join(rootDir, UTILS_DIR, spec.slice(7));
  if (spec === '@utils') return path.join(rootDir, UTILS_DIR, 'index');
  if (spec.startsWith('@app/')) return path.join(rootDir, 'src/app', spec.slice(5));
  if (spec === '@app') return path.join(rootDir, 'src/app/index');
  if (spec.startsWith('.')) return path.resolve(path.dirname(absFile), spec);
  return null;
}

function resolveFile(target: string): string | null {
  for (const candidate of [
    target,
    `${target}.ts`,
    `${target}.tsx`,
    path.join(target, 'index.ts'),
    path.join(target, 'index.tsx'),
  ]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

/**
 * Returns one `a -> b -> a` line per cycle, with repository-relative POSIX paths, sorted. An empty
 * array means the graph across `dirs` is acyclic.
 */
export function findModuleCycles(
  rootDir: string,
  dirs: readonly string[] = MODULE_CYCLE_DIRS,
  readFileText: (absFile: string) => string = (absFile) => fs.readFileSync(absFile, 'utf8')
): string[] {
  const files = dirs
    .flatMap((dir) => walkNonTestSources(rootDir, dir))
    .map((rel) => path.join(rootDir, rel));
  const adjacency = new Map<string, string[]>();

  for (const absFile of files) {
    const content = readFileText(absFile);
    const deps: string[] = [];
    IMPORT_SPECIFIER.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = IMPORT_SPECIFIER.exec(content)) !== null) {
      const target = resolveSpecifier(absFile, rootDir, match[1]);
      if (!target) continue;
      const resolved = resolveFile(target);
      if (resolved) deps.push(resolved);
    }
    adjacency.set(absFile, deps);
  }

  const state = new Map<string, 1 | 2>();
  const stack: string[] = [];
  const cycles: string[] = [];

  const visit = (node: string): void => {
    state.set(node, 1);
    stack.push(node);
    for (const next of adjacency.get(node) ?? []) {
      if (state.get(next) === 1) {
        const start = stack.indexOf(next);
        cycles.push(
          stack
            .slice(start)
            .concat(next)
            .map((file) => path.relative(rootDir, file).replace(/\\/g, '/'))
            .join(' -> ')
        );
      } else if (!state.get(next) && adjacency.has(next)) {
        visit(next);
      }
    }
    stack.pop();
    state.set(node, 2);
  };

  for (const file of files) {
    if (!state.get(file)) visit(file);
  }

  return cycles.sort();
}
