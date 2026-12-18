/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the browser tab name and the keyboard entry point in step with the
 * screen you are on, so a screen-reader or keyboard user is told the page changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route document chrome (`src/hooks/useRouteChrome.ts`).
 *
 * A single-page app keeps the boot `<title>` and leaves focus on the nav button it was clicked
 * from, so a route change is silent for anyone not watching the pixels (WCAG 2.4.2 Page Titled and
 * 2.4.3 Focus Order). This hook sets `document.title` from `ROUTE_TITLES`, starts every screen at
 * the top after a navigation, and moves focus to the new route's `<h1>` after a navigation (never
 * on first paint, which would steal focus on load).
 *
 * The scroll is the fix for a screen that opened halfway down: a single-page route change keeps the
 * window's offset, so Home opened from deep in Import / Export rendered 470px down with no way to
 * tell it had started mid-page. Browser history scroll restoration is turned off as well, because
 * Chromium applies a saved history-entry offset after this effect on Back/Forward and can reopen
 * Home mid-scroll under the sticky nav. Focus then uses `preventScroll`, because a focus that
 * scrolls can undo the same frame's jump (a heading below the fold, a lazy screen that mounts late).
 *
 * The head follows the route too: `scripts/prerender.ts` writes a per-page canonical, description
 * and Open Graph / Twitter set into each `dist/<route>/index.html`, and a client navigation used to
 * leave all of them naming the page the browser first opened. `syncDocumentHead` rewrites those tags
 * in place — it never creates one, because the prerendered page already carries the full set and a
 * created tag would risk a duplicate `og:*`. The canonical's origin is read from the live tag, so
 * the deployment subpath stays the single build input it already is.
 */

import { useEffect, useRef } from 'react';
import {
  canonicalRouteFor,
  routeHeadMetadata,
  type RouteHeadMetadata,
} from '../app/routeHeadMetadata';
import { routeHrefFor } from '../domain/routePaths';
import { ROUTE_TITLES, type WorkspaceRoute } from './workspaceStore/workspaceRoutes';

export const APP_TITLE_SUFFIX = 'The Free Pedigree Project';

/** `Herd — The Free Pedigree Project` */
export function routeDocumentTitle(route: WorkspaceRoute): string {
  return `${ROUTE_TITLES[route]} — ${APP_TITLE_SUFFIX}`;
}

/** Which field of a head tag carries which metadata value. */
type HeadTagField = 'href' | 'content';

/** The tags the prerender step writes per page, and the value each one holds. */
const HEAD_TAGS: readonly (readonly [string, HeadTagField, keyof RouteHeadMetadata | 'url'])[] = [
  ['link[rel="canonical"]', 'href', 'url'],
  ['meta[name="description"]', 'content', 'description'],
  ['meta[property="og:url"]', 'content', 'url'],
  ['meta[property="og:title"]', 'content', 'title'],
  ['meta[property="og:description"]', 'content', 'description'],
  ['meta[name="twitter:url"]', 'content', 'url'],
  ['meta[name="twitter:title"]', 'content', 'title'],
  ['meta[name="twitter:description"]', 'content', 'description'],
];

/**
 * The absolute address this route should name, built from the live canonical's origin plus the
 * deployment base and the route path. Null when the head has no canonical (a dev server, a broken
 * page), because a canonical this code invented would be worse than the one already there.
 */
export function documentCanonicalHref(
  route: WorkspaceRoute,
  base: string,
  liveCanonical: string | null
): string | null {
  if (!liveCanonical) return null;
  let origin: string;
  try {
    origin = new URL(liveCanonical).origin;
  } catch {
    // A canonical that is not a URL is already broken; keeping the head it describes silent is
    // better than replacing it with an address this code guessed.
    return null;
  }
  return `${origin}${routeHrefFor(canonicalRouteFor(route), base)}`;
}

/**
 * Rewrites the head tags the page already carries. Json-LD, `<html lang>`, the manifest and the
 * static first-paint copy are never touched, and a missing tag is skipped rather than created.
 */
export function syncDocumentHead(
  metadata: RouteHeadMetadata,
  canonicalUrl: string | null,
  root: Document = document
): void {
  if (typeof document === 'undefined') return;
  for (const [selector, field, source] of HEAD_TAGS) {
    const value = source === 'url' ? canonicalUrl : metadata[source];
    if (value === null || value === undefined) continue;
    for (const element of root.querySelectorAll(selector)) {
      element.setAttribute(field, value);
    }
  }
}

export function useRouteChrome(route: WorkspaceRoute): void {
  const isFirstRoute = useRef(true);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    // The shell owns the start position of every screen. Without this, Back/Forward restores the
    // history entry's old offset after the route effect runs, leaving Home scrolled under the header.
    history.scrollRestoration = 'manual';
    const metadata = routeHeadMetadata(route, routeDocumentTitle(route));
    document.title = metadata.title;
    const liveCanonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? null;
    syncDocumentHead(metadata, documentCanonicalHref(route, import.meta.env.BASE_URL, liveCanonical));

    if (isFirstRoute.current) {
      isFirstRoute.current = false;
      return;
    }

    // Start the new screen at the top, before the focus move below can scroll it anywhere.
    scrollTo({ top: 0, left: 0, behavior: 'auto' });

    // Screens are lazy: the heading can mount a frame or two after the route changes, so look for
    // it over a short window and only fall back to `<main>` when it never appears (a loading or
    // error screen). Focus always leaves the old control either way.
    let frames = 0;
    let frameId = 0;
    const focusWithoutScroll: FocusOptions = { preventScroll: true };
    const focusRouteHeading = () => {
      const heading = document.querySelector<HTMLElement>('main h1,#page-title');
      if (heading) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        heading.focus(focusWithoutScroll);
        return;
      }
      if (frames < 30) {
        frames++;
        frameId = requestAnimationFrame(focusRouteHeading);
        return;
      }
      document.getElementById('main-content')?.focus(focusWithoutScroll);
    };
    frameId = requestAnimationFrame(focusRouteHeading);
    return () => cancelAnimationFrame(frameId);
  }, [route]);
}
