/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared engine now lives in `packages/engine/`, the submodule of
 * `AskKim/offline-pwa-engine`. Before it moved out of `src/`, the scripts and gates that read those
 * folders each wrote `src/engine` by hand, so the move would have meant thirty-odd edits and a broken
 * gate for every one missed. Now the three folder names are written here once. Another checkout or
 * root is one environment variable.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `scripts/lib/framework-paths.ts` — the one place the framework's three trees are named.
 *
 * `frameworkRoot()` reads `FRAMEWORK_ROOT` (default `packages/engine/`), so the same gates run
 * against another extracted checkout with no code change:
 *
 *   FRAMEWORK_ROOT=../offline-pwa-engine/ npm run verify:layers
 *
 * Every path is repository-relative and posix-shaped, because that is what the gates print and what
 * `verify:inventory` matches against the ledger. `ENGINE_DIR`, `FEATURES_DIR` and `UTILS_DIR` are read
 * once at import; a script that needs a non-default root calls `frameworkDir(layer, root)` instead.
 */

import fs from 'node:fs';
import path from 'node:path';

/** The three trees that leave with the engine. `src/utils` travels as support, not as a package. */
export const FRAMEWORK_LAYERS = Object.freeze(['engine', 'features', 'utils'] as const);

export type FrameworkLayer = (typeof FRAMEWORK_LAYERS)[number];

/** Command a fresh clone needs before any gate can read the engine submodule. */
export const ENGINE_SUBMODULE_FIX = 'git submodule update --init packages/engine';

/** Repository-relative root the framework trees hang under. Defaults to the `packages/engine/` submodule. */
export function frameworkRoot(): string {
  const raw = (process.env.FRAMEWORK_ROOT ?? 'packages/engine').trim().replace(/^\.\//, '');
  if (!raw || raw === '.') return '';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/** Repository-relative directory of one framework layer, e.g. `src/engine` or `packages/engine/src/engine`. */
export function frameworkDir(layer: FrameworkLayer, root: string = frameworkRoot()): string {
  return path.posix.join(root, 'src', layer);
}

export const ENGINE_DIR: string = frameworkDir('engine');
export const FEATURES_DIR: string = frameworkDir('features');
export const UTILS_DIR: string = frameworkDir('utils');

/** The `tsconfig.json` alias each layer answers, mapped to its directory. */
export const FRAMEWORK_ALIAS_DIRS: Readonly<Record<string, string>> = Object.freeze({
  '@engine': ENGINE_DIR,
  '@features': FEATURES_DIR,
  '@utils': UTILS_DIR,
});

/** Every framework tree, in the order the ledgers list them. */
export const FRAMEWORK_DIRS: readonly string[] = Object.freeze([ENGINE_DIR, FEATURES_DIR, UTILS_DIR]);

/** True when the engine submodule directory exists but holds no checked-out engine source. */
export function isEngineSubmoduleMissing(root: string = process.cwd()): boolean {
  const base = frameworkRoot();
  if (!base) return false;
  const engineDir = path.join(root, base, 'src', 'engine');
  return !fs.existsSync(engineDir) || fs.readdirSync(engineDir).length === 0;
}

/** Stop a gate with one clear line when the engine submodule is not checked out. */
export function requireEngineSubmodule(prefix: string, root: string = process.cwd()): void {
  if (!isEngineSubmoduleMissing(root)) return;
  const base = frameworkRoot().replace(/\/$/, '') || 'packages/engine';
  console.error(
    `${prefix} FAIL — ${base} is empty (the engine submodule is not checked out). Run: ${ENGINE_SUBMODULE_FIX}`
  );
  process.exit(1);
}

/** Whether a repository-relative path sits inside one of the framework trees. */
export function isFrameworkPath(relPath: string): boolean {
  const normalised = relPath.replace(/\\/g, '/');
  return FRAMEWORK_DIRS.some((dir) => normalised === dir || normalised.startsWith(`${dir}/`));
}
