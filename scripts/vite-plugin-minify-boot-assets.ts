/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two files that paint the first screen — `boot/guard.js` and
 * `boot/first-paint.css` — ship exactly as they are written in `public/`, comments and all, and
 * every installed copy keeps them in its precache. This plugin writes a minified copy into `dist/`
 * at build time, so the shipped bytes are smaller while the readable source stays in `public/` for
 * the next person to edit.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only Vite plugin (`scripts/vite-plugin-minify-boot-assets.ts`).
 *
 * `writeBundle` runs before `closeBundle`, which is where `vite-plugin-pwa` injects the precache
 * manifest, so the manifest records the minified size and revision rather than the source ones.
 * esbuild is already a Vite dependency, so no new package is added. Only the two named files are
 * touched: they are self-contained (no imports, no source maps), which is what makes a transform
 * safe here. A missing file is skipped, so a build that drops one does not fail.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { transformSync } from 'esbuild';
import type { Plugin } from 'vite';

/** The public files that ship as written and are worth minifying, with their esbuild loader. */
const BOOT_ASSETS: readonly { readonly file: string; readonly loader: 'js' | 'css' }[] = [
  { file: 'boot/guard.js', loader: 'js' },
  { file: 'boot/first-paint.css', loader: 'css' },
];

/**
 * Minifies the boot assets in the build output.
 *
 * @returns Vite plugin
 */
export function minifyBootAssetsPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'minify-boot-assets',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      for (const asset of BOOT_ASSETS) {
        const file = path.join(outDir, asset.file);
        if (!existsSync(file)) continue;
        const source = readFileSync(file, 'utf8');
        const result = transformSync(source, {
          loader: asset.loader,
          minify: true,
          legalComments: 'none',
        });
        writeFileSync(file, result.code);
      }
    },
  };
}
