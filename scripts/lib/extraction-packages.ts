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
import { frameworkDir } from './framework-paths';

/**
 * The two aliased layers whose first-level entries leave with the engine. Each name is the whole
 * fact: `engine` yields the alias `@engine` and the directory `src/engine`, so a path cannot
 * disagree with the list.
 */
export const EXTRACTION_LAYERS = Object.freeze(['engine', 'features'] as const);

/** One aliased layer that leaves. */
export type ExtractionLayer = (typeof EXTRACTION_LAYERS)[number];

/**
 * Every tree the isolated rehearsal copies and compiles. `src/utils` travels with the layers but
 * answers no alias, so the panel has no path to chart it: support, not a package.
 */
export const EXTRACTION_TREES: readonly string[] = Object.freeze([
  ...EXTRACTION_LAYERS.map((layer) => frameworkDir(layer)),
  frameworkDir('utils'),
]);

/** A first-level entry that carries no runtime code of its own, so it is not a package. */
const NON_PACKAGE_ENTRY = /^(index\.tsx?|.*\.(test|interface|types|d)\.tsx?)$/;

/** Whether a folder carries TypeScript source outside its `__tests__`. */
function holdsSource(directory: string): boolean {
  return readdirSync(directory, { withFileTypes: true }).some((entry) =>
    entry.isDirectory()
      ? entry.name !== '__tests__' && holdsSource(path.join(directory, entry.name))
      : /\.tsx?$/.test(entry.name),
  );
}

/**
 * Package names one layer carries, sorted: a folder with source beneath it, or a top-level module.
 * These are exactly the entries the isolated build compiles, minus the barrel and the contracts.
 */
export function packagesUnder(root: string, layer: ExtractionLayer): string[] {
  const directory = path.join(root, frameworkDir(layer));
  const names: string[] = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '__tests__' || NON_PACKAGE_ENTRY.test(entry.name)) continue;

    const carriesCode = entry.isDirectory()
      ? holdsSource(path.join(directory, entry.name))
      : /\.tsx?$/.test(entry.name);
    if (carriesCode) names.push(entry.name.replace(/\.tsx?$/, ''));
  }

  return names.sort();
}
