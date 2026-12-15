/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The four named prerendered pages must name themselves, and the deployment base must stay a build
 * input. `verify:indexability` checks one page's canonical in isolation; this gate reads the four
 * pages together, at the default base and at a dev base, so a page that keeps the landing canonical
 * or a base that leaks into the shell fails here instead of shipping. Growth is hidden by
 * HIDE-GROWTH-1, so it is no longer a prerendered named page.
 */

import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { emitPrerenderedPages, PRERENDERED_PAGE_COPY } from '../../../scripts/prerender';
import { resolveSiteIdentity } from '../../../scripts/siteIdentity';

const NAMED_ROUTES = ['dashboard', 'herd', 'breeding', 'pedigree'] as const;

const roots: string[] = [];

/**
 * Runs the prerender step over the authored shell, with the identity tokens substituted the way the
 * build's site-identity plugin substitutes them before `writeBundle` calls the prerender.
 */
async function prerenderAt(base?: string): Promise<{ dir: string; url: string }> {
  const dir = mkdtempSync(path.join(tmpdir(), 'prerender-canonical-'));
  roots.push(dir);
  const identity = resolveSiteIdentity({ base });
  const shell = readFileSync(path.resolve('index.html'), 'utf8')
    .split('%SITE_URL%')
    .join(identity.url)
    .split('%SITE_VERSION%')
    .join('0.0.0-test');
  writeFileSync(path.join(dir, 'index.html'), shell, 'utf8');
  await emitPrerenderedPages({ distDir: dir, identity });
  return { dir, url: identity.url };
}

const firstMatch = (html: string, pattern: RegExp): string => (html.match(pattern) ?? [])[1] ?? '';
const countMatches = (html: string, pattern: RegExp): number => (html.match(pattern) ?? []).length;

const CANONICAL = /<link rel="canonical" href="([^"]*)"/;
const OG_URL = /<meta property="og:url" content="([^"]*)"/;
const TWITTER_URL = /<meta name="twitter:url" content="([^"]*)"/;
const TITLE = /<title>([\s\S]*?)<\/title>/;

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('prerendered route heads', () => {
  it('gives each of the four named pages its own canonical, og:url, twitter:url and title', async () => {
    const { dir, url } = await prerenderAt();
    expect(existsSync(path.join(dir, 'growth', 'index.html'))).toBe(false);

    for (const route of NAMED_ROUTES) {
      const html = readFileSync(path.join(dir, route, 'index.html'), 'utf8');
      const pageUrl = `${url}${route}/`;

      expect(firstMatch(html, CANONICAL)).toBe(pageUrl);
      expect(firstMatch(html, OG_URL)).toBe(pageUrl);
      expect(firstMatch(html, TWITTER_URL)).toBe(pageUrl);
      // The title is HTML-escaped in the file, so compare the decoded text.
      expect(firstMatch(html, TITLE).replace(/&amp;/g, '&')).toBe(
        `${PRERENDERED_PAGE_COPY[route].title} — The Free Pedigree Project`
      );

      // Exactly once each: a second tag would let a crawler read the wrong URL.
      expect(countMatches(html, /rel="canonical"/g)).toBe(1);
      expect(countMatches(html, /property="og:url"/g)).toBe(1);
      expect(countMatches(html, /name="twitter:url"/g)).toBe(1);

      // The landing canonical must not survive on a route page.
      expect(html).not.toContain(`<link rel="canonical" href="${url}" />`);
    }
  });

  it('moves every named page with the deployment base, so the base is a build input', async () => {
    const { dir, url } = await prerenderAt('/A3-5/');
    expect(url.endsWith('/A3-5/')).toBe(true);

    const landing = readFileSync(path.join(dir, 'index.html'), 'utf8');
    expect(firstMatch(landing, CANONICAL)).toBe(url);

    for (const route of NAMED_ROUTES) {
      const html = readFileSync(path.join(dir, route, 'index.html'), 'utf8');
      expect(firstMatch(html, CANONICAL)).toBe(`${url}${route}/`);
      expect(firstMatch(html, OG_URL)).toBe(`${url}${route}/`);
      // No page may keep the production base once a dev base is the build input.
      expect(html).not.toContain('href="https://askkim.github.io/Pedigree/');
    }
  });

  it('keeps the authored WebSite block and drops the WebApplication node on a route page', async () => {
    const { dir } = await prerenderAt();
    const html = readFileSync(path.join(dir, 'herd', 'index.html'), 'utf8');
    const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
      (match) => JSON.parse(match[1])['@type'] as string
    );

    expect(types).toEqual(['WebSite', 'WebPage', 'BreadcrumbList']);
    expect(html).not.toContain('"@type": "WebApplication"');
  });
});
