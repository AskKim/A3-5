/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The panel promises every `@engine` and `@features` package will leave, and
 * names the command that proves each one. This suite keeps that honest against the tree: add,
 * rename or remove a package and the rows must follow, and a renamed npm script fails here too.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reads the real folders rather than trusting the prose. A package is a folder holding the
 * `index.ts` barrel its alias resolves to, or a top-level `.ts` module such as `binaryEncoding.ts`;
 * what never counts is the layer's own `index.ts`, a `__tests__` folder, a folder without a barrel
 * (`render`, `viewport`) and a type contract (`featureModule.interface.ts`).
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXTRACTION_PROOF_GATES, EXTRACTION_SURFACES } from '../engineExtractionReport';

const ROOT_DIR = path.resolve(__dirname, '../../..');
const SRC_DIR = path.join(ROOT_DIR, 'src');

/** The two layers that leave, and the alias each one answers to. */
const LAYERS = [
  { layer: 'engine', alias: '@engine' },
  { layer: 'features', alias: '@features' },
] as const;

/** Package names the tree carries under one layer, sorted. */
function packagesUnder(layer: 'engine' | 'features'): string[] {
  const directory = path.join(SRC_DIR, layer);
  const names: string[] = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '__tests__' || entry.name === 'index.ts') continue;

    const barrel =
      entry.isDirectory() && existsSync(path.join(directory, entry.name, 'index.ts'));
    const module =
      entry.isFile() && entry.name.endsWith('.ts') && !/\.(interface|types|d)\.ts$/.test(entry.name);
    if (!barrel && !module) continue;

    names.push(entry.name.replace(/\.ts$/, ''));
  }

  return names.sort();
}

/** Package names the panel charts under one layer, sorted. */
function chartedUnder(alias: string): string[] {
  return EXTRACTION_SURFACES.filter((surface) => surface.path.startsWith(`${alias}/`))
    .map((surface) => surface.path.slice(alias.length + 1))
    .sort();
}

/** The scripts `package.json` actually declares, so a cited gate can be checked. */
function declaredScripts(): string[] {
  const manifest = JSON.parse(readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  return Object.keys(manifest.scripts);
}

describe('engine extraction report drift guard', () => {
  for (const { layer, alias } of LAYERS) {
    it(`charts every ${alias} package exactly once`, () => {
      // `toEqual` on sorted names reports a new, renamed, removed or duplicated package alike.
      expect(chartedUnder(alias), `${alias} packages and ${alias} rows must agree`).toEqual(
        packagesUnder(layer)
      );
    });
  }

  it('keeps every row under a framework layer', () => {
    // A row outside both aliases would be invisible to the checks above, so name it here.
    const aliases: string[] = LAYERS.map(({ alias }) => alias);

    for (const surface of EXTRACTION_SURFACES) {
      expect(aliases, `${surface.path} is not under a framework layer`).toContain(
        surface.path.slice(0, surface.path.indexOf('/'))
      );
    }
  });

  it('cites only npm scripts the manifest still declares', () => {
    const scripts = declaredScripts();
    const scriptName = (command: string) => command.replace(/^npm run /, '');

    for (const surface of EXTRACTION_SURFACES) {
      expect(scripts, `${surface.path} cites a script that is gone: ${surface.provenBy}`).toContain(
        scriptName(surface.provenBy)
      );
    }

    for (const gate of EXTRACTION_PROOF_GATES) {
      expect(scripts, `the panel lists a script that is gone: ${gate}`).toContain(scriptName(gate));
    }
  });
});
