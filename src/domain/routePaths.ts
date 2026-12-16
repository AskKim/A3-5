/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns a screen name into the address it lives at, and an address back into
 * the screen name. The app, the prerendered pages and the offline worker all agree through this.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route Path Vocabulary (`@domain/routePaths.ts`).
 *
 * A deep-linkable screen has two addresses: the permanent `?route=<name>` query alias that QR
 * codes, share targets, app shortcuts and the Android wrapper already emit, and the real path
 * (`./<name>/`) that the build writes as its own prerendered page. The path is what a crawler
 * indexes and what a canonical URL names; the alias stays a first-class entry point and is
 * rewritten to the path after boot, never redirected and never duplicated.
 *
 * The functions here are pure and DOM-free, so the same rule is used by `@app` code, by
 * `scripts/prerender.ts` at build time and by `src/sw.ts` inside the worker. The base path is
 * always passed in (`import.meta.env.BASE_URL`, a Vite `--base` flag or a Worker scope), because
 * this layer may not read the environment itself.
 */

import { DEEP_LINKABLE_ROUTE_NAMES, type DeepLinkableRouteName } from './deepLinkRoutes';

/**
 * The address a screen is published at, where it differs from its route name.
 *
 * A route name is an identifier (`importExport`, the key in `ROUTE_VIEWS` and the `?route=` value);
 * an address is a URL segment, and a public one reads as lowercase words. Only a screen that needs
 * the two to differ gets a row; every other screen is published under its own name. The legacy
 * segment keeps working: `routeNameFromPathname` accepts both, and a clean boot rewrites the
 * address bar to the published one, so an old bookmark opens the page and leaves the clean URL.
 */
export const ROUTE_PATH_SLUGS: Partial<Record<DeepLinkableRouteName, string>> = {
  importExport: 'import-export',
};

/** The URL segment a screen is published under. */
export function routeSlugFor(name: string): string {
  const screen = (name ?? '').replace(/^\/+|\/+$/g, '');
  const slug = ROUTE_PATH_SLUGS[screen as DeepLinkableRouteName];
  return slug ?? screen;
}

/** The route names whose legacy segment differs from their published one, with both segments. */
export function legacyRouteSegments(): Array<{ name: DeepLinkableRouteName; legacy: string }> {
  return (Object.keys(ROUTE_PATH_SLUGS) as DeepLinkableRouteName[]).map((name) => ({
    name,
    legacy: name,
  }));
}

/** The screens the build emits at their own path; the same list the `?route=` alias accepts. */
/** Collapses `/Pedigree`, `/Pedigree/` and `./` into the deployment base form `/Pedigree/`. */
export function normalizeRouteBase(base: string): string {
  const trimmed = (base ?? '').trim();
  if (!trimmed || trimmed === '.' || trimmed === './') return '/';
  const stripped = trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
  return stripped ? `/${stripped}/` : '/';
}

/**
 * Absolute path of a screen, e.g. `/Pedigree/herd/`.
 *
 * `home` is not a prerendered page: it is the landing page itself, so its address is the
 * deployment base. Without this the nav renders `/home/`, which no build emits and the offline
 * worker answers with the 404 shell — a modified click (new tab, copy address) would break.
 */
export function routeHrefFor(name: string, base = '/'): string {
  const normalizedBase = normalizeRouteBase(base);
  const screen = name.replace(/^\/+|\/+$/g, '');
  if (!screen || screen === 'home') return normalizedBase;
  return `${normalizedBase}${routeSlugFor(screen)}/`;
}

/**
 * Absolute path of a static file copied from `public/` under the deployment base, e.g.
 * `staticFileHrefFor('privacy.html', '/A3-5/')` -> `/A3-5/privacy.html`.
 */
export function staticFileHrefFor(fileName: string, base = '/'): string {
  const normalizedBase = normalizeRouteBase(base);
  const clean = (fileName ?? '').trim().replace(/^\/+/, '');
  return `${normalizedBase}${clean}`;
}

/**
 * The screen a path names, or null when it is the landing page or not a prerendered path.
 *
 * Only a single trailing segment counts: `/herd/` is the herd page, while `/herd/animal-1` and
 * `/anything` are not routes the build emits, so the worker answers them with the 404 shell
 * instead of inventing a page.
 */
export function routeNameFromPathname(
  pathname: string,
  base = '/'
): DeepLinkableRouteName | null {
  const normalizedBase = normalizeRouteBase(base);
  const path = pathname || '/';
  if (!path.startsWith(normalizedBase)) return null;
  const rest = path.slice(normalizedBase.length).replace(/\/+$/, '');
  if (!rest || rest.includes('/')) return null;
  let decoded = rest;
  try {
    decoded = decodeURIComponent(rest);
  } catch {
    // Absence is the answer: malformed percent-encoding returns null route.
    return null;
  }
  // The published segment wins, and the route name it replaced stays an address of the same screen
  // so a bookmark written before the rename still opens it; a clean boot then rewrites the bar.
  const bySlug = DEEP_LINKABLE_ROUTE_NAMES.find((candidate) => routeSlugFor(candidate) === decoded);
  if (bySlug) return bySlug;
  return DEEP_LINKABLE_ROUTE_NAMES.find((candidate) => candidate === decoded) ?? null;
}

/** True when a path is the deployment root (with or without the trailing slash). */
export function isRouteLandingPath(pathname: string, base = '/'): boolean {
  const normalizedBase = normalizeRouteBase(base);
  const path = pathname || '/';
  return path === normalizedBase || path === normalizedBase.replace(/\/+$/, '');
}
