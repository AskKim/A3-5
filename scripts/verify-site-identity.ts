/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks a finished build's canonical links, sitemap and 404 redirect all
 * agree on the site's address — for every page the build emits, not just the landing page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * CI Site-Identity Gate (`scripts/verify-site-identity.ts`).
 *
 * Fails a finished build whose public URLs stopped matching the `--base` it was built with. Every
 * emitted page — the landing page and the prerendered screen pages it emits — must carry exactly one
 * absolute canonical that names itself at `<base><route>/`, the `sitemap.xml` must list exactly
 * those twelve URLs (no more, no fewer, no duplicates), `robots.txt` must point at that sitemap,
 * and `404.html` — the one artifact with the base baked into a client-side redirect — must send
 * visitors to the base too and stay `noindex`.
 *
 * Runs against `dist/`, so it is not part of `npm run verify` — call it after a build:
 *   tsx scripts/verify-site-identity.ts --base=/Pedigree/ [--dist=dist]
 *
 * Without `--base` it reads the base back out of the build's own canonical link, then falls back to
 * the build's resolution (explicit flag, `GITHUB_REPOSITORY`, then `package.json#homepage`). That
 * is what lets a copy deployed at the domain root or on a custom domain verify as built, with no
 * source edit and no flag, while CI still proves the canonical agrees with the repository's base.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { HIDDEN_MODULE_IDS, isRouteVisibleWithHidden } from '../src/app/moduleHiderIds';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../src/domain/deepLinkRoutes';
import { legacyRouteSegments, routeSlugFor } from '../src/domain/routePaths';
import { resolveBuiltBase, resolveSiteIdentity, robotsPolicy } from './siteIdentity';

interface Failure {
  artifact: string;
  detail: string;
}

function readArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const match = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  return match?.slice(prefix.length);
}

function normalizeBase(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '.' || trimmed === './') return '/';
  const stripped = trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
  return stripped ? `/${stripped}/` : '/';
}

function readArtifact(distDir: string, fileName: string): string | null {
  try {
    return readFileSync(path.resolve(distDir, fileName), 'utf8');
  } catch {
    // Absence is the answer: missing artifact returns null for caller check.
    return null;
  }
}

function extractCanonicalUrls(html: string): string[] {
  return [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"[^>]*>/gi)].map(
    (match) => match[1]
  );
}

function extractSitemapUrl(robotsTxt: string): string | null {
  return /^\s*Sitemap:\s*(\S+)\s*$/im.exec(robotsTxt)?.[1] ?? null;
}

function extractSitemapLocations(sitemapXml: string): string[] {
  return [...sitemapXml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((match) => match[1]);
}

/**
 * `robots.txt` split into crawler groups: consecutive `User-agent` lines open one group, and its
 * rules run until a blank line or the next group. A named group replaces `*` instead of extending it,
 * so each group has to be judged on its own rules.
 */
function robotsGroups(robotsTxt: string): string[][] {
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

/** True when every group says `Disallow: /` and none says `Allow: /`. */
function groupsDisallowAll(groups: string[][]): boolean {
  return (
    groups.length > 0 &&
    groups.every(
      (group) =>
        group.some((line) => /^disallow:\s*\/\s*$/i.test(line)) &&
        !group.some((line) => /^allow:\s*\/\s*$/i.test(line))
    )
  );
}

function parseUrl(rawUrl: string): URL | null {
  try {
    return new URL(rawUrl);
  } catch {
    // Absence is the answer: invalid URL returns null for caller check.
    return null;
  }
}

interface RedirectTarget {
  label: string;
  value: string;
}

/** Every way `404.html` sends a visitor onward: meta refresh, script redirect and fallback link. */
function extractRedirectTargets(html: string): RedirectTarget[] {
  const targets: RedirectTarget[] = [];

  const refreshTag = /<meta\b[^>]*http-equiv="refresh"[^>]*>/i.exec(html)?.[0];
  const refreshTarget = refreshTag ? /url=([^"\s;]+)/i.exec(refreshTag)?.[1] : undefined;
  if (refreshTarget) targets.push({ label: 'meta refresh', value: refreshTarget });

  const scriptTarget = /window\.location\.replace\(\s*'([^']+)'/.exec(html)?.[1];
  if (scriptTarget) targets.push({ label: 'script redirect', value: scriptTarget });

  const linkTarget = /<a\b[^>]*href="([^"]+)"[^>]*>\s*click here/i.exec(html)?.[1];
  if (linkTarget) targets.push({ label: 'fallback link', value: linkTarget });

  return targets;
}

/** The path a redirect target points at, whether it was authored as a path or an absolute URL. */
function redirectPath(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return parseUrl(trimmed)?.pathname ?? null;
  if (!trimmed.startsWith('/')) return null;
  return trimmed.split(/[?#]/)[0];
}

function main(): void {
  const distDir = readArg('dist') ?? 'dist';
  // `--base` wins, then the base the build actually baked in, then the build's own resolution.
  // Reading the build back is what lets a root or custom-domain copy verify without a flag.
  const explicitBase = readArg('base');
  const builtBase = explicitBase === undefined ? resolveBuiltBase(distDir) : undefined;
  const resolution = resolveSiteIdentity({ base: explicitBase ?? builtBase });
  const expectedBase = normalizeBase(resolution.base);
  const siteUrl = resolution.url.endsWith('/') ? resolution.url : `${resolution.url}/`;
  const failures: Failure[] = [];
  // The policy the build should have written. It is the build's own rule, read from the same
  // environment, so this gate cannot disagree with `scripts/siteIdentity.ts` about which site it is.
  const policy = robotsPolicy();

  // In CI the base is derived from the repository, so a canonical that disagrees with it means the
  // build and this gate read different bases — exactly the drift this gate exists to catch.
  const configuredBase = resolveSiteIdentity().base;
  if (
    explicitBase === undefined &&
    builtBase &&
    process.env.GITHUB_REPOSITORY &&
    builtBase !== configuredBase
  ) {
    failures.push({
      artifact: 'dist/index.html',
      detail: `canonical names base "${builtBase}" but the repository build base is "${configuredBase}".`,
    });
  }

  /**
   * Every page the build emits, keyed by the file it lives in. The landing page owns the base
   * path; each renderable screen owns `<base><name>/`.
   */
  const visibleRouteNames = DEEP_LINKABLE_ROUTE_NAMES.filter((name) =>
    isRouteVisibleWithHidden(HIDDEN_MODULE_IDS, name)
  );
  // The address is the published slug, not the route name: `prerender.ts` writes the page under the
  // slug and points its canonical there, so this list reads the same mapping instead of its own.
  const pages: Array<{ file: string; url: string }> = [
    { file: 'index.html', url: siteUrl },
    ...visibleRouteNames.map((name) => ({
      file: `${routeSlugFor(name)}/index.html`,
      url: `${siteUrl}${routeSlugFor(name)}/`,
    })),
  ];

  /**
   * A screen whose address was renamed keeps its old segment as a page, so an old shared link still
   * opens on GitHub Pages. Its canonical names the published address, so it is checked like any
   * page, but it is deliberately absent from the sitemap and does not change that count.
   */
  const legacyPages: Array<{ file: string; url: string }> = legacyRouteSegments()
    .filter((entry) => visibleRouteNames.includes(entry.name))
    .map((entry) => ({
      file: `${entry.legacy}/index.html`,
      url: `${siteUrl}${routeSlugFor(entry.name)}/`,
    }));

  for (const page of [...pages, ...legacyPages]) {
    const html = readArtifact(distDir, page.file);
    if (html === null) {
      failures.push({ artifact: page.file, detail: `missing from ${distDir}/` });
      continue;
    }
    const unresolved = html.match(/%SITE_[A-Z]+%/g);
    if (unresolved) {
      failures.push({
        artifact: page.file,
        detail: `unresolved build token(s): ${[...new Set(unresolved)].join(', ')}`,
      });
    }
    const robotsMeta = [...html.matchAll(/<meta\b[^>]*\bname="robots"[^>]*>/gi)]
      .map((match) => /\bcontent="([^"]*)"/i.exec(match[0])?.[1] ?? '')
      .join(' ');
    if (policy === 'noindex') {
      if (!/noindex/i.test(robotsMeta) || !/nofollow/i.test(robotsMeta)) {
        failures.push({
          artifact: page.file,
          detail: `robots meta is "${robotsMeta || 'missing'}", but this build proves it is the dev preview and must say "noindex, nofollow"`,
        });
      }
    } else if (/noindex/i.test(robotsMeta)) {
      failures.push({
        artifact: page.file,
        detail: `robots meta says noindex ("${robotsMeta}"), but this build is indexable: only a repository named in DEV_PAGES_REPO may be noindexed`,
      });
    }
    const canonicals = extractCanonicalUrls(html);
    if (canonicals.length === 0) {
      failures.push({ artifact: page.file, detail: 'no <link rel="canonical"> found' });
      continue;
    }
    if (canonicals.length > 1) {
      failures.push({
        artifact: page.file,
        detail: `${canonicals.length} canonical links found; a page must name one address`,
      });
    }
    const [canonicalUrl] = canonicals;
    const canonical = parseUrl(canonicalUrl);
    if (!canonical) {
      failures.push({
        artifact: page.file,
        detail: `canonical href is not an absolute URL: ${canonicalUrl}`,
      });
      continue;
    }
    if (canonicalUrl !== page.url) {
      failures.push({
        artifact: page.file,
        detail: `canonical "${canonicalUrl}" is not self-referential (expected "${page.url}")`,
      });
    }
  }

  for (const fileName of ['robots.txt', 'sitemap.xml', '404.html']) {
    const content = readArtifact(distDir, fileName);
    if (content === null) {
      failures.push({ artifact: fileName, detail: `missing from ${distDir}/` });
      continue;
    }
    const unresolved = content.match(/%SITE_[A-Z]+%/g);
    if (unresolved) {
      failures.push({
        artifact: fileName,
        detail: `unresolved build token(s): ${[...new Set(unresolved)].join(', ')}`,
      });
    }
  }

  const robotsTxt = readArtifact(distDir, 'robots.txt');
  const sitemapXml = readArtifact(distDir, 'sitemap.xml');
  const notFoundHtml = readArtifact(distDir, '404.html');

  if (robotsTxt) {
    const robotsSitemapUrl = extractSitemapUrl(robotsTxt);
    const expectedSitemapUrl = `${siteUrl}sitemap.xml`;
    if (!robotsSitemapUrl) {
      failures.push({ artifact: 'robots.txt', detail: 'no "Sitemap:" line found' });
    } else if (robotsSitemapUrl !== expectedSitemapUrl) {
      failures.push({
        artifact: 'robots.txt',
        detail: `sitemap URL "${robotsSitemapUrl}" does not match "${expectedSitemapUrl}"`,
      });
    }
  }

  if (robotsTxt) {
    const groups = robotsGroups(robotsTxt);
    const disallowsAll = groupsDisallowAll(groups);
    if (policy === 'noindex' && !disallowsAll) {
      failures.push({
        artifact: 'robots.txt',
        detail:
          'this build is the dev preview, but a crawler group still allows the site: every group must say "Disallow: /"',
      });
    }
    if (policy === 'index' && disallowsAll) {
      failures.push({
        artifact: 'robots.txt',
        detail:
          'every crawler group is disallowed, but this build is the product; only a repository named in DEV_PAGES_REPO may be noindexed',
      });
    }
  }

  if (sitemapXml && policy === 'noindex') {
    const offered = extractSitemapLocations(sitemapXml);
    if (offered.length > 0) {
      failures.push({
        artifact: 'sitemap.xml',
        detail: `${offered.length} page(s) are still offered for indexing in a dev preview: ${offered.slice(0, 3).join(', ')}`,
      });
    }
  } else if (sitemapXml) {
    const locations = extractSitemapLocations(sitemapXml);
    const unique = new Set(locations);
    const expected = new Set(pages.map((page) => page.url));
    if (locations.length === 0) {
      failures.push({ artifact: 'sitemap.xml', detail: 'no <loc> entry found' });
    }
    if (unique.size !== locations.length) {
      const duplicates = locations.filter((loc, index) => locations.indexOf(loc) !== index);
      failures.push({
        artifact: 'sitemap.xml',
        detail: `duplicate <loc> entries: ${[...new Set(duplicates)].join(', ')}`,
      });
    }
    for (const location of unique) {
      if (!expected.has(location)) {
        failures.push({
          artifact: 'sitemap.xml',
          detail: `<loc> "${location}" names no emitted page (expected the landing page plus ${DEEP_LINKABLE_ROUTE_NAMES.length} screen pages)`,
        });
      }
    }
    for (const page of expected) {
      if (!unique.has(page)) {
        failures.push({ artifact: 'sitemap.xml', detail: `missing <loc> for "${page}"` });
      }
    }
  }

  if (notFoundHtml) {
    if (!/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(notFoundHtml)) {
      failures.push({ artifact: '404.html', detail: 'no noindex robots meta tag' });
    }
    const targets = extractRedirectTargets(notFoundHtml);
    if (targets.length === 0) {
      failures.push({
        artifact: '404.html',
        detail: 'no redirect target found (meta refresh, script redirect or fallback link)',
      });
    }
    for (const target of targets) {
      const targetPath = redirectPath(target.value);
      if (targetPath === null) {
        failures.push({
          artifact: '404.html',
          detail: `${target.label} target is neither an absolute path nor an absolute URL: ${target.value}`,
        });
      } else if (targetPath !== expectedBase) {
        failures.push({
          artifact: '404.html',
          detail: `${target.label} sends visitors to "${targetPath}" instead of build base "${expectedBase}"`,
        });
      }
    }
  }

  if (failures.length > 0) {
    console.error(
      `[verify:site-identity] FAIL — ${failures.length} artifact(s) disagree with build base "${expectedBase}":`
    );
    for (const failure of failures) {
      console.error(`  ${failure.artifact}: ${failure.detail}`);
    }
    process.exit(1);
  }

  console.log(
    policy === 'noindex'
      ? `[verify:site-identity] PASS — dev preview: robots meta, robots.txt (Disallow: /) and an empty sitemap agree that nothing at ${siteUrl} is offered for indexing (base "${expectedBase}").`
      : `[verify:site-identity] PASS — ${pages.length} canonicals, ${pages.length} sitemap URLs, robots.txt and the 404.html redirect all agree on ${siteUrl} (base "${expectedBase}").`
  );
}

main();
