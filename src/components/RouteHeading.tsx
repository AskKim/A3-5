/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Puts the one page heading on screens that never had one, and tells the
 * browser tab which screen is showing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route Heading (`src/components/RouteHeading.tsx`).
 *
 * Four screens (species hub, herd, breeding, pedigree) render only section headings, so the route
 * had no `<h1>` at all (WCAG 1.3.1 / 2.4.6). Rendering the shell heading here, next to the route
 * chrome hook, keeps the outline stable without each screen inventing a title, and gives the route
 * change somewhere to send focus.
 */

import type { WorkspaceRoute } from '../hooks/workspaceStore/workspaceRoutes';
import {
  ROUTE_TITLES,
  SHELL_HEADING_ROUTES,
} from '../hooks/workspaceStore/workspaceRoutes';
import { useRouteChrome } from '../hooks/useRouteChrome';
import { useLastRouteMemory } from '../hooks/useLastRouteMemory';

interface RouteHeadingProps {
  route: WorkspaceRoute;
  /** Home names the workspace rather than a module, so the caller supplies the page name. */
  homeTitle?: string;
}

export function RouteHeading({ route, homeTitle }: RouteHeadingProps) {
  useRouteChrome(route);
  useLastRouteMemory(route);

  if (!SHELL_HEADING_ROUTES.has(route)) return null;

  return (
    <h1 id="page-title" tabIndex={-1} className="sr-only">
      {route === 'home' && homeTitle ? homeTitle : ROUTE_TITLES[route]}
    </h1>
  );
}
