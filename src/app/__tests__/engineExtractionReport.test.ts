/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The readiness panel is only honest while its rows still cover the packages the tree carries, and
 * its own header admits the copy can fall behind the barrels. So the suite reads the real folders
 * instead of trusting the prose: every `@engine` and `@features` package has exactly one row, no row
 * names a package that is gone, and no package is charted twice.
 *
 * It also keeps the panel's promises runnable. Each row cites the npm script that proves its
 * boundary, and the panel lists the commands that decide extraction, so a renamed script fails here
 * rather than leaving a reader chasing a command that no longer exists.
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

/** A top-level file that holds runtime code, rather than a type contract or a barrel. */
function isModuleFile(name: string): boolean {
  if (!name.endsWith('.ts') || name === 'index.ts') return false;
  return !/\.(interface|types|d)\.ts$/.test(name);
}

/**
 * Package names the tree carries under one layer.
 *
 * A folder is a package only when it holds the `index.ts` barrel its alias resolves to — `render`
 * and `viewport` are folders without one, so they are not on the edge — while a top-level module
 * such as `binaryEncoding.ts` is its own package. What never counts: the layer's `index.ts` barrel,
 * a `__tests__` folder, and a type contract (`featureModule.interface.ts`), which carries no code
 * that could move out on its own.
 */
function packagesUnder(layer: 'engine' | 'features'): string[] {
  const directory = path.join(SRC_DIR, layer);
  const names: string[] = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '__tests__' || entry.name === 'index.ts') continue;

    const bundled = entry.isDirectory() && existsSync(path.join(directory, entry.name, 'index.ts'));
    const singleModule = entry.isFile() && isModuleFile(entry.name);
    if (!bundled && !singleModule) continue;

    names.push(entry.name.replace(/\.ts$/, ''));
  }

  return names.sort();
}

/** Package names the panel charts under one layer, in list order. */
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
      const packages = packagesUnder(layer);
      expect(packages.length, `no ${layer} packages found — is SRC_DIR right?`).toBeGreaterThan(0);

      // `toEqual` on the sorted names reports a new, renamed and removed package alike.
      expect(chartedUnder(alias), `${alias} packages and ${alias} rows must agree`).toEqual(packages);
    });
  }

  it('charts no package the tree no longer carries', () => {
    for (const surface of EXTRACTION_SURFACES) {
      const [alias, name] = surface.path.split('/');
      const layer = alias.replace('@', '');

      expect(['engine', 'features'], `${surface.path} is not under a framework layer`).toContain(layer);
      expect(name, `${surface.path} names no package`).toBeTruthy();
      expect(
        existsSync(path.join(SRC_DIR, layer, name, 'index.ts')) ||
          existsSync(path.join(SRC_DIR, layer, `${name}.ts`)),
        `${surface.path} has neither an index.ts barrel nor a module file`
      ).toBe(true);
    }
  });

  it('cites only npm scripts the manifest still declares', () => {
    const scripts = declaredScripts();
    const scriptName = (command: string) => command.replace(/^npm run /, '');

    for (const surface of EXTRACTION_SURFACES) {
      expect(surface.owns.trim(), `${surface.path} needs a sentence saying what moves`).not.toBe('');
      expect(scripts, `${surface.path} cites a script that is gone: ${surface.provenBy}`).toContain(
        scriptName(surface.provenBy)
      );
    }

    for (const gate of EXTRACTION_PROOF_GATES) {
      expect(scripts, `the panel lists a script that is gone: ${gate}`).toContain(
        scriptName(gate)
      );
    }
  });
});
