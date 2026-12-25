/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the built site is indexable before the owner spends a sitting
 * claiming it in Search Console and Bing: every sitemap URL is a real page, every page names
 * itself, every page has readable copy and valid structured data, and no big developer file is
 * sitting in a crawler's path.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Standing Indexability Gate (`npm run verify:indexability`).
 *
 * Runs against `dist/` after `npm run build`, so it cannot live inside `npm run verify`. It is the
 * code half of the crawl rubric's verification dimension: what the owner's console step needs is
 * proven here first, so a property is never verified against a surface that is still moving.
 *
 * Checks, one per crawl-audit dimension:
 *   1. URL space — the sitemap lists exactly the landing page plus one page per deep-linkable
 *      screen, each resolving to an emitted `index.html`, with no duplicates.
 *   2. Canonicals — every page carries one absolute, self-referential canonical, and no canonical
 *      names a `?route=` alias (the alias canonicalises to the path, it is not a second page).
 *   3. Crawler-visible content — the prerendered intro region of every page has one `<h1>`, at
 *      least seven real path anchors and at least 300 characters of text without JavaScript.
 *   4. Head metadata — title, description, Open Graph and Twitter descriptions agree per page.
 *   5. Structured data — every JSON-LD block parses, no `@id` repeats within a page, the landing
 *      page carries exactly one `WebApplication`, and every page carries one `WebPage` (matching
 *      its canonical) and one `BreadcrumbList`.
 *   6. Soft-404 control — `404.html` exists with `noindex` and a phone viewport meta, explains the address it was served
 *      for instead of redirecting automatically, links back to the app, prints that address, says
 *      that a switched-off screen is not in this build, and names every hidden screen's address;
 *      no emitted file stands in for an unknown path; the worker knows every screen and answers
 *      with the 404 document.
 *   7. Crawl budget — the prompt corpus is not in the crawlable static root, no reachable file
 *      above 100 KB exists outside JS and CSS, and every non-asset file above 50 KB is blocked
 *      in every `robots.txt` crawler group.
 *   8. Verification plumbing — the ownership meta tags, `BingSiteAuth.xml` and the IndexNow key
 *      file are present exactly when their build secrets are set, never as placeholders.
 *   9. Authored copy parity — the landing introduction in `index.html` says exactly what
 *      `LANDING_PAGE_COPY` writes over it at build time, so the dev shell and the emitted page
 *      cannot drift apart.
 *
 * Usage: `tsx scripts/verify-indexability.ts [--dist=dist] [--base=/Pedigree/]`
 *
 * Without `--base` it reads the base the build actually baked into `dist/index.html`, then falls
 * back to the build's own resolution (explicit flag, `GITHUB_REPOSITORY`, `package.json#homepage`),
 * so a copy deployed at the domain root is verified as built instead of being told it moved.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { HIDDEN_MODULE_IDS } from '../src/app/moduleHiderIds';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../src/domain/deepLinkRoutes';
import { routeSlugFor } from '../src/domain/routePaths';
import { planOfflineNavigation } from '../src/domain/swNavigationPlan';
import { visibleDeepLinkRoutes } from './hidden-omission-plan';
import { resolveBuiltBase, resolveSiteIdentity } from './siteIdentity';
import { LANDING_PAGE_COPY } from './prerender';

const INTRO_START = '<!-- PRERENDER_INTRO_START -->';
const INTRO_END = '<!-- PRERENDER_INTRO_END -->';
const MIN_TEXT_CHARS = 300;
const MIN_ANCHORS = 7;
const MAX_REACHABLE_BYTES = 100 * 1024;
const EXEMPT_EXTENSIONS = new Set(['.js', '.css', '.map']);
/** Crawl-guide §5: a non-page artifact above 50 KB must be blocked in robots.txt. */
const MAX_CRAWL_TRAP_BYTES = 50 * 1024;
const TRAP_EXEMPT_EXTENSIONS = new Set([
  '.js',
  '.css',
  '.map',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.woff',
  '.woff2',
  '.wasm',
]);

/**
 * Utilities only prose can write: no class in `src/**\/*.{ts,tsx}` spells one, so a hit means the
 * stylesheet is being compiled from a doc comment, a plan or a gate script rather than from the app.
 * They are compared against a copy of the CSS with its selector escapes undone (`.h-\\[20px\\]`
 * reads as `.h-[20px]`), which is how the class is written in the prose that leaks it.
 */
const PROSE_ONLY_CSS_TOKENS: ReadonlyArray<string> = ['min-w-[<n>px]', 'h-[20px]', 'min-h-[16px]'];

/**
 * A bracket rule whose property carries a hyphen (`aspect-ratio`) or a `--` prefix is authored CSS.
 * A single word is a CSS property only when it is one of these; `[verify:indexability]` and
 * `[plans:claim]` compile from prose and read as commands, not properties. Extend the list when the
 * app gains a real single-word property, never to quiet a command name.
 */
const SINGLE_WORD_CSS_PROPERTIES = new Set([
  'all',
  'appearance',
  'background',
  'border',
  'clip',
  'color',
  'content',
  'cursor',
  'display',
  'filter',
  'float',
  'font',
  'gap',
  'grid',
  'inset',
  'isolation',
  'list',
  'margin',
  'mask',
  'opacity',
  'outline',
  'overflow',
  'padding',
  'position',
  'quotes',
  'resize',
  'text',
  'transform',
  'transition',
  'visibility',
  'zoom',
]);

function readArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const match = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  return match?.slice(prefix.length);
}

function readText(filePath: string): string {
  return readFileSync(filePath, 'utf8');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function introRegion(html: string, page: string, problems: string[]): string {
  const start = html.indexOf(INTRO_START);
  const end = html.indexOf(INTRO_END);
  if (start === -1 || end === -1 || end < start) {
    problems.push(`${page}: the prerendered intro region is missing — the page has no static copy.`);
    return '';
  }
  return html.slice(start + INTRO_START.length, end);
}

function textWithoutMarkup(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\b[^>]*>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface JsonLdBlock {
  type: string;
  id: string | null;
  description: string | null;
  url: string | null;
  raw: Record<string, unknown>;
}

function collectJsonLd(html: string, page: string, problems: string[]): JsonLdBlock[] {
  const blocks: JsonLdBlock[] = [];
  for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(match[1]);
    } catch {
      // Reported via problems array for invalid JSON-LD.
      problems.push(`${page}: a JSON-LD block does not parse as JSON.`);
      continue;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      problems.push(`${page}: a JSON-LD block is not a single object.`);
      continue;
    }
    const record = parsed as Record<string, unknown>;
    blocks.push({
      type: typeof record['@type'] === 'string' ? record['@type'] : '(no @type)',
      id: typeof record['@id'] === 'string' ? record['@id'] : null,
      description: typeof record.description === 'string' ? record.description : null,
      url: typeof record.url === 'string' ? record.url : null,
      raw: record,
    });
    if (typeof record['@type'] !== 'string') {
      problems.push(`${page}: a JSON-LD block has no @type.`);
    }
  }
  return blocks;
}

/** Every `@id` value in a block, including nested references, so a duplicate cannot hide. */
function collectIds(value: unknown, into: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectIds(item, into);
    return into;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record['@id'] === 'string') into.push(record['@id']);
    for (const [key, nested] of Object.entries(record)) {
      if (key === '@id') continue;
      collectIds(nested, into);
    }
  }
  return into;
}

function extractMetaContent(html: string, matcher: RegExp): string | null {
  return matcher.exec(html)?.[1] ?? null;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/**
 * `robots.txt` split into crawler groups. A named group replaces the `*` group instead of extending
 * it, so each group must carry the same exclusions on its own.
 */
function robotsCrawlerGroups(robotsTxt: string): string[][] {
  const groups: string[][] = [];
  let current: string[] | null = null;
  let seenRule = false;
  for (const raw of robotsTxt.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (/^user-agent:/i.test(line)) {
      if (!current || seenRule) {
        current = [];
        groups.push(current);
        seenRule = false;
      }
      current.push(line);
      continue;
    }
    if (!current) continue;
    seenRule = true;
    current.push(line);
  }
  return groups;
}

/** True when one crawler group has a `Disallow` rule that covers the artifact path. */
function groupBlocksPath(group: readonly string[], artifactPath: string): boolean {
  for (const line of group) {
    const match = /^disallow:\s*(\S+)\s*$/i.exec(line);
    if (!match) continue;
    const rule = match[1];
    if (rule === '/' || artifactPath.startsWith(rule)) return true;
  }
  return false;
}

export interface IndexabilityResult {
  problems: string[];
  pageCount: number;
  sitemapCount: number;
}

export function verifyIndexability(distDir: string, explicitBase?: string): IndexabilityResult {
  const problems: string[] = [];
  // Default to the base the build actually used; `package.json#homepage` is only a fallback for a
  // tree with no build yet, so a copy deployed at the root or a custom domain verifies as-is.
  const resolution = resolveSiteIdentity({ base: explicitBase ?? resolveBuiltBase(distDir) });
  const siteUrl = resolution.url.endsWith('/') ? resolution.url : `${resolution.url}/`;
  // Prerender, the sitemap rewrite and this gate all read the same visible set, so a page, its
  // sitemap entry and this expectation cannot drift apart when a module is hidden.
  const visibleRoutes = visibleDeepLinkRoutes(HIDDEN_MODULE_IDS);
  const minimumAnchors = Math.min(MIN_ANCHORS, visibleRoutes.length + 1);
  const pages: Array<{ file: string; url: string }> = [
    { file: 'index.html', url: siteUrl },
    ...visibleRoutes.map((name) => ({
      file: `${routeSlugFor(name)}/index.html`,
      url: `${siteUrl}${routeSlugFor(name)}/`,
    })),
  ];

  // 1. URL space.
  const sitemapPath = path.join(distDir, 'sitemap.xml');
  let sitemapLocations: string[] = [];
  try {
    sitemapLocations = [...readText(sitemapPath).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(
      (match) => match[1]
    );
  } catch {
    // Reported via problems array for missing sitemap.xml.
    problems.push('sitemap.xml is missing from dist/.');
  }
  const uniqueLocations = new Set(sitemapLocations);
  if (uniqueLocations.size !== pages.length) {
    problems.push(
      `sitemap.xml lists ${uniqueLocations.size} URL(s); the build emits ${pages.length} pages.`
    );
  }
  for (const location of uniqueLocations) {
    const relative = location.startsWith(siteUrl) ? location.slice(siteUrl.length) : null;
    const file = relative === null || relative === '' ? 'index.html' : `${relative.replace(/\/+$/, '')}/index.html`;
    try {
      statSync(path.join(distDir, file));
    } catch {
      // Reported via problems array for missing emitted page.
      problems.push(`sitemap URL ${location} names no emitted page (expected dist/${file}).`);
    }
  }

  const pageHtml = new Map<string, string>();
  const reachable = new Set<string>();

  for (const page of pages) {
    let html: string;
    try {
      html = readText(path.join(distDir, page.file));
    } catch {
      // Reported via problems array for missing page.
      problems.push(`${page.file}: page is missing from dist/.`);
      continue;
    }
    pageHtml.set(page.file, html);

    // 2. Canonicals.
    const canonicals = [
      ...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"[^>]*>/gi),
    ].map((match) => match[1]);
    if (canonicals.length !== 1) {
      problems.push(`${page.file}: expected exactly one canonical, found ${canonicals.length}.`);
    } else if (canonicals[0] !== page.url) {
      problems.push(
        `${page.file}: canonical "${canonicals[0]}" is not self-referential (expected "${page.url}").`
      );
    }
    if (canonicals.some((href) => href.includes('?route='))) {
      problems.push(`${page.file}: a canonical names the ?route= alias — the alias must canonicalise.`);
    }

    // 3. Crawler-visible content.
    const intro = introRegion(html, page.file, problems);
    const text = textWithoutMarkup(intro);
    if (text.length < MIN_TEXT_CHARS) {
      problems.push(
        `${page.file}: the prerendered page has ${text.length} characters of text without JavaScript; the floor is ${MIN_TEXT_CHARS}.`
      );
    }
    const headings = [...intro.matchAll(/<h1\b[^>]*>/gi)].length;
    if (headings !== 1) {
      problems.push(`${page.file}: expected one <h1> in the static copy, found ${headings}.`);
    }
    const anchors = [
      ...intro.matchAll(new RegExp(`<a\\b[^>]*href="${escapeRegExp(resolution.base)}[^"]*"`, 'gi')),
    ].length;
    if (anchors < minimumAnchors) {
      problems.push(
        `${page.file}: ${anchors} static path anchor(s); a crawlable page needs at least ${minimumAnchors}.`
      );
    }
    for (const match of intro.matchAll(/<a\b[^>]*href="([^"]*)"/gi)) {
      reachable.add(match[1]);
    }
    for (const match of html.matchAll(/<(?:script|img|iframe)\b[^>]*src="([^"]*)"/gi)) {
      reachable.add(match[1]);
    }
    for (const match of html.matchAll(/<link\b[^>]*href="([^"]*)"/gi)) {
      reachable.add(match[1]);
    }

    // 4. Head metadata.
    const description = extractMetaContent(html, /<meta name="description" content="([^"]*)"/i);
    const ogDescription = extractMetaContent(html, /<meta property="og:description" content="([^"]*)"/i);
    const twitterDescription = extractMetaContent(html, /<meta name="twitter:description" content="([^"]*)"/i);
    if (!description) {
      problems.push(`${page.file}: no meta description.`);
    } else if (description !== ogDescription || description !== twitterDescription) {
      problems.push(`${page.file}: meta, Open Graph and Twitter descriptions disagree.`);
    }
    const title = /<title>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim();
    if (!title) problems.push(`${page.file}: no <title>.`);

    // 5. Structured data.
    const blocks = collectJsonLd(html, page.file, problems);
    // Only a block's own `@id` defines a node; a nested `{"@id": …}` is a reference to it, so
    // counting references would report every legitimate `isPartOf` link as a duplicate.
    const ids = blocks.map((block) => block.id).filter((id): id is string => id !== null);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (duplicates.length > 0) {
      problems.push(`${page.file}: duplicate JSON-LD @id value(s): ${[...new Set(duplicates)].join(', ')}.`);
    }
    const webPages = blocks.filter((block) => block.type === 'WebPage');
    if (webPages.length !== 1) {
      problems.push(`${page.file}: expected one WebPage node, found ${webPages.length}.`);
    } else {
      const webPage = webPages[0];
      if (webPage.url !== page.url) {
        problems.push(`${page.file}: WebPage url "${webPage.url}" does not match the page.`);
      }
      if (webPage.id !== `${page.url}#webpage`) {
        problems.push(`${page.file}: WebPage @id "${webPage.id}" is not "${page.url}#webpage".`);
      }
      const isPartOf = webPage.raw.isPartOf as { '@id'?: unknown } | undefined;
      if (isPartOf?.['@id'] !== `${siteUrl}#website`) {
        problems.push(`${page.file}: WebPage isPartOf does not name ${siteUrl}#website.`);
      }
      if (webPage.description !== description) {
        problems.push(`${page.file}: the WebPage description disagrees with the meta description.`);
      }
    }
    if (blocks.filter((block) => block.type === 'BreadcrumbList').length !== 1) {
      problems.push(`${page.file}: expected one BreadcrumbList node.`);
    }
    const webApplications = blocks.filter((block) => block.type === 'WebApplication');
    if (page.file === 'index.html' && webApplications.length !== 1) {
      problems.push(`index.html: expected exactly one WebApplication node, found ${webApplications.length}.`);
    }
    if (page.file !== 'index.html' && webApplications.length !== 0) {
      problems.push(`${page.file}: the WebApplication node belongs on the landing page only.`);
    }
  }

  // 6. Soft-404 control.
  const notFoundPath = path.join(distDir, '404.html');
  const notFoundHtml = pageHtml.get('404.html') ?? (() => {
    try {
      return readText(notFoundPath);
    } catch {
      // Absence is the answer: missing 404.html returns empty string.
      return '';
    }
  })();
  if (!notFoundHtml) {
    problems.push('404.html is missing from dist/.');
  } else {
    if (!/name="robots"[^>]*content="[^"]*noindex/i.test(notFoundHtml)) {
      problems.push('404.html: no noindex robots meta tag.');
    }
    // Without a phone viewport meta the 404 page lays out at 980 px on a phone, so the words
    // render tiny. M5 fixed this once; this check keeps the meta from being dropped again.
    if (
      !/<meta\b(?=[^>]*\bname=["']viewport["'])(?=[^>]*\bcontent=["'][^"']*width=device-width)[^>]*>/i.test(
        notFoundHtml
      )
    ) {
      problems.push('404.html: no viewport meta, so a phone lays it out at 980 px.');
    }
    // The not-found page answers where the visitor stands: it names what failed and offers the
    // screens that exist. It must not bounce a reader to the hub without a word — that silence was
    // the defect this page exists to end — so an automatic redirect is a problem, not a feature.
    if (/location\.replace|http-equiv="refresh"/i.test(notFoundHtml)) {
      problems.push('404.html: redirects automatically instead of explaining the address.');
    }
    if (!/<a\b[^>]*href="[^"]*\/"[^>]*>\s*click here/i.test(notFoundHtml)) {
      problems.push('404.html: no "click here" link back to the app.');
    }
    // And the page must say what it promises: the address it refused, and the sentence that
    // explains a screen this build switched off. Without these, a generic "not found" heading with
    // a link would pass every check above, which is weaker than the redirect rule it replaced.
    if (!/"Address "\s*\+/.test(notFoundHtml) || !/location\.pathname/.test(notFoundHtml)) {
      problems.push('404.html: no copy that names the address it refused.');
    }
    if (!notFoundHtml.includes('is not switched on in this build')) {
      problems.push('404.html: no sentence saying a switched-off screen is not in this build.');
    }
    for (const name of DEEP_LINKABLE_ROUTE_NAMES.filter((route) => !visibleRoutes.includes(route))) {
      if (!notFoundHtml.includes(`"${routeSlugFor(name)}"`)) {
        problems.push(
          `404.html: names no address for the hidden screen "${name}", so its sentence cannot fire on that link.`
        );
      }
    }
  }
  let serviceWorker = '';
  try {
    serviceWorker = readText(path.join(distDir, 'sw.js'));
  } catch {
    // Reported via problems array for missing sw.js.
    problems.push('sw.js is missing from dist/.');
  }
  if (serviceWorker) {
    for (const routeName of visibleRoutes) {
      if (!serviceWorker.includes(routeName)) {
        problems.push(`sw.js does not know the "${routeName}" screen, so a warm worker would 404 it.`);
      }
    }
    if (!serviceWorker.includes('404.html')) {
      problems.push('sw.js does not fall back to 404.html, so an unknown path would get the shell.');
    }
  }

  // 6c. The warm worker must answer the shell only for the landing page and a screen this build
  // emits. It was weaker than the hosted worker: a switched-off path (`/Pedigree/economics/`) got
  // the cached landing shell offline and the app landed on the hub with no words, while online the
  // same path answered with the 404 document. The emitted worker is minified and rebuilds its screen
  // set from the bundled module table, so the check has two halves: `src/sw.ts` must hand the
  // decision to the planner, and the planner is asked here about each kind of path.
  let serviceWorkerSource = '';
  try {
    serviceWorkerSource = readText(path.resolve('src', 'sw.ts'));
  } catch {
    // A missing source file is the reported problem: there is no worker text to inspect, and the
    // push below says which file is absent.
    problems.push('src/sw.ts is missing, so the worker navigation rule cannot be checked.');
  }
  if (serviceWorkerSource) {
    if (!serviceWorkerSource.includes('planOfflineNavigation(')) {
      problems.push(
        'src/sw.ts does not call planOfflineNavigation, so the worker would decide the shell by route name alone and a switched-off path would get it offline.'
      );
    }
    if (!serviceWorkerSource.includes('SHELL_ROUTES')) {
      problems.push(
        'src/sw.ts carries no SHELL_ROUTES list, so the worker has no emitted-screen set to restrict the shell to.'
      );
    }
    if (/import\s*\{[^}]*routeNameFromPathname[^}]*\}\s*from/.test(serviceWorkerSource)) {
      problems.push(
        'src/sw.ts reads routeNameFromPathname itself; the shell decision must stay in planOfflineNavigation, which this gate can prove.'
      );
    }
  }
  const sitePath = new URL(siteUrl).pathname.replace(/\/?$/, '/');
  const planFor = (routePath: string) => planOfflineNavigation(routePath, sitePath, visibleRoutes);
  const landingPlan = planFor(sitePath);
  if (landingPlan.plan !== 'landing') {
    problems.push(
      `planOfflineNavigation answers "${landingPlan.plan}" for the landing path; it must answer "landing".`
    );
  }
  for (const name of visibleRoutes) {
    const decision = planFor(`${sitePath}${routeSlugFor(name)}/`);
    if (decision.plan !== 'shell' || decision.routeName !== name) {
      problems.push(
        `planOfflineNavigation answers "${decision.plan}" for /${routeSlugFor(name)}/, a screen this build emits; it must answer "shell".`
      );
    }
  }
  for (const name of DEEP_LINKABLE_ROUTE_NAMES.filter((route) => !visibleRoutes.includes(route))) {
    const decision = planFor(`${sitePath}${routeSlugFor(name)}/`);
    if (decision.plan !== 'not-found') {
      problems.push(
        `planOfflineNavigation answers "${decision.plan}" for /${routeSlugFor(name)}/, a switched-off screen this build emits no page for; it must answer "not-found".`
      );
    }
  }
  const unknownPlan = planFor(`${sitePath}no-such-screen/`);
  if (unknownPlan.plan !== 'not-found') {
    problems.push(
      `planOfflineNavigation answers "${unknownPlan.plan}" for a path that is not a screen; it must answer "not-found".`
    );
  }

  // 6b. The hosted Worker keeps the same navigation contract as the warm service worker. `dist/`
  // checks alone let the hosted copy regress to a 200 shell fallback without any build failing.
  let hostedWorker = '';
  try {
    hostedWorker = readText(path.resolve('sites', 'worker.js'));
  } catch {
    // The missing file is the reported problem; there is no worker text to inspect.
    problems.push('sites/worker.js is missing, so the hosted copy has no navigation fallback to check.');
  }
  if (hostedWorker) {
    if (!hostedWorker.includes('/404.html')) {
      problems.push(
        'sites/worker.js does not name /404.html — an unknown path on the hosted copy must answer with the 404 document, not the app shell.'
      );
    }
    if (!/status:\s*404/.test(hostedWorker)) {
      problems.push(
        'sites/worker.js never returns status 404 for a miss — the hosted copy would answer unknown paths as if they were real pages.'
      );
    }
    if (
      /status:\s*200/.test(hostedWorker) ||
      hostedWorker.includes("env.ASSETS.fetch(new URL('/', url)")
    ) {
      problems.push(
        'sites/worker.js falls back to the landing/index document at status 200 — that is a soft 404; serve the 404 document at status 404 instead.'
      );
    }
  }

  // 7. Crawl budget.
  const legacyManifest = path.join(distDir, 'prompts-manifest.json');
  try {
    statSync(legacyManifest);
    problems.push('prompts-manifest.json still sits in the crawlable static root.');
  } catch {
    // Expected: the corpus lives under assets/.
  }
  try {
    statSync(path.join(distDir, 'assets', 'prompts-manifest.json'));
  } catch {
    // Reported via problems array for missing prompts manifest.
    problems.push('assets/prompts-manifest.json is missing — the Prompts screen has no corpus.');
  }
  const normalizedReachable = new Set(
    [...reachable].map((href) => {
      const withoutOrigin = href.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]+/i, '');
      const withoutQuery = withoutOrigin.split(/[?#]/)[0];
      if (withoutQuery.startsWith(resolution.base)) return withoutQuery.slice(resolution.base.length);
      return withoutQuery.replace(/^\/+/, '');
    })
  );
  for (const absolute of walk(distDir)) {
    const relative = path.relative(distDir, absolute).split(path.sep).join('/');
    const extension = path.extname(relative).toLowerCase();
    if (EXEMPT_EXTENSIONS.has(extension)) continue;
    const size = statSync(absolute).size;
    if (size <= MAX_REACHABLE_BYTES) continue;
    if (normalizedReachable.has(relative)) {
      problems.push(
        `${relative} is ${Math.round(size / 1024)} KB and reachable from a page; keep large artifacts out of the crawl path.`
      );
    }
  }
  // 7b. Crawl traps: every non-asset artifact above 50 KB must be blocked in each robots group,
  // because a named AI-crawler group replaces `*` instead of extending it.
  let robotsTxtForTraps = '';
  try {
    robotsTxtForTraps = readText(path.join(distDir, 'robots.txt'));
  } catch {
    // Missing robots.txt is already reported by verify:site-identity; no trap list to judge here.
  }
  if (robotsTxtForTraps) {
    const groups = robotsCrawlerGroups(robotsTxtForTraps);
    for (const absolute of walk(distDir)) {
      const relative = path.relative(distDir, absolute).split(path.sep).join('/');
      const extension = path.extname(relative).toLowerCase();
      if (TRAP_EXEMPT_EXTENSIONS.has(extension)) continue;
      const size = statSync(absolute).size;
      if (size <= MAX_CRAWL_TRAP_BYTES) continue;
      const artifactPath = `${resolution.base}${relative}`;
      const blockedEverywhere =
        groups.length > 0 && groups.every((group) => groupBlocksPath(group, artifactPath));
      if (!blockedEverywhere) {
        problems.push(
          `${relative} is ${Math.round(size / 1024)} KB and not blocked in every robots.txt crawler group; add a Disallow rule for it or take it out of the build.`
        );
      }
    }
  }

  /*
   * The compiled stylesheet is precached on first install, so a rule no element renders is paid for
   * by every visitor. Tailwind v4 reads every plain-text file under the project root by default,
   * which turns a doc comment that mentions a utility into a real candidate; `src/index.css` now
   * registers only `src/**\/*.{ts,tsx}`, and this check is the proof that it stayed that way.
   */
  // A build that emitted nothing yet has no `assets/`: say so as the missing-corpus problem above
  // instead of throwing ENOENT out of the middle of the check.
  const assetsDir = path.join(distDir, 'assets');
  for (const absolute of existsSync(assetsDir) ? walk(assetsDir) : []) {
    if (!absolute.endsWith('.css')) continue;
    const relative = path.relative(distDir, absolute).split(path.sep).join('/');
    const css = readText(absolute);
    const plain = css.replace(/\\(.)/g, '$1');
    for (const token of PROSE_ONLY_CSS_TOKENS) {
      if (!plain.includes(token)) continue;
      problems.push(
        `${relative} compiles \`${token}\`, which only prose writes — the Tailwind source path is reading more than the app's own source.`
      );
    }
    const reported = new Set<string>();
    for (const match of css.matchAll(/\.\\?\[\s*([a-z][a-z0-9-]*)\s*\\?:[^\]{}]*\\?\]\s*\{/g)) {
      const property = match[1];
      if (property.includes('-') || SINGLE_WORD_CSS_PROPERTIES.has(property) || reported.has(property)) {
        continue;
      }
      reported.add(property);
      problems.push(
        `${relative} compiles an arbitrary-property rule for \`${property}\`, which is not a CSS property — a command name from prose reached the stylesheet.`
      );
    }
  }

  // 8. Verification plumbing: present exactly when the secret exists.
  const landing = pageHtml.get('index.html') ?? '';
  const google = (process.env.GOOGLE_SITE_VERIFICATION ?? '').trim();
  const bing = (process.env.BING_SITE_VERIFICATION ?? '').trim();
  const indexNow = (process.env.INDEXNOW_KEY ?? '').trim();
  if (google && !landing.includes('name="google-site-verification"')) {
    problems.push('GOOGLE_SITE_VERIFICATION is set but the build has no google-site-verification meta tag.');
  }
  if (!google && landing.includes('name="google-site-verification"')) {
    problems.push('the build carries a google-site-verification tag but no such secret is set.');
  }
  if (bing && !landing.includes('name="msvalidate.01"')) {
    problems.push('BING_SITE_VERIFICATION is set but the build has no msvalidate.01 meta tag.');
  }
  if (!bing && landing.includes('name="msvalidate.01"')) {
    problems.push('the build carries an msvalidate.01 tag but no such secret is set.');
  }
  try {
    statSync(path.join(distDir, 'BingSiteAuth.xml'));
    if (!bing) problems.push('BingSiteAuth.xml was emitted without a BING_SITE_VERIFICATION secret.');
  } catch {
    // Reported via problems array when Bing verification file is missing.
    if (bing) problems.push('BING_SITE_VERIFICATION is set but BingSiteAuth.xml was not emitted.');
  }
  const keyFile = indexNow ? `${indexNow.replace(/[^A-Za-z0-9-]/g, '')}.txt` : null;
  if (keyFile) {
    try {
      const body = readText(path.join(distDir, keyFile)).trim();
      if (body !== indexNow) problems.push(`${keyFile} does not contain the IndexNow key.`);
    } catch {
      // Reported via problems array when IndexNow key file is missing.
      problems.push(`INDEXNOW_KEY is set but ${keyFile} was not emitted.`);
    }
  } else {
    // An IndexNow key file is `<hex key>.txt`; `robots.txt`, `llms.txt` and other documents are not.
    const strayKeys = readdirSync(distDir).filter((entry) => /^[0-9a-f]{8,128}\.txt$/i.test(entry));
    if (strayKeys.length > 0) {
      problems.push(`an IndexNow key file exists with no secret set: ${strayKeys.join(', ')}.`);
    }
  }

  return {
    problems,
    pageCount: pages.length,
    sitemapCount: sitemapLocations.length,
  };
}

/** Named entities the authored shell uses; anything else is left as written. */
const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  '&mdash;': '—',
  '&ndash;': '–',
  '&hellip;': '…',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
  '&#39;': "'",
};

/** Markup stripped, entities decoded and whitespace collapsed, so two copies of prose compare. */
function normalizeCopy(value: string): string {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:[a-z]+|#\d+);/gi, (entity) => {
      const numeric = /^&#(\d+);$/i.exec(entity);
      if (numeric) return String.fromCodePoint(Number(numeric[1]));
      return NAMED_ENTITIES[entity.toLowerCase()] ?? entity;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Compares the authored landing introduction with the copy the build writes over it.
 *
 * `index.html` carries the paragraphs `vite dev` serves; `LANDING_PAGE_COPY` is what
 * `emitPrerenderedPages` puts in `dist/index.html`, so the authored region never reaches a visitor
 * in production. Both are real: edit one alone and dev shows one text while the built site shows
 * another. This is the only check that can see both, because the crawl gates read `dist/` only.
 */
export function landingCopyProblems(rootDir: string): string[] {
  const problems: string[] = [];
  let html: string;
  try {
    html = readText(path.join(rootDir, 'index.html'));
  } catch {
    // Absence is the answer: a missing shell has no copy to compare, and that is the finding.
    problems.push('index.html: the authored shell is missing, so its introduction cannot be compared.');
    return problems;
  }
  const authored = [...introRegion(html, 'index.html', problems).matchAll(/<p>([\s\S]*?)<\/p>/gi)].map(
    (match) => normalizeCopy(match[1])
  );
  const generated = LANDING_PAGE_COPY.paragraphs.map((paragraph) => normalizeCopy(paragraph));
  if (authored.length !== generated.length) {
    problems.push(
      `index.html: the authored introduction has ${authored.length} paragraph(s) but LANDING_PAGE_COPY has ${generated.length} — the build writes that copy over this region, so edit both.`
    );
  }
  for (let index = 0; index < Math.min(authored.length, generated.length); index += 1) {
    if (authored[index] !== generated[index]) {
      problems.push(
        `index.html: intro paragraph ${index + 1} differs from LANDING_PAGE_COPY.paragraphs[${index}] — vite dev serves one and the build writes the other, so they must match.`
      );
    }
  }
  return problems;
}

function main(): void {
  const distDir = path.resolve(readArg('dist') ?? 'dist');
  const { problems, pageCount, sitemapCount } = verifyIndexability(distDir, readArg('base'));
  problems.push(...landingCopyProblems(process.cwd()));

  if (problems.length > 0) {
    console.error(`[verify:indexability] FAIL — ${problems.length} problem(s) in the crawl surface:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  console.log(
    `[verify:indexability] PASS — ${pageCount} pages, ${sitemapCount} sitemap URLs, ` +
      `${MIN_TEXT_CHARS}+ characters and ${MIN_ANCHORS}+ anchors per page, structured data valid, ` +
      'no reachable artifact above 100 KB outside JS/CSS, every non-asset artifact above 50 KB blocked in robots.txt, ' +
      'the authored intro matching its generated copy.'
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
