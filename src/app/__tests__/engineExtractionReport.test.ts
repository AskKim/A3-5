/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The panel promises every `@engine` and `@features` package will leave, and
 * names the command that proves each one. This suite keeps that honest against the tree: add,
 * rename or remove a package and the rows must follow, and a renamed npm script fails here too.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * "Package" and the layer list come from `scripts/lib/extraction-packages.ts`, the same file the
 * isolated rehearsal (`npm run verify:extraction`) copies and compiles from, so the chart and the
 * gate cannot each be counting a different set.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXTRACTION_LAYERS, packagesUnder } from '../../../scripts/lib/extraction-packages';
import { EXTRACTION_PROOF_GATES, EXTRACTION_SURFACES } from '../engineExtractionReport';

const ROOT_DIR = path.resolve(__dirname, '../../..');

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
  for (const layer of EXTRACTION_LAYERS) {
    const alias = `@${layer}`;
    it(`charts every ${alias} package exactly once`, () => {
      // `toEqual` on sorted names reports a new, renamed, removed or duplicated package alike.
      expect(chartedUnder(alias), `${alias} packages and ${alias} rows must agree`).toEqual(
        packagesUnder(ROOT_DIR, layer)
      );
    });
  }

  it('keeps every row under a framework layer', () => {
    // A row outside both aliases would be invisible to the checks above, so name it here.
    const aliases: string[] = EXTRACTION_LAYERS.map((layer) => `@${layer}`);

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
