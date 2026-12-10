/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The extraction rehearsal copies the engine and the features trees, and the
 * readiness panel charts one row per package inside them. Both read this one list. This suite pins
 * what counts as a package, so the two can never disagree about what leaves with the engine.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `scripts/lib/extraction-packages.ts` — `packagesUnder` and `holdsSource`. Each case builds a real
 * temporary tree, because the function reads the disk; nothing is mocked.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { EXTRACTION_LAYERS, EXTRACTION_TREES, packagesUnder } from '../../../scripts/lib/extraction-packages';

const roots: string[] = [];

function makeRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'pedigree-extract-'));
  roots.push(root);
  return root;
}

function writeFile(root: string, relativePath: string, contents = 'export const x = 1;\n'): void {
  const target = path.join(root, relativePath);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, contents);
}

afterEach(() => {
  while (roots.length > 0) {
    rmSync(roots.pop()!, { recursive: true, force: true });
  }
});

describe('extraction packages', () => {
  it('lists the aliased layers and every tree the rehearsal copies', () => {
    expect(EXTRACTION_LAYERS).toEqual(['engine', 'features']);
    expect(EXTRACTION_TREES).toEqual(['src/engine', 'src/features', 'src/utils']);
  });

  it('names a folder with source, a nested one, and a top-level module, then sorts them', () => {
    const root = makeRoot();
    writeFile(root, 'src/engine/zebra/index.ts');
    writeFile(root, 'src/engine/acme/deep/inner.ts');
    writeFile(root, 'src/engine/solo.ts');
    // Not packages: the barrel, a contract, a test file, and a folder with no source.
    writeFile(root, 'src/engine/index.ts');
    writeFile(root, 'src/engine/contract.interface.ts');
    writeFile(root, 'src/engine/thing.test.ts');
    mkdirSync(path.join(root, 'src/engine/empty'), { recursive: true });
    // A folder whose only source sits under `__tests__` carries no runtime code of its own.
    writeFile(root, 'src/engine/tests-only/__tests__/thing.test.ts');

    expect(packagesUnder(root, 'engine')).toEqual(['acme', 'solo', 'zebra']);
  });

  it('charts one layer without reading the other, and refuses a missing layer tree', () => {
    const root = makeRoot();
    writeFile(root, 'src/features/only-here/index.ts');

    expect(packagesUnder(root, 'features')).toEqual(['only-here']);
    // A layer tree that does not exist is a broken rehearsal, not an empty package list.
    expect(() => packagesUnder(root, 'engine')).toThrow(/ENOENT/);
  });
});
