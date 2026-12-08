/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The readiness chart is only honest while it still covers the framework it claims to chart, so the
 * suite reads the real folders and compares instead of trusting the prose: every `src/engine` folder
 * and every `src/features` pack has exactly one row, no row names a folder that is gone, and every
 * switch id a row names is a module the registry actually ships. A folder added, renamed or removed
 * without its row (or a module id typo in a switch) fails here rather than shipping a chart that
 * disagrees with the tree.
 */

import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_MODULES } from '../ModuleHider';
import {
  buildEngineExtractionRows,
  FRAMEWORK_AREAS,
  type FrameworkLayer,
} from '../engineExtractionReport';

const SRC_DIR = path.resolve(__dirname, '../..');

/** Folder names under a framework layer, minus the suite directory. */
function frameworkFolders(layer: FrameworkLayer): string[] {
  return readdirSync(path.join(SRC_DIR, layer), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== '__tests__')
    .map((entry) => entry.name)
    .sort();
}

describe('engine extraction report drift guard', () => {
  it('charts every engine folder and feature pack exactly once', () => {
    for (const layer of ['engine', 'features'] as const) {
      const folders = frameworkFolders(layer);
      expect(folders.length, `no ${layer} folders found — is SRC_DIR right?`).toBeGreaterThan(0);

      const charted = FRAMEWORK_AREAS.filter((area) => area.layer === layer)
        .map((area) => area.id)
        .sort();

      // `toEqual` on the sorted lists catches a missing row, an extra row and a duplicate alike.
      expect(charted, `${layer} folders and ${layer} rows must agree one-for-one`).toEqual(folders);
    }
  });

  it('never charts the same area twice', () => {
    const keys = FRAMEWORK_AREAS.map((area) => `${area.layer}/${area.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('joins every row to a registered module, and names no unknown switch id', () => {
    const registered = new Set<string>(APP_MODULES.map((module) => module.id));

    for (const area of FRAMEWORK_AREAS) {
      const seen = new Set<string>();
      for (const id of area.switchModules) {
        expect(
          registered.has(id),
          `${area.layer}/${area.id} names an unregistered module id: ${id}`
        ).toBe(true);
        expect(seen.has(id), `${area.layer}/${area.id} lists ${id} twice`).toBe(false);
        seen.add(id);
      }
    }
  });

  it('renders one row per area, with the switch state the registry reports', () => {
    const rows = buildEngineExtractionRows();

    expect(rows).toHaveLength(FRAMEWORK_AREAS.length);
    for (const row of rows) {
      // The row keeps the area's own switch order, and each status is the registry's word for it.
      expect(row.switches.map((entry) => entry.id)).toEqual(row.area.switchModules);
      for (const entry of row.switches) {
        const registered = APP_MODULES.find((module) => module.id === entry.id);
        expect(entry.status, `${entry.id} is not a registered module`).toBe(registered?.status);
      }
    }
  });
});
