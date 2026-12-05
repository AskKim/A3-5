/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Resolves the site's public address once, so links and redirects stay correct wherever it is hosted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-Time Site Identity (`scripts/siteIdentity.ts`).
 *
 * The public GitHub Pages location is authored exactly once, in `package.json#homepage`.
 * This module resolves it into `%SITE_URL%`, `%SITE_BASE%`, `%SITE_VERSION%` and `%SITE_LASTMOD%`
 * tokens that `vite.config.ts` substitutes into `index.html` and into the
 * `public/robots.txt`, `public/sitemap.xml`, `public/404.html` and `public/llms.txt` templates at build time,
 * so the same source deploys unchanged from any repository name or Pages subpath.
 *
 * Base path precedence: an explicit `--base` flag (what `.github/workflows/deploy-pages.yml`
 * passes, `/` included), then `GITHUB_REPOSITORY` in CI, then the path in
 * `package.json#homepage`.
 */

import { readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { HIDDEN_MODULE_IDS, isRouteVisibleWithHidden } from '../src/app/moduleHiderIds';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../src/domain/deepLinkRoutes';
import { pruneSitemapRoutes } from './hidden-omission-plan';

/** `public/` files Vite copies verbatim and `siteIdentityPlugin` rewrites inside `dist/`. */
const SITE_IDENTITY_PUBLIC_FILES = ['robots.txt', 'sitemap.xml', '404.html', 'llms.txt'] as const;

/**
 * Search-engine ownership proof. The values are repository secrets, read from the build
 * environment: a missing secret leaves the region empty rather than shipping a placeholder, and
 * no value is ever written to a tracked file, logged or echoed.
 */
const VERIFICATION_META_START = '<!-- PRERENDER_VERIFICATION_START -->';
const VERIFICATION_META_END = '<!-- PRERENDER_VERIFICATION_END -->';
const GOOGLE_VERIFICATION_ENV = 'GOOGLE_SITE_VERIFICATION';
const BING_VERIFICATION_ENV = 'BING_SITE_VERIFICATION';
const INDEXNOW_KEY_ENV = 'INDEXNOW_KEY';

export interface SiteIdentity {
  /** Absolute public site URL with a trailing slash, e.g. `https://askkim.github.io/Pedigree/`. */
  url: string;
  /** Deployment path with leading and trailing slash, e.g. `/Pedigree/` or `/`. */
  base: string;
  /** Build date (`YYYY-MM-DD`) written into the sitemap `lastmod` entry. */
  lastModified: string;
  /** `package.json#version`, so JSON-LD `softwareVersion` cannot drift from the release. */
  version: string;
}

export interface ResolveSiteIdentityOptions {
  rootDir?: string;
  base?: string;
}

type EnvBag = Record<string, string | undefined>;

function readProcessEnv(): EnvBag {
  const runtime = globalThis as unknown as { process?: { env?: EnvBag } };
  return runtime.process?.env ?? {};
}

function readProcessArgv(): string[] {
  const runtime = globalThis as unknown as { process?: { argv?: string[] } };
  return runtime.process?.argv ?? [];
}

/** Reads an `--base <path>` / `--base=<path>` CLI flag; Vite's own `/` default is not a flag. */
export function readCliBase(): string | undefined {
  const argv = readProcessArgv();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--base') return argv[index + 1];
    if (arg.startsWith('--base=')) return arg.slice('--base='.length);
  }
  return undefined;
}

function normalizeBasePath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '.' || trimmed === './') return '/';
  const stripped = trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
  return stripped ? `/${stripped}/` : '/';
}

function readPackageVersion(rootDir: string): string {
  try {
    const raw = readFileSync(path.resolve(rootDir, 'package.json'), 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'version' in parsed) {
      const value = (parsed as { version?: unknown }).version;
      return typeof value === 'string' ? value : '';
    }
  } catch {
    // A missing or unparsable package.json leaves the version empty; the token then resolves blank.
  }
  return '';
}

function readHomepageUrl(rootDir: string): string {
  try {
    const raw = readFileSync(path.resolve(rootDir, 'package.json'), 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'homepage' in parsed) {
      const value = (parsed as { homepage?: unknown }).homepage;
      return typeof value === 'string' ? value : '';
    }
  } catch {
    // A missing or unparsable package.json simply leaves the homepage URL empty.
  }
  return '';
}

function splitHomepageUrl(homepageUrl: string): { origin: string; base: string } {
  if (!homepageUrl) return { origin: '', base: '/' };
  try {
    const parsed = new URL(homepageUrl);
    return { origin: parsed.origin, base: normalizeBasePath(parsed.pathname) };
  } catch {
    // Absence is the answer: unparsable homepage URL falls back to root base.
    return { origin: '', base: '/' };
  }
}

function identityFromRepositorySlug(repositorySlug: string | undefined): {
  origin: string;
  base: string;
} | null {
  const slug = (repositorySlug ?? '').trim();
  const separator = slug.indexOf('/');
  if (separator <= 0 || separator === slug.length - 1) return null;
  const owner = slug.slice(0, separator);
  const repository = slug.slice(separator + 1);
  const ownerHost = `${owner.toLowerCase()}.github.io`;
  // A `<owner>.github.io` repository is a user site served from the domain root.
  const isUserSite = repository.toLowerCase() === ownerHost;
  return {
    origin: `https://${ownerHost}`,
    base: isUserSite ? '/' : normalizeBasePath(`/${repository}/`),
  };
}

/** Resolves every public URL the build emits from `package.json#homepage` plus the build base. */
export function resolveSiteIdentity(options: ResolveSiteIdentityOptions = {}): SiteIdentity {
  const rootDir = options.rootDir ?? '.';
  const lastModified = new Date().toISOString().slice(0, 10);

  const homepage = splitHomepageUrl(readHomepageUrl(rootDir));
  const fromRepository = identityFromRepositorySlug(readProcessEnv().GITHUB_REPOSITORY);
  const explicitBase = options.base === undefined ? undefined : normalizeBasePath(options.base);

  const origin = fromRepository?.origin || homepage.origin;
  // An explicit `--base=/` is a real deployment target (root or custom domain), not a default.
  const base = explicitBase ?? fromRepository?.base ?? homepage.base;

  return {
    url: origin ? `${origin}${base}` : base,
    base,
    lastModified,
    version: readPackageVersion(rootDir),
  };
}

/** Replaces every `%SITE_*%` token in a source or emitted file with the resolved value. */
function applySiteIdentity(text: string, identity: SiteIdentity): string {
  return text
    .split('%SITE_URL%')
    .join(identity.url)
    .split('%SITE_BASE%')
    .join(identity.base)
    .split('%SITE_VERSION%')
    .join(identity.version)
    .split('%SITE_LASTMOD%')
    .join(identity.lastModified);
}

/** The landing page's `<link rel="canonical" href>` in whichever attribute order it was written. */
function findCanonicalHref(html: string): string | null {
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (!/\brel="canonical"/i.test(tag)) continue;
    const href = /\bhref="([^"]+)"/i.exec(tag)?.[1];
    if (href) return href;
  }
  return null;
}

/**
 * The deployment base a finished build actually used, read back from the built landing page's own
 * canonical link. Gates that run after a build default to this rather than `package.json#homepage`,
 * so a copy deployed at the domain root or on a custom domain verifies without a `--base` flag and
 * needs no source edit when it moves there.
 *
 * Returns `undefined` when the dist tree is absent or carries no canonical, leaving the caller free
 * to fall back to the same resolution the build would have used.
 */
export function resolveBuiltBase(distDir = 'dist'): string | undefined {
  try {
    const html = readFileSync(path.resolve(distDir, 'index.html'), 'utf8');
    const href = findCanonicalHref(html);
    if (!href) return undefined;
    return normalizeBasePath(new URL(href).pathname);
  } catch {
    // No readable dist landing page yet, or a canonical that is not a URL: the caller falls back
    // to the same resolution the build would have used rather than failing on a tree with no build.
    return undefined;
  }
}

function escapeHtmlAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escapeXmlText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Builds the ownership-proof meta tags that belong in `<head>`, or nothing when no secret is set.
 * Both engines accept the meta-tag route, which is what lets a Pages build prove ownership without
 * a DNS change.
 */
function verificationMetaTags(env: EnvBag): string {
  const google = (env[GOOGLE_VERIFICATION_ENV] ?? '').trim();
  const bing = (env[BING_VERIFICATION_ENV] ?? '').trim();
  const tags = [
    google ? `<meta name="google-site-verification" content="${escapeHtmlAttribute(google)}" />` : '',
    bing ? `<meta name="msvalidate.01" content="${escapeHtmlAttribute(bing)}" />` : '',
  ].filter(Boolean);
  return tags.length > 0 ? `\n    ${tags.join('\n    ')}\n    ` : '';
}

/** Fills the marked verification region; a page without the region is left untouched. */
function applyVerificationMeta(html: string, env: EnvBag): string {
  const region = `${VERIFICATION_META_START}${verificationMetaTags(env)}${VERIFICATION_META_END}`;
  if (!html.includes(VERIFICATION_META_START) || !html.includes(VERIFICATION_META_END)) return html;
  return html.replace(
    new RegExp(`${VERIFICATION_META_START}[\\s\\S]*?${VERIFICATION_META_END}`),
    region
  );
}

/**
 * Writes the two files the engines read in addition to the meta tag. Both are emitted only when the
 * matching secret exists, so a build without secrets ships neither a placeholder file nor a stale
 * key, and neither value is ever printed.
 */
async function emitSearchEngineProofFiles(outDir: string, env: EnvBag): Promise<void> {
  const bing = (env[BING_VERIFICATION_ENV] ?? '').trim();
  if (bing) {
    const body = `<?xml version="1.0"?>\n<users>\n  <user>${escapeXmlText(bing)}</user>\n</users>\n`;
    await fs.writeFile(path.join(outDir, 'BingSiteAuth.xml'), body, 'utf8');
  }
  const indexNowKey = (env[INDEXNOW_KEY_ENV] ?? '').trim();
  if (indexNowKey) {
    const safeName = indexNowKey.replace(/[^A-Za-z0-9-]/g, '');
    if (safeName) {
      await fs.writeFile(path.join(outDir, `${safeName}.txt`), indexNowKey, 'utf8');
    }
  }
}

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'ENOENT'
  );
}

/**
 * Fills the site identity tokens during the HTML transform (dev, build and preview) and again
 * in `dist/` for the `public/` files, which Vite copies verbatim and never transforms.
 */
export function siteIdentityPlugin(): Plugin {
  let identity = resolveSiteIdentity();
  let outDir = path.resolve('dist');

  return {
    name: 'site-identity-tokens',
    configResolved(config) {
      // Vite resolves base to `/` when nothing was passed, so only a CLI flag (or a non-root
      // configured base) counts as an explicitly chosen deployment base.
      const explicitBase = readCliBase() ?? (config.base === '/' ? undefined : config.base);
      identity = resolveSiteIdentity({ rootDir: config.root, base: explicitBase });
      outDir = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => applyVerificationMeta(applySiteIdentity(html, identity), readProcessEnv()),
    },
    async closeBundle() {
      for (const fileName of SITE_IDENTITY_PUBLIC_FILES) {
        const filePath = path.join(outDir, fileName);
        let source: string;
        try {
          source = await fs.readFile(filePath, 'utf8');
        } catch (error) {
          if (isMissingFileError(error)) continue;
          throw error;
        }
        let resolved = applySiteIdentity(source, identity);
        // A hidden deep-linkable screen must not keep its sitemap entry. This runs after the
        // prerender pass, which is why the prune lives in the shared plan helper and not only
        // there: `visibleDeepLinkRoutes` is the one list prerender and this writer both honour.
        if (fileName === 'sitemap.xml') {
          resolved = pruneSitemapRoutes(
            resolved,
            DEEP_LINKABLE_ROUTE_NAMES.filter(
              (name) => !isRouteVisibleWithHidden(HIDDEN_MODULE_IDS, name)
            )
          );
        }
        if (resolved !== source) {
          await fs.writeFile(filePath, resolved, 'utf8');
        }
      }
      await emitSearchEngineProofFiles(outDir, readProcessEnv());
    },
  };
}
