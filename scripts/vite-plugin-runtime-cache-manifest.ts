/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes the list of visit-cache files this build still ships, beside
 * `build.json`, so a new worker keeps an unchanged cached page and drops only what changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only Vite plugin emitting `runtime-cache-names.json` into `dist/`. The worker reads it from
 * the precache at `activate` (so it works offline) and prunes each runtime cache entry by entry.
 * Hashed chunk names (`DevelopmentRouteView-*`, `improvement-registry-*`, `rationales-*`) are
 * recorded with `null`: their name is the hash. OCR files keep stable names, so each is recorded
 * with the SHA-256 of the shipped file and the worker compares the cached body's hash.
 *
 * The list is written in `writeBundle`, after `omitHiddenPayloadsPlugin` has removed any hidden
 * payload from `dist/` (a keeper build drops `ocr/**` whole), so it names only files this build
 * actually ships. `writeBundle` still runs before vite-plugin-pwa's `closeBundle` precache glob,
 * like the prerender step whose pages enter the same precache.
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { hiddenBuildPayloads, hiddenModuleIdsForBuild } from '../src/app/moduleHiderIds.ts';
import {
  RUNTIME_CACHE_MANIFEST_FILE,
  type RuntimeCacheManifest,
} from '../src/domain/runtimeCachePrune.ts';

const DIAGNOSTICS_CHUNK = /^assets\/(?:improvement-registry|rationales)-[\w-]+\.js$/;
const ON_DEMAND_CHUNK = /^assets\/DevelopmentRouteView-[\w-]+\.js$/;
const OCR_FILE = /^ocr\/(?:worker\.min\.js|tesseract-core-[\w.-]+\.wasm\.js|eng\.traineddata\.gz)$/;

export function runtimeCacheManifestPlugin(): Plugin {
  let outDir = path.resolve('dist');
  let diagnostics: string[] = [];
  let onDemand: string[] = [];
  return {
    name: 'emit-runtime-cache-manifest',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    generateBundle(_options, bundle) {
      const fileNames = Object.keys(bundle);
      diagnostics = fileNames.filter((name) => DIAGNOSTICS_CHUNK.test(name)).sort();
      onDemand = fileNames.filter((name) => ON_DEMAND_CHUNK.test(name)).sort();
    },
    async writeBundle() {
      const ocrHashes: Record<string, string | null> = {};
      // `omitHiddenPayloadsPlugin` deletes a hidden payload (a keeper build drops `ocr/**`) in a
      // later `closeBundle`, so ask the same payload list here instead of reading `dist/ocr`.
      const hiddenPayloads = hiddenBuildPayloads(
        hiddenModuleIdsForBuild(process.env.PEDIGREE_HIDDEN_AUDIT === '1')
      ).map((payload) => payload.path.replace(/\/$/, ''));
      const isHidden = (name: string): boolean =>
        hiddenPayloads.some((hiddenPath) => name === hiddenPath || name.startsWith(`${hiddenPath}/`));
      try {
        const ocrDir = path.join(outDir, 'ocr');
        const entries = await fs.readdir(ocrDir, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isFile()) continue;
          const name = `ocr/${entry.name}`;
          if (!OCR_FILE.test(name) || isHidden(name)) continue;
          const bytes = await fs.readFile(path.join(ocrDir, entry.name));
          ocrHashes[name] = crypto.createHash('sha256').update(bytes).digest('hex');
        }
      } catch {
        // The OCR directory is optional for this list: without it no cached OCR entry matches,
        // and the worker drops them rather than keeping an unknown file.
      }

      const manifest: RuntimeCacheManifest = {
        version: 1,
        caches: {
          'diagnostics-chunks': Object.fromEntries(diagnostics.map((name) => [name, null])),
          'on-demand-chunks': Object.fromEntries(onDemand.map((name) => [name, null])),
          'ocr-engine': ocrHashes,
        },
      };
      await fs.writeFile(
        path.join(outDir, RUNTIME_CACHE_MANIFEST_FILE),
        JSON.stringify(manifest, null, 2)
      );
    },
  };
}
