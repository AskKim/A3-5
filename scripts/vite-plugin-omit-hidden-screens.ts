/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a module is switched off, its screen is no longer built into the app,
 * so a hidden screen costs nothing and cannot be precached.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only Vite plugin: reads the route modules in `src/components/routes/`, and for every route
 * whose module status is `hidden` swaps that screen's module for a stub
 * (`export const Name = () => null`), so the screen and its exclusive imports leave the module
 * graph, the bundle and the Workbox precache manifest.
 *
 * The same stub covers a module with no route: `MODULE_BUILD_STUBS` names the panels and format
 * readers only that module owns, and their imports are redirected here too, so plumbing that a
 * staying screen mounts directly does not have to ship beside it.
 *
 * It runs on the primary build and, through `worker.plugins` in `vite.config.ts`, on every Web Worker
 * build as well: Vite hands a worker only the config's `worker.plugins`, so without a second instance
 * a hidden module's code would stay in a worker chunk that the app bundle had already dropped. A
 * worker build resolves the same stubs but must not write the manifest — that is the primary build's
 * record of what it omitted.
 *
 * It also writes `dist/hidden-omitted.json`, so `scripts/verify-hidden-omission.ts` can check the
 * result without re-parsing the route folder, and a build that quietly kept a hidden screen is
 * visible.
 *
 * `apply: 'build'` keeps `npm run dev` unchanged: the dev server still serves every screen, which is
 * why the Admin page says hiding lands at the next build. The route modules are only read, never
 * edited.
 *
 * Two builds share this plugin. The keeper build passes no options and omits `MODULE_STATUS` exactly.
 * The owner's dev preview build passes `devPreview: true` (from `isDevPreviewRepo`), so a module that
 * build keeps on — `admin`, with everything it owns — is neither stubbed nor dropped from the
 * bundle. The flag is the same one `vite.config.ts` compiles into the app as `__PEDIGREE_DEV_PREVIEW__`,
 * so the bundle and the runtime registry cannot disagree about which screens this build ships.
 */

import path from 'node:path';
import type { Plugin } from 'vite';
import { hiddenBuildStubs, hiddenModuleIdsForBuild } from '../src/app/moduleHiderIds.ts';
import {
  HIDDEN_STUB_PREFIX,
  hiddenStubId,
  hiddenRouteIdsFor,
  hiddenStubSource,
  loadRouteSources,
  moduleKey,
  parseRouteScreens,
  planHiddenOmission,
  resolveScreenPath,
  resolveStubModule,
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
/** One `MODULE_BUILD_STUBS` row as the plugin holds it: the module that owns it and its export. */
interface StubTarget {
  readonly moduleId: string;
  readonly modulePath: string;
  readonly exportName: string;
}

export interface OmitHiddenScreensOptions {
  /** True for the owner's dev preview build, which keeps `DEV_PREVIEW_MODULES` on. */
  readonly devPreview?: boolean;
}

export function omitHiddenScreensPlugin(options: OmitHiddenScreensOptions = {}): Plugin {
  const devPreview = options.devPreview === true;
  let root = process.cwd();
  let screenPaths = new Map<string, string>();
  let stubPaths = new Map<string, StubTarget>();
  let appliedStubs = new Set<string>();
  let omitted: readonly OmittedScreen[] = [];
  /** One id for every omitted screen in this build, so the whole hide list costs one placeholder. */
  let screenStubId = '';
  let screenStubSource = '';
  let hiddenIds = hiddenModuleIdsForBuild(false);
  let auditBuild = false;
  let workerBuild = false;

  return {
    name: 'omit-hidden-screens',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
      workerBuild = config.isWorker;
    },
    buildStart() {
      // `npm run build:audit` ships every hidden module on purpose; the release build asks for none.
      auditBuild = process.env.PEDIGREE_HIDDEN_AUDIT === '1';
      hiddenIds = hiddenModuleIdsForBuild(auditBuild, devPreview);
      // A worker build has no routes and must not emit the manifest; only the stubs apply to it.
      if (!workerBuild) {
        const parsed = parseRouteScreens(loadRouteSources(root));
        omitted = planHiddenOmission(parsed, hiddenRouteIdsFor(parsed.routeIds, hiddenIds));
        // One placeholder for every omitted screen, not one per screen: each is a lazy route, so a
        // module per screen became a chunk per screen, and five hidden screens put five few-dozen-byte
        // chunks into the service-worker precache — one more file than the release build precaches,
        // which `verify:hidden-builds` reported as a precache overage under its owner/child scenario. The module
        // keeps every name a route imports, so the route table is untouched.
        const screenNames = [...new Set(omitted.map((screen) => screen.exportName))].sort();
        screenStubId = screenNames.length > 0 ? hiddenStubId('hiddenScreens') : '';
        screenStubSource =
          screenNames.length > 0 ? hiddenStubSource(screenNames.join(',')) : '';
        screenPaths = new Map(
          omitted.map((screen) => [
            resolveScreenPath(root, path.resolve(root, screen.importer), screen.modulePath),
            screen.exportName,
          ])
        );
      }

      stubPaths = new Map();
      appliedStubs = new Set();
      for (const stub of hiddenBuildStubs(hiddenIds)) {
        const resolved = resolveStubModule(root, stub.modulePath);
        if (resolved === null) {
          throw new Error(
            `hidden-omission: "${stub.moduleId}" is hidden and declares a stub for "${stub.modulePath}", but no module is there — fix the path in MODULE_BUILD_STUBS or delete the row.`
          );
        }
        stubPaths.set(resolved.key, {
          moduleId: stub.moduleId,
          modulePath: stub.modulePath,
          exportName: [stub.exportName, ...(stub.extraExports ?? [])].join(','),
        });
      }
    },
    async resolveId(source, importer) {
      if (importer === undefined) return null;
      if (screenPaths.size === 0 && stubPaths.size === 0) return null;
      let resolved: string;
      if (source.startsWith('.')) {
        resolved = moduleKey(path.resolve(path.dirname(importer), source));
      } else if (source.startsWith('@askkim/')) {
        // A package under `node_modules/@askkim/*` ships compiled JavaScript: resolve its real
        // entry, then compare by the extension-free key so a `.d.ts` path matches the same module.
        const target = await this.resolve(source, importer, { skipSelf: true });
        if (target === null) return null;
        resolved = moduleKey(target.id.split('?')[0]);
      } else {
        return null;
      }
      const stub = stubPaths.get(resolved);
      if (stub !== undefined) {
        appliedStubs.add(stub.modulePath);
        return hiddenStubId(stub.exportName);
      }
      const exportName = screenPaths.get(resolved);
      return exportName === undefined || screenStubId === '' ? null : screenStubId;
    },
    load(id) {
      if (screenStubId !== '' && id === screenStubId) return screenStubSource;
      return id.startsWith(HIDDEN_STUB_PREFIX)
        ? hiddenStubSource(id.slice(HIDDEN_STUB_PREFIX.length))
        : null;
    },
    generateBundle() {
      if (workerBuild) return;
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
            // Applied stubs only: a declared one that nothing imported is reported by the gate, so a
            // dead row cannot read as "the build dropped it".
            auditBuild,
            // Keeper builds are the only ones `verify:bundle-budget --reuse-keeper-dist` may reuse.
            devPreview,
            stubs: hiddenBuildStubs(hiddenIds)
              .filter((stub) => appliedStubs.has(stub.modulePath))
              .map((stub) => ({
                id: stub.moduleId,
                modulePath: stub.modulePath,
                exportName: stub.exportName,
              })),
          },
          null,
          2
        ),
      });
    },
  };
}
