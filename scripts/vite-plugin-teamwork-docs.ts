/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin room's Teamwork viewer reads the team files from this repo's own
 * copies. This plugin serves them while developing and writes them beside the build as plain
 * Markdown files the viewer fetches when it opens; they are not JavaScript, not precached, and not
 * written at all into a keeper build where Admin is hidden.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build and dev Vite plugin (`scripts/vite-plugin-teamwork-docs.ts`).
 *
 * Sources: `docs/agent/team/README.md` is this repo's copy;
 * `src/app/adminDocs/team/` holds the copies of `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`,
 * `OWNERSHIP.md` and `LANDED.md` (AskKim/buffy `main` `7ee2f02946128451db387f27bfad51cb5643c898`) because the viewer is built and
 * served from this repo.
 *
 * The files are emitted as `assets/teamwork/<name>.md`, not bundled into the Admin chunk: the text
 * is about 240 KiB, which would exceed the unchanged dev preview precache ceiling. They are plain
 * Markdown assets outside the service-worker precache glob (`**\/*.{js,css,html,ico,png,svg,wasm,
 * woff,woff2}`), so no bundle or precache number moves. The keeper build omits them with Admin.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { hiddenModuleIdsForBuild, isRouteVisibleWithHidden } from '../src/app/moduleHiderIds.ts';

/** The files the Teamwork viewer lists, in display order. */
const TEAMWORK_DOC_FILES: readonly { readonly id: string; readonly source: string }[] = [
  { id: 'README', source: 'docs/agent/team/README.md' },
  { id: 'STATE_OF_PLAY', source: 'src/app/adminDocs/team/STATE_OF_PLAY.md' },
  { id: 'OWNERSHIP', source: 'src/app/adminDocs/team/OWNERSHIP.md' },
  { id: 'LANDED', source: 'src/app/adminDocs/team/LANDED.md' },
];

function readTeamworkDocs(
  root: string,
  warnMissing: (source: string) => void
): Record<string, string> {
  const docs: Record<string, string> = {};
  for (const file of TEAMWORK_DOC_FILES) {
    const fullPath = path.join(root, ...file.source.split('/'));
    if (!existsSync(fullPath)) {
      warnMissing(file.source);
      continue;
    }
    docs[file.id] = readFileSync(fullPath, 'utf8');
  }
  return docs;
}

/**
 * Serves the team files as plain Markdown under `assets/teamwork/`.
 *
 * @param options - `devPreview` mirrors the build's own flag, so the dev preview keeps the files
 *   while a keeper build omits them with the hidden Admin module.
 * @returns Vite plugin
 */
export function teamworkDocsPlugin(options: { devPreview?: boolean } = {}): Plugin {
  let root = process.cwd();
  const devPreview = options.devPreview === true;
  const warnedMissing = new Set<string>();
  /** Prints one plain warning per missing file; a missing team doc never stops the build or dev server. */
  const warnMissing = (source: string): void => {
    if (warnedMissing.has(source)) return;
    warnedMissing.add(source);
    console.warn(`[teamwork-docs] Missing team doc ${source}. Skipping it in this build.`);
  };
  return {
    name: 'teamwork-docs',
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        const prefix = '/assets/teamwork/';
        const marker = url.lastIndexOf(prefix);
        if (marker === -1 || !url.endsWith('.md')) {
          next();
          return;
        }
        const id = url.slice(marker + prefix.length, -'.md'.length);
        const file = TEAMWORK_DOC_FILES.find((entry) => entry.id === id);
        if (!file) {
          next();
          return;
        }
        const fullPath = path.join(root, ...file.source.split('/'));
        if (!existsSync(fullPath)) {
          warnMissing(file.source);
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store, max-age=0');
          res.end('This file is not included in this build.\n');
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.end(readFileSync(fullPath, 'utf8'));
      });
    },
    generateBundle() {
      const auditBuild = process.env.PEDIGREE_HIDDEN_AUDIT === '1';
      const hiddenIds = hiddenModuleIdsForBuild(auditBuild, devPreview);
      if (!isRouteVisibleWithHidden(hiddenIds, 'admin')) return;
      const docs = readTeamworkDocs(root, warnMissing);
      for (const file of TEAMWORK_DOC_FILES) {
        if (!(file.id in docs)) continue;
        this.emitFile({
          type: 'asset',
          fileName: `assets/teamwork/${file.id}.md`,
          source: docs[file.id],
        });
      }
    },
  };
}
