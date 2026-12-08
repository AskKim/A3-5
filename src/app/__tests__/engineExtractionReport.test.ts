/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The readiness chart is only honest while it still covers the framework it claims to chart, so the
 * suite reads the real folders and compares instead of trusting the prose: every `src/engine` folder
 * and every `src/features` pack has exactly one row, no row names a folder that is gone, and every
 * switch id is a module the registry actually ships.
 *
 * It also keeps the one editorial claim labelled as such. Nothing in the tree records which module
 * owns which folder, so the pairing is judgement; these tests pin that label, tie each charted folder
 * to the generated `MODULES.md` ledger, and stop a module being counted under two areas.
 */

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_MODULES } from '../ModuleHider';
import {
  AREA_SWITCH_MAPPING_BASIS,
  AREA_SWITCH_MAPPING_NOTE,
  buildEngineExtractionRows,
  FRAMEWORK_AREAS,
  type FrameworkLayer,
} from '../engineExtractionReport';

const ROOT_DIR = process.cwd();
const SRC_DIR = path.resolve(__dirname, '../..');

/** Folder names under a framework layer, minus the suite directory. */
function frameworkFolders(layer: FrameworkLayer): string[] {
  return readdirSync(path.join(SRC_DIR, layer), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== '__tests__')
    .map((entry) => entry.name)
    .sort();
}

/**
 * Folder names the generated `MODULES.md` places under a layer.
 *
 * The ledger is produced by `npm run list:modules` and gated by `list-modules --check`, so it is the
 * checked statement of which files this repo calls framework; comparing against it ties the chart to
 * something already verified rather than to the chart's own copy.
 */
function ledgerFolders(layer: FrameworkLayer, ledger: string): string[] {
  const folders = new Set<string>();
  for (const match of ledger.matchAll(/^\| `(src\/[^`]+)` \|/gm)) {
    const segments = match[1].split('/');
    if (segments.length < 4 || segments[0] !== 'src' || segments[1] !== layer) continue;
    folders.add(segments[2]);
  }
  return [...folders].sort();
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

  it('ties every charted folder to the generated MODULES.md ledger', () => {
    const ledger = readFileSync(path.join(ROOT_DIR, 'MODULES.md'), 'utf8');

    for (const layer of ['engine', 'features'] as const) {
      // The ledger and the tree describe the same folders, so a ledger that fell behind is caught
      // here as well as by `list-modules --check`.
      expect(ledgerFolders(layer, ledger), `MODULES.md disagrees with src/${layer}`).toEqual(
        frameworkFolders(layer)
      );

      for (const area of FRAMEWORK_AREAS.filter((entry) => entry.layer === layer)) {
        expect(
          ledger.includes(`| \`src/${layer}/${area.id}/`),
          `MODULES.md lists no framework module under src/${layer}/${area.id}`
        ).toBe(true);
      }
    }
  });

  it('labels the switch match as editorial instead of implying a measured one', () => {
    expect(AREA_SWITCH_MAPPING_BASIS).toBe('editorial');
    expect(AREA_SWITCH_MAPPING_NOTE).toMatch(/editorial/);

    for (const row of buildEngineExtractionRows()) {
      expect(
        row.switchBasis,
        `${row.area.layer}/${row.area.id} claims a non-editorial match`
      ).toBe(AREA_SWITCH_MAPPING_BASIS);
    }
  });

  it('never charts the same area twice', () => {
    const keys = FRAMEWORK_AREAS.map((area) => `${area.layer}/${area.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('matches each module to one area only, and to a registered module', () => {
    const registered = new Set<string>(APP_MODULES.map((module) => module.id));
    const owners = new Map<string, string>();

    for (const area of FRAMEWORK_AREAS) {
      const seen = new Set<string>();
      for (const id of area.switchModules) {
        expect(
          registered.has(id),
          `${area.layer}/${area.id} names an unregistered module id: ${id}`
        ).toBe(true);
        expect(seen.has(id), `${area.layer}/${area.id} lists ${id} twice`).toBe(false);
        seen.add(id);

        // A module counted under two areas would inflate one readiness claim with the other's state.
        expect(
          owners.has(id),
          `${id} is matched to both ${owners.get(id)} and ${area.layer}/${area.id}`
        ).toBe(false);
        owners.set(id, `${area.layer}/${area.id}`);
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
