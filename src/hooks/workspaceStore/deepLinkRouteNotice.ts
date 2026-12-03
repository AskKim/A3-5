/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What to say when a link asks for a screen this build will not open. Before
 * this, `?route=crm` (a screen that needs a species first) or a link into a switched-off module
 * landed on the usual first screen with no word about it, which reads as a broken link.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The wording for a rejected `?route=` hint, used by startup hydration after
 * `resolveDeepLinkableRouteName` refuses the name. Pure: it reads the route vocabulary and the
 * current module switches and returns a sentence, or null when the hint names nothing this app knows
 * (a typo or a foreign parameter deserves silence, not a warning).
 *
 * Do not move the decision itself here — `src/domain/deepLinkRoutes.ts` owns the allowlist and the
 * module veto. This file only explains a refusal that already happened.
 */
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { ROUTE_TITLES, type WorkspaceRoute } from './workspaceRoutes';

const KNOWN_ROUTES = new Set<string>(Object.keys(ROUTE_TITLES));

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
    return `A link asked for ${title}, which is switched off on this device, so the app opened its usual first screen.`;
  }
  return `A link asked for ${title}, which cannot be opened from a link alone, so the app opened its usual first screen.`;
}
