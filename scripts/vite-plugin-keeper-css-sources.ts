/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops the keeper stylesheet from carrying utility classes that only
 * Admin and other screens the keeper build does not ship can use.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only Vite plugin. On a keeper build it walks the app entry through Vite's own resolver,
 * using the same hidden route/stub set as `omitHiddenScreensPlugin`, and injects one
 * `@source not "./…";` line into `src/index.css` for each source file the build leaves out.
 * Tailwind then drops candidates that live only in those files.
 *
 * The dev preview build (`devPreview: true`) and the audit build (`PEDIGREE_HIDDEN_AUDIT=1`) return
 * early and keep the stylesheet byte-for-byte unchanged, because their screens still need the
 * rules. The plugin runs before `tailwindcss()` in `vite.config.ts`, so Tailwind sees the extra
 * `@source not` lines as part of the stylesheet.
 */

import path from 'node:path';
import type { Plugin } from 'vite';
import {
  collectKeeperCssExclusions,
  keeperCssSourceNotLines,
} from './keeper-css-sources.ts';

export interface KeeperCssSourcesOptions {
  /** True for the owner's dev preview build, which keeps the Admin screens in the bundle. */
  readonly devPreview: boolean;
}

export function keeperCssSourcesPlugin(options: KeeperCssSourcesOptions): Plugin {
  let root = process.cwd();
  let exclusionLines: readonly string[] = [];

  return {
    name: 'pedigree:keeper-css-sources',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
    },
    async buildStart() {
      const audit = process.env.PEDIGREE_HIDDEN_AUDIT === '1';
      if (options.devPreview || audit) {
        exclusionLines = [];
        return;
      }
      const { excluded } = await collectKeeperCssExclusions({
        root,
        devPreview: options.devPreview,
        audit,
        resolveImport: async (specifier, importer) => {
          const resolved = await this.resolve(specifier, importer, { skipSelf: true });
          return resolved?.id ?? null;
        },
      });
      exclusionLines = keeperCssSourceNotLines(excluded, root);
    },
    transform(code, id) {
      if (exclusionLines.length === 0) return null;
      const file = path.resolve(id.split('?')[0]);
      if (file !== path.resolve(root, 'src/index.css')) return null;
      return { code: `${code}\n${exclusionLines.join('\n')}\n`, map: null };
    },
  };
}
