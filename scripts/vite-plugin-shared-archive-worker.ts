/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the archive worker as part of the app, so the worker and the page share one
 * copy of their common code instead of shipping two copies in the offline cache.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only Vite plugin for `PRECACHE-DEDUP-1`.
 *
 * Vite normally builds every `new Worker(new URL('./x.ts', import.meta.url))` as a separate Rollup/Rolldown
 * bundle. A worker that imports modules the app also uses then gets its own inline copy of them, and the
 * keeper precache pays for both copies. This plugin emits the archive worker entry as a chunk of the main
 * build and rewrites its `new Worker(...)` site to that emitted chunk, so the worker statically imports
 * the same shared chunks the page already loads.
 */

import path from 'node:path';
import type { Plugin } from 'vite';

const WORKER_RELATIVE_PATH = 'src/storage/archiveAndImport.worker.ts';
const WORKER_FILENAME = 'archiveAndImport.worker.ts';
const PLACEHOLDER = '__PEDIGREE_SHARED_ARCHIVE_WORKER_URL__';

const WORKER_URL_RE =
  /new\s+Worker\s*\(\s*(new\s+URL\s*\(\s*(['"])\.\/archiveAndImport\.worker\.ts\2\s*,\s*import\.meta\.url\s*\))/;

export function sharedArchiveWorkerPlugin(): Plugin {
  let workerFile = '';
  let workerReference = '';
  let rewroteSite = false;

  return {
    name: 'pedigree:shared-archive-worker',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      workerFile = path.resolve(config.root, WORKER_RELATIVE_PATH);
    },
    buildStart() {
      rewroteSite = false;
      workerReference = this.emitFile({
        type: 'chunk',
        id: workerFile,
        name: 'archiveAndImport.worker',
      });
    },
    transform(code, id) {
      if (!code.includes(WORKER_FILENAME) || !code.includes('new Worker')) return null;
      const next = code.replace(WORKER_URL_RE, (match, urlExpression: string) => {
        rewroteSite = true;
        return match.replace(
          urlExpression,
          `new URL(/* @vite-ignore */ ${JSON.stringify(PLACEHOLDER)}, import.meta.url)`
        );
      });
      return next === code ? null : { code: next, map: null };
    },
    renderChunk(code, chunk) {
      if (!code.includes(PLACEHOLDER)) return null;
      const target = this.getFileName(workerReference);
      const relative = path.posix.relative(path.posix.dirname(chunk.fileName), target);
      const url = relative.startsWith('.') ? relative : `./${relative}`;
      return { code: code.split(PLACEHOLDER).join(url), map: null };
    },
    buildEnd(error) {
      if (!error && !rewroteSite) {
        throw new Error(
          `shared-archive-worker: no new Worker(new URL('./${WORKER_FILENAME}', import.meta.url)) site found`
        );
      }
    },
  };
}
