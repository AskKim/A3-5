/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Prompts Directory carries every markdown file under `/prompts/` inside the
 *   app so the corpus opens with no network. As plain JavaScript text those 111 files cost 712 KiB
 *   of the all-modules JavaScript total, which is why the next prompt file used to need a budget
 *   raise. This plugin gzips the corpus once at build time and the screen inflates it when it opens:
 *   the same text, the same screen, about 307 KiB on disk instead of 712.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build and dev Vite plugin (`scripts/vite-plugin-prompts-prose.ts`).
 *
 * `virtual:prompts-prose` resolves to one module whose default export is a base64 gzip payload of
 * `{"<url path>": "<markdown text>"}` for every `prompts/**\/*.md` file. The keys are the exact keys
 * the eager `import.meta.glob('/prompts/**\/*.md', { query: '?raw' })` used to produce
 * (`/prompts/<path>.md`), so `buildPromptsCatalogManifest` reads the corpus unchanged.
 *
 * Why gzip in the module and not per file: gzip sees the whole corpus, so the ratio is the file
 * set's own (about 0.33, plus 33% for base64 — 0.44 of source). A per-file transform would compress
 * each prompt alone and lose most of that. `node:zlib` runs at build time only; the browser side is
 * `fflate`, already a dependency for the archive and import bundles.
 *
 * The chunk stays a data chunk (`dataChunks` in `scripts/chunk-budget.json`): it is prose, not code,
 * and `verify-chunk-graph` bounds it by the markdown source it renders, so adding a prompt file still
 * needs no budget edit. It also stays precached, because the first offline open of the screen needs
 * it (IMP-088).
 *
 * In dev the payload is read per request, and a change to a prompt file invalidates the module so a
 * reload shows the edit (`hmr` is off for this project; a reload is the normal path).
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';
import {
  HUMAN_REGISTER_REVIEWED_ON,
  HUMAN_REGISTER_SECTIONS,
} from '../src/domain/humanAttentionRegister.ts';
import { ADMIN_WORKFLOWS } from '../src/app/adminWorkflows.ts';

/** The module id the Prompts Directory imports. */
const PROMPTS_PROSE_MODULE_ID = 'virtual:prompts-prose';

/** The module id the Admin rescue screens import for their gzipped data payload. */
const ADMIN_DATA_MODULE_ID = 'virtual:admin-data';

/** What Vite hands the `load` hook; the leading NUL keeps it out of other plugins' paths. */
const RESOLVED_PROMPTS_PROSE_MODULE_ID = `\0${PROMPTS_PROSE_MODULE_ID}`;
const RESOLVED_ADMIN_DATA_MODULE_ID = `\0${ADMIN_DATA_MODULE_ID}`;
const ADMIN_DOC_FILES = [
  'AGENT_EXPECTATIONS.md',
  'PRE_RELEASE_DEVICE_VERIFICATION.md',
  'PROJECT_RULES.md',
] as const;

const PROMPTS_DIR = 'prompts';
const MARKDOWN_SUFFIX = '.md';

/**
 * Reads every markdown file under `/prompts/`, keyed by its app path (`/prompts/<path>.md`).
 *
 * Dot files and dot directories are skipped, which is what the glob did: `prompts/.hidden.md` was
 * never in the corpus. A missing `/prompts/` yields an empty corpus rather than a failed build, so a
 * tree without the folder still builds.
 *
 * @param root - Absolute path of the project root.
 * @returns The corpus, keyed like the retired glob.
 */
function readPromptsCorpus(root: string): Record<string, string> {
  const corpus: Record<string, string> = {};
  const walk = (directory: string, urlPrefix: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const fullPath = path.join(directory, entry.name);
      const url = `${urlPrefix}/${entry.name}`;
      if (entry.isDirectory()) {
        // The preflight step library and its sweep reports are not keeper prompts; leaving them out
        // keeps the published corpus and its gzip payload within the 2,900 KB budget.
        if (url === '/prompts/preflight/uni') continue;
        walk(fullPath, url);
        continue;
      }
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(MARKDOWN_SUFFIX)) continue;
      corpus[url] = readFileSync(fullPath, 'utf8');
    }
  };
  const promptsDirectory = path.join(root, PROMPTS_DIR);
  if (!existsSync(promptsDirectory)) return corpus;
  walk(promptsDirectory, `/${PROMPTS_DIR}`);
  return corpus;
}

/**
 * Serves the prompt corpus as one gzipped module.
 *
 * @returns Vite plugin
 */
export function promptsProsePlugin(): Plugin {
  let root = process.cwd();
  return {
    name: 'prompts-prose-compressed',
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      if (id === PROMPTS_PROSE_MODULE_ID) return RESOLVED_PROMPTS_PROSE_MODULE_ID;
      if (id === ADMIN_DATA_MODULE_ID) return RESOLVED_ADMIN_DATA_MODULE_ID;
      return null;
    },
    load(id) {
      if (id === RESOLVED_PROMPTS_PROSE_MODULE_ID) {
        const json = JSON.stringify(readPromptsCorpus(root));
        const payload = gzipSync(Buffer.from(json, 'utf8'), { level: 9 }).toString('base64');
        return `export default ${JSON.stringify(payload)};`;
      }
      if (id === RESOLVED_ADMIN_DATA_MODULE_ID) {
        const adminDocs: Record<string, string> = {};
        for (const name of ADMIN_DOC_FILES) {
          const docPath = path.join(root, 'src', 'app', 'adminDocs', name);
          if (!existsSync(docPath)) {
            console.warn(
              `[prompts-prose-compressed] Missing Admin doc src/app/adminDocs/${name}. Using a short notice in this build.`
            );
            adminDocs[name] = 'This file is not present in this build.';
            continue;
          }
          adminDocs[name] = readFileSync(docPath, 'utf8');
        }
        // Only the fields the Admin screens render travel in the install payload. The register's
        // gate-only fields (`note`, `plan` and each evidence anchor's `contains`) stay in the
        // source of truth, and evidence paths are deduplicated into one table so repeated paths
        // cost one entry each. Displayed text is unchanged.
        const paths: string[] = [];
        const pathIndex = new Map<string, number>();
        const indexOfPath = (file: string): number => {
          const existing = pathIndex.get(file);
          if (existing !== undefined) return existing;
          const index = paths.length;
          pathIndex.set(file, index);
          paths.push(file);
          return index;
        };
        const sections = HUMAN_REGISTER_SECTIONS.map((section) => ({
          id: section.id,
          title: section.title,
          intro: section.intro,
          items: section.items.map((item) => [
            item.id,
            item.title,
            item.summary,
            item.action,
            item.doneWhen,
            item.tier,
            item.evidence.map((evidence) => indexOfPath(evidence.path)),
          ]),
        }));
        const readOptional = (relativePath: string): string => {
          const filePath = path.join(root, relativePath);
          return existsSync(filePath) ? readFileSync(filePath, 'utf8') : '';
        };
        const json = JSON.stringify({
          humanAttentionRegister: {
            reviewedOn: HUMAN_REGISTER_REVIEWED_ON,
            paths,
            sections,
          },
          adminDocs,
          workflows: ADMIN_WORKFLOWS,
          suggestionsBacklog: readOptional('docs/plans/suggestions-backlog.md'),
          storageStressSites: readOptional('src/app/adminDocs/storageStressSites.json'),
        });
        const payload = gzipSync(Buffer.from(json, 'utf8'), { level: 9 }).toString('base64');
        return `export default ${JSON.stringify(payload)};`;
      }
      return null;
    },
    configureServer(server) {
      const invalidate = (file: string): void => {
        if (!file.toLowerCase().endsWith(MARKDOWN_SUFFIX)) return;
        if (!file.split(path.sep).includes(PROMPTS_DIR)) return;
        const module = server.moduleGraph.getModuleById(RESOLVED_PROMPTS_PROSE_MODULE_ID);
        if (module) server.moduleGraph.invalidateModule(module);
      };
      for (const event of ['add', 'change', 'unlink'] as const) server.watcher.on(event, invalidate);
    },
  };
}
