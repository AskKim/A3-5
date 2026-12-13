/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Decides what a path gets when it arrives with the network off. The landing
 * page and a screen this build really emits get the app shell; anything else gets the not-found
 * page, the same answer the server gives online.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Offline navigation planner (`@domain/swNavigationPlan.ts`).
 *
 * Pure and dependency-free so three callers read one rule: the service worker (`src/sw.ts`), the
 * indexability gate (`scripts/verify-indexability.ts`, which asserts the rule), and the worker's
 * unit test. Before this, the worker asked only whether a path named a *deep-linkable* route, so
 * `/Pedigree/economics/` — a switched-off screen — was served the cached shell offline and the app
 * landed on the hub with no words, while online the same path answered with the 404 document.
 *
 * The screen set is passed in, never read from a module switch here: the worker bakes it in at
 * build time from `DEEP_LINKABLE_ROUTE_NAMES` minus what the module hider prunes, so the planner
 * answers for the build that shipped.
 */
import { isRouteLandingPath, routeNameFromPathname } from './routePaths';

/** What the worker answers with, and the route name when one applies. */
export type OfflineNavigationPlan = 'landing' | 'shell' | 'not-found';

export interface OfflineNavigationDecision {
  readonly plan: OfflineNavigationPlan;
  /** The emitted screen whose shell answers, or null for the landing page and a miss. */
  readonly routeName: string | null;
}

/**
 * Decides the offline answer for one navigation path.
 *
 * @param pathname Request path, including the deployment base (`/Pedigree/herd/`)
 * @param base Deployment base with both slashes (`/Pedigree/`)
 * @param shellRoutes Screens this build emits a page for, as route names
 */
export function planOfflineNavigation(
  pathname: string,
  base: string,
  shellRoutes: readonly string[]
): OfflineNavigationDecision {
  if (isRouteLandingPath(pathname, base)) return { plan: 'landing', routeName: null };
  const routeName = routeNameFromPathname(pathname, base);
  if (routeName && shellRoutes.includes(routeName)) return { plan: 'shell', routeName };
  // A deep-linkable name whose module is switched off lands here on purpose: the build emits no
  // page for it, so the worker must not invent one from the shell.
  return { plan: 'not-found', routeName: null };
}
