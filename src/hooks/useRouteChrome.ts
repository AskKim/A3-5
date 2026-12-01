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
 * 2.4.3 Focus Order). This hook sets `document.title` from `ROUTE_TITLES` and, after a navigation
 * (never on first paint, which would steal focus on load), moves focus to the new route's `<h1>`.
 */

import { useEffect, useRef } from 'react';
import type { WorkspaceRoute } from './workspaceStore/workspaceRoutes';
import { ROUTE_TITLES } from './workspaceStore/workspaceRoutes';

export const APP_TITLE_SUFFIX = 'The Free Pedigree Project';

/** `Herd — The Free Pedigree Project` */
export function routeDocumentTitle(route: WorkspaceRoute): string {
  return `${ROUTE_TITLES[route]} — ${APP_TITLE_SUFFIX}`;
}

export function useRouteChrome(route: WorkspaceRoute): void {
  const isFirstRoute = useRef(true);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = routeDocumentTitle(route);

    if (isFirstRoute.current) {
      isFirstRoute.current = false;
      return;
    }

    // Screens are lazy: the heading can mount a frame or two after the route changes, so look for
    // it over a short window and only fall back to `<main>` when it never appears (a loading or
    // error screen). Focus always leaves the old control either way.
    let frames = 0;
    let frameId = 0;
    const focusRouteHeading = () => {
      const heading = document.querySelector<HTMLElement>('main h1, #page-title');
      if (heading) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: false });
        return;
      }
      if (frames < 30) {
        frames += 1;
        frameId = window.requestAnimationFrame(focusRouteHeading);
        return;
      }
      document.getElementById('main-content')?.focus({ preventScroll: false });
    };
    frameId = window.requestAnimationFrame(focusRouteHeading);
    return () => window.cancelAnimationFrame(frameId);
  }, [route]);
}
