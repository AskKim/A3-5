/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Switching a module off now takes its files with it. When the OCR parser is
 * hidden, its 6.7 MB tesseract engine never reaches `dist/`, so it is not on the CDN, not in the
 * release folder and not in an upload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only Vite plugin and the asset half of the Module Hider. `omitHiddenScreensPlugin` stubs a
 * hidden route's screen module, which covers imported code; it cannot touch `public/`, which Vite
 * copies verbatim. This plugin reads `MODULE_BUILD_PAYLOADS` through `hiddenBuildPayloads()`, and
 * for every payload owned by a module that is hidden deletes it from the output directory.
 *
 * It runs in `closeBundle` because that is the first hook after Vite has copied `public/` into
 * `dist/`. It then appends a `payloads` array to `dist/hidden-omitted.json` — the manifest
 * `omitHiddenScreensPlugin` emits — so `verify:hidden-omission` can check the build rather than the
 * intent. Registering it after the screen plugin is what makes that manifest readable here.
 *
 * A declared payload that is not on disk is reported, not fatal: the folder may legitimately be
 * absent from a fresh checkout before the vendor step. The gate is what turns that into a failure
 * when the file should have been there.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { hiddenBuildPayloads, hiddenModuleIdsForBuild } from '../src/app/moduleHiderIds.ts';
import { HIDDEN_OMITTED_MANIFEST } from './vite-plugin-omit-hidden-screens.ts';

/** One payload recorded in `dist/hidden-omitted.json`. */
interface RecordedPayload {
  readonly moduleId: string;
  readonly path: string;
  readonly bytes: number;
}

/** Total size of a file or, recursively, of a folder. */
function payloadBytes(target: string): number {
  const stat = fs.statSync(target);
  if (!stat.isDirectory()) return stat.size;
  return fs.readdirSync(target).reduce((sum, entry) => sum + payloadBytes(path.join(target, entry)), 0);
}

/** Resolve a payload inside the output directory, refusing anything that points outside it. */
function payloadTarget(outDir: string, payloadPath: string): string {
  const target = path.resolve(outDir, payloadPath);
  const relative = path.relative(outDir, target);
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(
      `hidden-payloads: "${payloadPath}" in MODULE_BUILD_PAYLOADS must be a path inside dist/, not "${target}".`
    );
  }
  return target;
}

/** Append the removed payloads to the omission manifest the screen plugin wrote. */
function recordPayloads(outDir: string, payloads: readonly RecordedPayload[]): void {
  const manifestPath = path.join(outDir, HIDDEN_OMITTED_MANIFEST);
  let manifest: Record<string, unknown> = { omitted: [] };
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
  } catch {
    // The screen plugin emits the file even when nothing is omitted; a missing one is still written
    // below rather than skipped, so an empty manifest never looks like a clean build.
  }
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify({ ...manifest, payloads: [...payloads] }, null, 2)}\n`
  );
}

/**
 * Deletes a hidden module's own `public/` payloads from the build.
 *
 * @returns Vite plugin
 */
export function omitHiddenPayloadsPlugin(): Plugin {
  let outDir = path.resolve('dist');

  return {
    name: 'omit-hidden-payloads',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      // An audit build ships hidden payloads too, so the module stays inspectable.
      const auditBuild = process.env.PEDIGREE_HIDDEN_AUDIT === '1';
      const declared = hiddenBuildPayloads(hiddenModuleIdsForBuild(auditBuild));
      if (declared.length === 0) return;

      const removed: RecordedPayload[] = [];
      for (const payload of declared) {
        const target = payloadTarget(outDir, payload.path);
        if (!fs.existsSync(target)) {
          console.warn(
            `[hidden-payloads] \`${payload.moduleId}\` is hidden and declares "${payload.path}", but it is not in ${path.relative(process.cwd(), outDir)}/ — nothing to remove.`
          );
          continue;
        }
        const bytes = payloadBytes(target);
        fs.rmSync(target, { recursive: true, force: true });
        removed.push({ moduleId: payload.moduleId, path: payload.path, bytes });
      }

      recordPayloads(outDir, removed);
      const total = Math.round(removed.reduce((sum, payload) => sum + payload.bytes, 0) / 1024);
      console.log(
        removed.length === 0
          ? `[hidden-payloads] ${declared.length} hidden payload(s) declared, none present to remove.`
          : `[hidden-payloads] removed ${removed.length} hidden payload(s), ${total} KiB: ${removed
              .map((payload) => `${payload.path} (${payload.moduleId})`)
              .join(', ')}.`
      );
    },
  };
}
