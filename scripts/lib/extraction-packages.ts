/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One answer to "what leaves with the engine?" — the two aliased layers and
 * the packages inside them — so the isolated-build rehearsal and the readiness panel cannot each
 * count something different. Add a folder under a layer and both see it; there is no second list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `scripts/rehearse-engine-extraction.ts` (`npm run verify:extraction`) copies `EXTRACTION_TREES`
 * and compiles them, and `src/app/__tests__/engineExtractionReport.test.ts` charts one row per
 * `packagesUnder`. A package is a first-level entry under an aliased layer that carries runtime
 * code — a folder with TypeScript beneath it, or a top-level module. Never a package: the layer's
 * own `index.ts`, a `__tests__` folder, a test file, and a type contract, which carries no code
 * that could move out on its own. `tsconfig.engine.json` mirrors these trees, and the rehearsal
 * asserts it does, so the compile scope and this list cannot drift either.
 */

import { readdirSync } from 'node:fs';
import path from 'node:path';

/** One aliased layer that leaves, with the directory the tree keeps it in. */
export interface ExtractionLayer {
  readonly layer: 'engine' | 'features';
  readonly alias: string;
  readonly directory: string;
}

/** The two aliased layers whose first-level entries leave with the engine. */
export const EXTRACTION_LAYERS: readonly ExtractionLayer[] = Object.freeze([
  { layer: 'engine', alias: '@engine', directory: 'src/engine' },
  { layer: 'features', alias: '@features', directory: 'src/features' },
]);

/**
 * Trees the rehearsal also copies and compiles, though no alias reaches them, so the panel has no
 * path to chart: they travel with the layers, but they are not packages.
 */
export const EXTRACTION_SUPPORT_TREES: readonly string[] = Object.freeze(['src/utils']);

/** Every tree the isolated rehearsal copies and compiles, in one list. */
export const EXTRACTION_TREES: readonly string[] = Object.freeze([
  ...EXTRACTION_LAYERS.map(({ directory }) => directory),
  ...EXTRACTION_SUPPORT_TREES,
]);

/** A first-level entry that carries no runtime code of its own, so it is not a package. */
const NON_PACKAGE_ENTRY = /^(index\.tsx?|.*\.(test|interface|types|d)\.tsx?)$/;

/** Whether a first-level entry name is outside the package list on purpose. */
export function isNonPackageEntry(name: string): boolean {
  return NON_PACKAGE_ENTRY.test(name);
}

/** Whether a folder carries TypeScript source outside its `__tests__`. */
function holdsSource(directory: string): boolean {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__' && holdsSource(entryPath)) return true;
      continue;
    }
    if (/\.tsx?$/.test(entry.name)) return true;
  }
  return false;
}

/**
 * Package names one layer carries, sorted: a folder with source beneath it, or a top-level module.
 * These are exactly the entries the isolated build compiles, minus the barrel and the contracts.
 */
export function packagesUnder(root: string, layer: ExtractionLayer['layer']): string[] {
  const directory = path.join(root, 'src', layer);
  const names: string[] = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '__tests__' || isNonPackageEntry(entry.name)) continue;

    const bundled = entry.isDirectory() && holdsSource(path.join(directory, entry.name));
    const module = entry.isFile() && /\.tsx?$/.test(entry.name);
    if (!bundled && !module) continue;

    names.push(entry.name.replace(/\.tsx?$/, ''));
  }

  return names.sort();
}
