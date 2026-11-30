/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a module is switched off, its screen is no longer built into the app,
 * so a hidden screen costs nothing and cannot be precached.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only Vite plugin: reads `src/App.tsx`, and for every route whose module status is `hidden`
 * swaps that screen's module for a stub (`export const Name = () => null`), so the screen and its
 * exclusive imports leave the module graph, the bundle and the Workbox precache manifest.
 *
 * It also writes `dist/hidden-omitted.json`, so `scripts/verify-hidden-omission.ts` can check the
 * result without re-parsing App.tsx, and a build that quietly kept a hidden screen is visible.
 *
 * `apply: 'build'` keeps `npm run dev` unchanged: the dev server still serves every screen, which is
 * why the Admin page says hiding lands at the next build. `src/App.tsx` is only read, never edited —
 * that is what keeps `BOOT_ENTRY_LOCK_CHECKSUMS` untouched.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { HIDDEN_MODULE_IDS } from '../src/app/moduleHiderIds.ts';
import {
  HIDDEN_STUB_PREFIX,
  hiddenStubId,
  hiddenRouteIdsFor,
  hiddenStubSource,
  parseRouteScreens,
  planHiddenOmission,
  resolveScreenPath,
  type OmittedScreen,
} from './hidden-omission-plan.ts';

/** Emitted next to `build.json`; read by the `verify:hidden-omission` gate. */
export const HIDDEN_OMITTED_MANIFEST = 'hidden-omitted.json';

/**
 * Swaps a hidden module's screen module for an empty stand-in at build time.
 *
 * With nothing hidden the plan is empty, so no module is redirected and the bundle is the one an
 * all-active build produces.
 *
 * @returns Vite plugin
 */
export function omitHiddenScreensPlugin(): Plugin {
  let root = process.cwd();
  let screenPaths = new Map<string, string>();
  let omitted: readonly OmittedScreen[] = [];

  return {
    name: 'omit-hidden-screens',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
    },
    buildStart() {
      const appFile = path.resolve(root, 'src/App.tsx');
      const source = fs.readFileSync(appFile, 'utf8');
      const parsed = parseRouteScreens(source);
      omitted = planHiddenOmission(
        parsed,
        hiddenRouteIdsFor(parsed.routeIds, HIDDEN_MODULE_IDS)
      );
      screenPaths = new Map(
        omitted.map((screen) => [
          resolveScreenPath(root, appFile, screen.modulePath),
          screen.exportName,
        ])
      );
    },
    resolveId(source, importer) {
      if (importer === undefined || screenPaths.size === 0 || !source.startsWith('.')) return null;
      const resolved = path.resolve(path.dirname(importer), source);
      const exportName = screenPaths.get(resolved);
      return exportName === undefined ? null : hiddenStubId(exportName);
    },
    load(id) {
      return id.startsWith(HIDDEN_STUB_PREFIX)
        ? hiddenStubSource(id.slice(HIDDEN_STUB_PREFIX.length))
        : null;
    },
    generateBundle() {
      // Emitted even when empty: an absent file must not look like a clean build.
      this.emitFile({
        type: 'asset',
        fileName: HIDDEN_OMITTED_MANIFEST,
        source: JSON.stringify(
          {
            omitted: omitted.map((screen) => ({
              id: screen.id,
              modulePath: screen.modulePath,
              exportName: screen.exportName,
              component: screen.component,
            })),
          },
          null,
          2
        ),
      });
    },
  };
}
