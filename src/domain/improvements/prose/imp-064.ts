/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-064, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_064: ImprovementProse = {
  summary: 'Enhances GitHub Pages delivery and SEO discovery: configures GitHub repository description, homepage URL, and 16 topics; optimizes index.html with keyword-rich meta tags, canonical link, Open Graph preview tags, Twitter summary card, and Schema.org WebApplication structured data resolved from `%SITE_URL%` tokens instead of a hardcoded path; creates public/robots.txt, public/sitemap.xml, and public/404.html SPA router fallback templates; updates deploy-pages.yml to trigger on the release branch (originally both main and release, narrowed on 2026-11-29 so development on main cannot publish) while verifying robots.txt, sitemap.xml, and 404.html in distribution; and adds GitHub Pages status badges and direct web app launch links to README.md and package.json.',
  userIntent: 'Optimize all GitHub Pages for utility, setup, social preview cards, and search engine discoverability.',
  restorePlaybook: [
    'Preserve SEO meta tags, canonical link, Open Graph, and JSON-LD structured data in `index.html`, keeping the absolute URLs as `%SITE_URL%` tokens.',
    'Keep `public/robots.txt`, `public/sitemap.xml`, and `public/404.html` in place as `%SITE_URL%` / `%SITE_BASE%` templates; `scripts/siteIdentity.ts` fills them during the build.',
    'Ensure `.github/workflows/deploy-pages.yml` has no `push` trigger — publishing is a `workflow_dispatch` press, since this copy becomes `release` and `main` is where AI Studio codes — and that it verifies `dist/robots.txt` and `dist/sitemap.xml`.',
    'Keep `"homepage"` in `package.json` as the one authored site URL and live links in `README.md`; every other URL is derived from it.',
  ],
};
