/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What to say when a link asks for a screen this build will not open. Before
 * this, `?route=crm` (a screen that needs a species first) or a link into a switched-off module
 * landed on the usual first screen with no word about it, which reads as a broken link. The same
 * sentence now covers a pasted path such as `/admin/`, which is a real screen with no page of its
 * own, so a link to it used to land silently.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The wording for a refused link, used by startup hydration after `routeNameFromPathname` or
 * `resolveDeepLinkableRouteName` refuses the address. Pure: it reads the route vocabulary and the
 * current module switches and returns a sentence, or null when the hint names nothing this app knows
 * (a typo or a foreign parameter deserves silence, not a warning).
 *
 * Do not move the decision itself here — `src/domain/deepLinkRoutes.ts` owns the allowlist and the
 * module veto. This file only explains a refusal that already happened.
 */
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { normalizeRouteBase } from '../../domain/routePaths';
import { ROUTE_TITLES, type WorkspaceRoute } from './workspaceRoutes';

const KNOWN_ROUTES = new Set<string>(Object.keys(ROUTE_TITLES));
const PATH_ROUTE_ALIASES: Readonly<Record<string, WorkspaceRoute>> = {
  'hide-module': 'hider-helper',
};

/**
 * Why a `?route=` hint opened nothing, or null when there is nothing worth telling the user.
 *
 * @param hint Raw `route` parameter from the link
 * @param isEnabled Module veto; defaults to the live module switches
 */
export function explainUnavailableRouteHint(
  hint: string | null | undefined,
  isEnabled: (route: string) => boolean = isAppRouteEnabled
): string | null {
  const name = hint?.trim();
  if (!name || !KNOWN_ROUTES.has(name)) return null;
  const title = ROUTE_TITLES[name as WorkspaceRoute];
  if (!isEnabled(name)) {
    return 'That link needs a screen this app does not include. It opens on the home screen instead.';
  }
  return `A link asked for ${title}, which cannot be opened from a link alone, so the app opened its usual first screen. Open it from the menu.`;
}

/** True when a known route hint was refused because its module is hidden. */
export function isHiddenModuleRouteHint(
  hint: string | null | undefined,
  isEnabled: (route: string) => boolean = isAppRouteEnabled
): boolean {
  const name = hint?.trim();
  return Boolean(name && KNOWN_ROUTES.has(name) && !isEnabled(name));
}

/**
 * The known screen a path names when it is not one of the published pages, or null.
 *
 * `/admin/` and `/tasks/` are real screens, but only `DEEP_LINKABLE_ROUTE_NAMES` get a path, so
 * `routeNameFromPathname` returns null for both and the app lands on its first screen. Without a
 * name here that landing was silent, which is the other half of a link that "seemed to have no
 * path". The landing page, a foreign segment and a path with an extra segment (an animal page such
 * as `/herd/animal-1`) all stay silent, because none of them names a screen the keeper could mean.
 */
export function routeHintFromPathname(pathname: string, base = '/'): string | null {
  const normalizedBase = normalizeRouteBase(base);
  const path = pathname || '/';
  if (!path.startsWith(normalizedBase)) return null;
  const rest = path.slice(normalizedBase.length).replace(/^\/+|\/+$/g, '');
  if (!rest || rest.includes('/')) return null;
  let segment = rest;
  try {
    segment = decodeURIComponent(rest);
  } catch {
    // Malformed percent-encoding names no screen, so silence is the answer: there is nothing the
    // keeper could have meant and nothing to fix on this device.
    return null;
  }
  const routeName = PATH_ROUTE_ALIASES[segment] ?? segment;
  return KNOWN_ROUTES.has(routeName) ? routeName : null;
}
