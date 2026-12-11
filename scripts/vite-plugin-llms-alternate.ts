/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Points machines at the plain-text guide for language models. The built page
 * head gains one line, `<link rel="alternate" type="text/markdown" href="…/llms.txt">`, so an agent
 * that reads the page head finds the short guide without guessing a URL.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `apply: 'build'` + `transformIndexHtml` with `order: 'pre'`, registered right after
 * `siteIdentityPlugin()` in `vite.config.ts`. `index.html` is boot-locked in
 * `src/domain/bootEntryLocks.ts`, so the tag is injected at build time and the file on disk is never
 * edited: no checksum changes and no relock.
 *
 * The href is absolute, because a relative `llms.txt` would resolve against `/<route>/` on a
 * prerendered page and 404. It comes from `resolveSiteIdentity`, the same resolver
 * `siteIdentityPlugin` and the prerender step call with the same base rule, so a build for the dev
 * copy names that base's `llms.txt` without a second source of truth, and no origin, base or
 * repository path is written here. The token `%SITE_URL%` cannot be used: `siteIdentityPlugin` substitutes it in its
 * own `order: 'pre'` hook, which runs before this one, so a token inserted here would ship raw.
 *
 * `scripts/prerender.ts` copies the transformed `dist/index.html` into every `dist/<route>/`, so the
 * one insertion reaches every prerendered page; the href stays the site-root address, which is where
 * `llms.txt` lives, on every route.
 */

import type { Plugin } from 'vite';
import { readCliBase, resolveSiteIdentity } from './siteIdentity.ts';

/** The one tag this plugin owns, matched loosely so a second build cannot add a duplicate. */
const ALTERNATE_TAG = /<link\b[^>]*rel="alternate"[^>]*type="text\/markdown"[^>]*>/gi;

/** The line the tag sits under: the canonical link, which every page carries exactly once. */
const CANONICAL_LINE = /^([\t ]*)<link\b[^>]*rel="canonical"[^>]*>[\t ]*$/m;

const LLMS_PATH = 'llms.txt';

export function llmsAlternateLinkPlugin(): Plugin {
  let href = `${resolveSiteIdentity().url}${LLMS_PATH}`;
  return {
    name: 'pedigree:llms-alternate',
    apply: 'build',
    configResolved(config) {
      // Mirror `siteIdentityPlugin` exactly: a CLI `--base` is a deployment target; Vite's own `/`
      // default is not, so the homepage in `package.json` decides the public address.
      const explicitBase = readCliBase() ?? (config.base === '/' ? undefined : config.base);
      href = `${resolveSiteIdentity({ rootDir: config.root, base: explicitBase }).url}${LLMS_PATH}`;
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (ALTERNATE_TAG.test(html)) return html;
        const canonical = CANONICAL_LINE.exec(html);
        if (!canonical) {
          throw new Error(
            'pedigree:llms-alternate: no <link rel="canonical"> in the page head to anchor the ' +
              'llms.txt link after. Refusing to guess a position.'
          );
        }
        const indent = canonical[1];
        const tag = `<link rel="alternate" type="text/markdown" href="${href}" />`;
        const next = html.replace(CANONICAL_LINE, (line) => `${line}\n${indent}${tag}`);
        const count = next.match(ALTERNATE_TAG)?.length ?? 0;
        if (count !== 1) {
          throw new Error(
            `pedigree:llms-alternate: expected exactly one llms.txt link after injection, found ${count}.`
          );
        }
        return next;
      },
    },
  };
}
