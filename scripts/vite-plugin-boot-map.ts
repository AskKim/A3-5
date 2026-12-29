/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Records which source files ended up inside each built chunk, so a check can
 * say "this hidden module's code is in the bundle the first paint downloads" by file, not by guess.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only companion of `verify:hidden-boot`. Writes `node_modules/.cache/pedigree/boot-map.json`:
 *
 *   { "builtAt": "...", "chunks": { "assets/genetics-abc123.js": ["src/domain/geneticsEngine.ts"] } }
 *
 * Why the rollup hook and not the output files: a built chunk carries no source paths, only the name
 * rolldown gave its seed module, so a chunk that merged several modules is unattributable from
 * `dist/` alone. `generateBundle` has `chunk.modules`, the one exact answer.
 *
 * The map lives under `node_modules/.cache/`, never in `dist/`: it is build evidence for a gate, not
 * an asset, and a file in `dist/` would join the precache and the byte ceilings.
 *
 * Without this the check could only match chunk names, and a name match is wrong in both directions:
 * `calendarExport` is the `.ics` builder of an active module, and a hidden panel merged into a shared
 * chunk would not be named after it at all.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

/** Repo-relative path of the map, relative to the project root. */
const BOOT_MAP_RELATIVE_PATH = 'node_modules/.cache/pedigree/boot-map.json';

/** One entry per emitted chunk: file name in the bundle, and the source modules inside it. */
export interface BootMap {
  readonly builtAt: string;
  readonly chunks: Readonly<Record<string, readonly string[]>>;
}

/** Absolute path of the map for one project root. */
export function bootMapPath(root: string): string {
  return path.join(root, BOOT_MAP_RELATIVE_PATH);
}

/**
 * Writes the chunk → source-modules map at the end of the app build.
 *
 * Worker builds get no map: their chunks are a separate graph, and the boot closure is the app
 * entry's. Module ids are kept for this app's `src/` sources and for the extracted packages
 * installed under `node_modules/@askkim/*` — those packages belong to the app's modules, while any
 * other `node_modules` name says nothing about which app module owns it.
 *
 * @param root Project root; defaults to the process working directory
 * @returns A Vite plugin, build only
 */
export function bootMapPlugin(root = process.cwd()): Plugin {
  return {
    name: 'pedigree-boot-map',
    apply: 'build',
    generateBundle(_options, bundle) {
      const chunks: Record<string, string[]> = {};
      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type !== 'chunk') continue;
        const ids = Object.keys(output.modules ?? {});
        chunks[fileName] = ids
          .map((id) => path.relative(root, id).split(path.sep).join('/'))
          .filter((id) => id.startsWith('src/') || id.startsWith('node_modules/@askkim/'))
          .sort();
      }
      const map: BootMap = { builtAt: new Date().toISOString(), chunks };
      const target = bootMapPath(root);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, `${JSON.stringify(map, null, 2)}\n`);
    },
  };
}
